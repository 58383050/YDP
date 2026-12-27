//! GM-085 fixed-size image metrics. The caller owns both byte buffers.
//! Synchronous, bounded batches. No threads or retained JS pointers.
#![no_std]

use core::{ffi::c_void, mem::MaybeUninit, ptr};
type Handle = *mut c_void;
const GREY: usize = 1024;
const GRAD: usize = 272;
const COLOR: usize = 768;
const SIZE: usize = GREY + GRAD + COLOR + 8;

fn metrics(a: &[u8; SIZE], b: &[u8; SIZE]) -> [u32; 4] {
    // 1024 * 255² fits in u32. Centering after summation is exact for 32² samples.
    let mut dot = 0;
    for i in 0..GREY {
        dot += u32::from(a[i]) * u32::from(b[i]);
    }
    let mut bits = 0;
    for y in 0..16 {
        let start = GREY + 17 * y;
        for i in start..start + 16 {
            bits += ((a[i] > a[i + 1]) != (b[i] > b[i + 1])) as u32;
        }
    }
    let mut color = 0;
    for i in GREY + GRAD..SIZE - 8 {
        color += u32::from(a[i].abs_diff(b[i]));
    }
    let mut ph = 0;
    for i in SIZE - 8..SIZE {
        ph += (a[i] ^ b[i]).count_ones();
    }
    [dot, bits, color, ph]
}

#[link(name = "node.exe", kind = "raw-dylib", modifiers = "+verbatim")]
unsafe extern "C" {
    fn napi_create_function(env: Handle, name: *const u8, len: usize,
        callback: unsafe extern "C" fn(Handle, Handle) -> Handle,
        data: Handle, value: *mut Handle) -> i32;
    fn napi_get_cb_info(env: Handle, info: Handle, argc: *mut usize, argv: *mut Handle,
        this: *mut Handle, data: *mut Handle) -> i32;
    fn napi_get_typedarray_info(env: Handle, value: Handle, kind: *mut i32,
        length: *mut usize, data: *mut Handle, array_buffer: *mut Handle, offset: *mut usize) -> i32;
    fn napi_throw_type_error(env: Handle, code: *const u8, msg: *const u8) -> i32;
}

unsafe fn array(env: Handle, value: Handle, expected: i32, width: usize) -> Option<(Handle, usize)> {
    let mut data = ptr::null_mut();
    let mut length = 0;
    let mut kind = -1;
    let status = napi_get_typedarray_info(env, value, &mut kind, &mut length,
        &mut data, ptr::null_mut(), ptr::null_mut());
    (status == 0 && kind == expected && length % width == 0 && !data.is_null())
        .then_some((data, length / width))
}

unsafe extern "C" fn compare(env: Handle, info: Handle) -> Handle {
    let mut args = [ptr::null_mut(); 3];
    let mut count = args.len();
    let nil = ptr::null_mut();
    if napi_get_cb_info(env, info, &mut count, args.as_mut_ptr(), nil, nil) == 0 && count == 3 {
        // N-API kinds: 1 = Uint8, 4 = Uint16, 6 = Uint32.
        // No JS callbacks or retained pointers. Validate bounds before dereference.
        if let (Some((a, n)), Some((out, k))) = (
            array(env, args[0], 1, SIZE),
            array(env, args[2], 6, 4),
        ) {
            if (1..=32).contains(&k) && (1..=64).contains(&n) {
                let mut results = [MaybeUninit::<[u32; 4]>::uninit(); 32];
                let valid = if let Some((indices, m)) = array(env, args[1], 4, 2) {
                    m == k && (0..k).all(|i| {
                        let [x, y] = indices.cast::<[u16; 2]>().add(i).read().map(usize::from);
                        if x >= n || y >= n { return false; }
                        let table = a.cast::<[u8; SIZE]>();
                        results[i].write(metrics(&*table.add(x), &*table.add(y)));
                        true
                    })
                } else if let Some((b, m)) = array(env, args[1], 1, SIZE) {
                    n == k && m == k && (0..k).all(|i| {
                        results[i].write(metrics(&*a.byte_add(i * SIZE).cast(), &*b.byte_add(i * SIZE).cast()));
                        true
                    })
                } else { false };
                if valid {
                    // Only initialized records are published, after all possibly overlapping reads.
                    for (i, value) in results.iter().take(k).enumerate() {
                        out.cast::<[u32; 4]>().add(i).write_volatile(value.assume_init());
                    }
                    return args[2];
                }
            }
        }
    }
    napi_throw_type_error(env, ptr::null(), b"Invalid similarity buffers\0".as_ptr());
    ptr::null_mut()
}

#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(env: Handle, _: Handle) -> Handle {
    let mut value = ptr::null_mut();
    napi_create_function(env, b"compare".as_ptr(), 7, compare, ptr::null_mut(), &mut value);
    value
}

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    unsafe { core::arch::asm!("ud2", options(noreturn)) }
}
