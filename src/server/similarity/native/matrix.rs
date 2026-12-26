//! Windows mmap working set. SQLite's pager owns durable tiles and WAL snapshots.
//! Map only populated extents, including for a very sparse ordinal space.
#![no_std]
use core::{ffi::c_void, ptr, slice};
type H = *mut c_void;
const EMPTY: u32 = u32::MAX;
const NAPI_FLOAT64: i32 = 8;
const NAPI_UINT32: i32 = 6;

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    unsafe { core::arch::asm!("ud2", options(noreturn)) }
}

#[no_mangle]
pub static _fltused: i32 = 0;

#[link(name = "node.exe", kind = "raw-dylib", modifiers = "+verbatim")]
extern "C" {
    fn napi_create_function(e: H, name: *const u8, len: usize, f: unsafe extern "C" fn(H, H) -> H, d: H, out: *mut H) -> i32;
    fn napi_get_cb_info(e: H, info: H, count: *mut usize, args: *mut H, this: H, data: *mut H) -> i32;
    fn napi_get_value_uint32(e: H, v: H, out: *mut u32) -> i32;
    fn napi_get_typedarray_info(e: H, v: H, kind: *mut i32, len: *mut usize, data: *mut H, ab: H, offset: H) -> i32;
    fn napi_throw_type_error(e: H, code: *const u8, msg: *const u8) -> i32;
    fn napi_create_arraybuffer(e: H, size: usize, data: *mut H, out: *mut H) -> i32;
    fn napi_create_typedarray(e: H, kind: i32, len: usize, ab: H, offset: usize, out: *mut H) -> i32;
}

unsafe fn typed_ro<'a, T>(e: H, v: H, expected: i32) -> Option<&'a [T]> {
    let nil = ptr::null_mut();
    let (mut kind, mut n, mut data) = (-1, 0, nil);
    if napi_get_typedarray_info(e, v, &mut kind, &mut n, &mut data, nil, nil) != 0 ||
        kind != expected || data.is_null() { return None; }
    Some(slice::from_raw_parts(data.cast(), n))
}

unsafe extern "C" fn dispatch(e: H, info: H) -> H {
    let nil = ptr::null_mut();
    let mut args = [nil; 5];
    let mut n = args.len();
    if napi_get_cb_info(e, info, &mut n, args.as_mut_ptr(), nil, ptr::null_mut()) == 0 {
        let value = match n {
            1 | 2 => map(e, &args[..n]),
            4 => project(e, &args),
            _ => None,
        };
        if let Some(v) = value { return v; }
    }
    napi_throw_type_error(e, ptr::null(), b"Invalid similarity matrix\0".as_ptr());
    nil
}

#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(e: H, _: H) -> H {
    let mut out = ptr::null_mut();
    napi_create_function(e, b"matrix".as_ptr(), 6, dispatch, ptr::null_mut(), &mut out);
    out
}

#[link(name = "kernel32", kind = "raw-dylib")]
extern "system" {
    fn CreateFileW(name: *const u16, access: u32, share: u32, attrs: H, mode: u32, flags: u32, template: H) -> H;
    fn GetFileSizeEx(file: H, size: *mut i64) -> i32;
    fn CreateFileMappingW(file: H, attrs: H, protect: u32, high: u32, low: u32, name: H) -> H;
    fn MapViewOfFile(handle: H, access: u32, high: u32, low: u32, size: usize) -> H;
    fn UnmapViewOfFile(view: H) -> i32;
    fn CloseHandle(handle: H) -> i32;
}

#[link(name = "node.exe", kind = "raw-dylib", modifiers = "+verbatim")]
extern "C" {
    fn napi_create_external_arraybuffer(
        env: H, bytes: H, size: usize, finalize: unsafe extern "C" fn(H, H, H), hint: H, out: *mut H
    ) -> i32;
}

unsafe extern "C" fn release(_: H, view: H, _: H) {
    UnmapViewOfFile(view);
}

unsafe fn map(e: H, args: &[H]) -> Option<H> {
    let mut size = 0;
    if napi_get_value_uint32(e, args[0], &mut size) != 0 || size == 0 { return None; }
    let nil = ptr::null_mut();
    // File-backed snapshots are immutable. FILE_SHARE_DELETE allows an atomic
    // replacement while another connection still holds the prior generation.
    let invalid = usize::MAX as H;
    let (h, access) = if args.len() == 2 {
        let path = typed_ro::<u16>(e, args[1], 4)?;
        if path.last() != Some(&0) { return None; }
        let file = CreateFileW(path.as_ptr(), 0x80000000, 5, nil, 3, 0x80, nil);
        if file == invalid { return None; }
        let mut length = 0;
        let h = if GetFileSizeEx(file, &mut length) != 0 && length == size as i64 {
            CreateFileMappingW(file, nil, 8, 0, 0, nil)
        } else { nil };
        CloseHandle(file);
        (h, 1) // PAGE_WRITECOPY, FILE_MAP_COPY: no JS write can mutate disk.
    } else {
        (CreateFileMappingW(invalid, nil, 4, 0, size, nil), 2)
    };
    if h.is_null() { return None; }
    let view = MapViewOfFile(h, access, 0, 0, size as usize);
    CloseHandle(h);
    if view.is_null() { return None; }
    let mut out = nil;
    if napi_create_external_arraybuffer(e, view, size as usize, release, nil, &mut out) != 0 {
        UnmapViewOfFile(view);
        return None;
    }
    Some(out)
}

// Triangular cell n = max*(max-1)/2 + min. Each block has 4096 cells.
// The sorted block directory avoids allocating holes for sparse histories.
unsafe fn project(e: H, args: &[H]) -> Option<H> {
    let blocks = typed_ro::<f64>(e, args[0], NAPI_FLOAT64)?;
    let bits = typed_ro::<u8>(e, args[1], 1)?;
    let left = typed_ro::<u32>(e, args[2], NAPI_UINT32)?;
    let right = typed_ro::<u32>(e, args[3], NAPI_UINT32)?;
    if bits.len() != blocks.len().checked_mul(1024)? { return None; }
    let stride = (right.len() + 31) >> 5;
    let len = stride.checked_mul(left.len())?;
    let (mut data, mut ab, mut out) = (ptr::null_mut(), ptr::null_mut(), ptr::null_mut());
    if napi_create_arraybuffer(e, len.checked_mul(4)?, &mut data, &mut ab) != 0 ||
        napi_create_typedarray(e, 6, len, ab, 0, &mut out) != 0 || data.is_null() { return None; }
    let result = slice::from_raw_parts_mut(data.cast::<u32>(), len);
    let mut cached = None;
    for (i, &a) in left.iter().enumerate() {
        if a == EMPTY { continue; }
        for (j, &b) in right.iter().enumerate() {
            if b == EMPTY || a == b { continue; }
            let hi = a.max(b) as u64;
            let cell = hi * (hi - 1) / 2 + a.min(b) as u64;
            let block = cell >> 12;
            let index = match cached {
                Some((key, pos)) if block == key => pos,
                _ => {
                    let direct = block as usize;
                    let pos = if blocks.get(direct) == Some(&(block as f64)) {
                        Some(direct)
                    } else {
                        blocks.binary_search_by(|v| v.total_cmp(&(block as f64))).ok()
                    };
                    cached = Some((block, pos));
                    pos
                }
            };
            if let Some(pos) = index {
                let byte = bits[pos * 1024 + ((cell as usize >> 2) & 1023)];
                if (byte >> ((cell & 3) * 2)) & 3 != 0 {
                    result[i * stride + (j >> 5)] |= 1 << (j & 31);
                }
            }
        }
    }
    Some(out)
}
