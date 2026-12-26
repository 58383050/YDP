//! Stage-2 strong-duplicate image kernel (128x128 RGB, Windows x64 Node-API).
//! Distinguishes cross-site recompression/resize/1px-shift from localized anime
//! expression/blush/text/accessory variants via 3x3 shift-tolerant symmetric RGB &
//! chroma residuals plus overlapping 16x16 tile SSIM.
#![no_std]
extern crate alloc;

use alloc::vec;
use core::{
    alloc::{GlobalAlloc, Layout},
    ffi::c_void,
    ptr,
    slice,
};

type H = *mut c_void;
type Callback = unsafe extern "C" fn(H, H) -> H;

const NAPI_UINT8: i32 = 1;
const NAPI_FLOAT64: i32 = 8;
const N: usize = 128;
const PIXELS: usize = N * N;
const RGB_BYTES: usize = PIXELS * 3;
const OUT_LEN: usize = 8;

#[link(name = "node.exe", kind = "raw-dylib", modifiers = "+verbatim")]
extern "C" {
    fn napi_create_function(e: H, s: *const u8, n: usize, f: Callback, d: H, o: *mut H) -> i32;
    fn napi_get_cb_info(e: H, i: H, n: *mut usize, args: *mut H, this: *mut H, d: *mut H) -> i32;
    fn napi_get_typedarray_info(
        e: H, v: H, kind: *mut i32, len: *mut usize, data: *mut H, ab: *mut H, off: *mut usize,
    ) -> i32;
    fn napi_throw_type_error(e: H, code: *const u8, msg: *const u8) -> i32;
}

#[link(name = "msvcrt", kind = "raw-dylib")]
extern "C" {
    pub fn memcpy(dest: *mut c_void, src: *const c_void, n: usize) -> *mut c_void;
    pub fn memset(dest: *mut c_void, byte: i32, n: usize) -> *mut c_void;
}

#[no_mangle]
pub static _fltused: i32 = 0;

#[link(name = "kernel32", kind = "raw-dylib")]
extern "system" {
    fn GetProcessHeap() -> H;
    fn HeapAlloc(h: H, flags: u32, n: usize) -> H;
    fn HeapFree(h: H, flags: u32, v: H) -> i32;
}

struct Heap;
unsafe impl GlobalAlloc for Heap {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 {
        if l.align() > 16 {
            return ptr::null_mut();
        }
        HeapAlloc(GetProcessHeap(), 0, l.size()).cast()
    }
    unsafe fn dealloc(&self, p: *mut u8, _: Layout) {
        HeapFree(GetProcessHeap(), 0, p.cast());
    }
}

#[global_allocator]
static HEAP: Heap = Heap;

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    unsafe { core::arch::asm!("ud2", options(noreturn)) }
}

#[inline(always)]
fn abs_i32(x: i32) -> i32 {
    if x < 0 { -x } else { x }
}

#[inline(always)]
fn best_match_3x3(r: i32, g: i32, b: i32, other: &[u8], cx: usize, cy: usize) -> (u16, u16) {
    let rg = r - g;
    let bg = b - g;
    let mut best_d = i32::MAX;
    let mut best_ch = 0i32;
    for oy in 0..3usize {
        let row = (cy + oy - 1) * N;
        for ox in 0..3usize {
            let idx = (row + (cx + ox - 1)) * 3;
            let or = i32::from(other[idx]);
            let og = i32::from(other[idx + 1]);
            let ob = i32::from(other[idx + 2]);
            let d = abs_i32(r - or) + abs_i32(g - og) + abs_i32(b - ob);
            if d < best_d {
                best_d = d;
                best_ch = abs_i32(rg - (or - og)) + abs_i32(bg - (ob - og));
                if d == 0 {
                    return (0, 0);
                }
            }
        }
    }
    (best_d as u16, best_ch as u16)
}

fn compute(a: &[u8], b: &[u8]) -> [f64; OUT_LEN] {
    let mut ya = vec![0u8; PIXELS];
    let mut yb = vec![0u8; PIXELS];
    for i in 0..PIXELS {
        let k = i * 3;
        ya[i] = ((77 * u32::from(a[k]) + 150 * u32::from(a[k + 1]) + 29 * u32::from(a[k + 2])) >> 8) as u8;
        yb[i] = ((77 * u32::from(b[k]) + 150 * u32::from(b[k + 1]) + 29 * u32::from(b[k + 2])) >> 8) as u8;
    }

    // 1. Best (dx, dy) in {-1, 0, +1}^2 minimizing inner 126x126 luma MAE; (0, 0) wins ties.
    const SHIFTS: [(isize, isize); 9] = [
        (0, 0), (-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1),
    ];
    let mut best_dx = 0isize;
    let mut best_dy = 0isize;
    let mut best_mae = u32::MAX;
    for &(dx, dy) in &SHIFTS {
        let mut sum = 0u32;
        for y in 1..N - 1 {
            let row_a = y * N;
            let row_b = ((y as isize + dy) as usize) * N;
            for x in 1..N - 1 {
                let bx = (x as isize + dx) as usize;
                sum += u32::from(ya[row_a + x].abs_diff(yb[row_b + bx]));
            }
        }
        if sum < best_mae {
            best_mae = sum;
            best_dx = dx;
            best_dy = dy;
            if sum == 0 {
                break;
            }
        }
    }

    // 2. Symmetric 3x3 shift-tolerant RGB & chroma residual on inner [2..N-2].
    // Stored as raw sums (RGB sum /3, chroma sum /2 applied at aggregation).
    let mut tol_rgb = vec![0u16; PIXELS];
    let mut tol_ch = vec![0u16; PIXELS];
    let mut global_tol_sum = 0u64;
    let global_count = (N - 4) * (N - 4);
    for y in 2..N - 2 {
        let by0 = (y as isize + best_dy) as usize;
        for x in 2..N - 2 {
            let bx0 = (x as isize + best_dx) as usize;
            let ia = (y * N + x) * 3;
            let ib = (by0 * N + bx0) * 3;
            let (dab, cab) = best_match_3x3(
                i32::from(a[ia]), i32::from(a[ia + 1]), i32::from(a[ia + 2]),
                b, bx0, by0,
            );
            let (dba, cba) = best_match_3x3(
                i32::from(b[ib]), i32::from(b[ib + 1]), i32::from(b[ib + 2]),
                a, x, y,
            );
            let sym_d = if dab > dba { dab } else { dba };
            let sym_c = if cab > cba { cab } else { cba };
            let pos = y * N + x;
            tol_rgb[pos] = sym_d;
            tol_ch[pos] = sym_c;
            global_tol_sum += u64::from(sym_d);
        }
    }

    // 3. Overlapping 16x16 tiles (stride 8) on [2..N-2].
    const C1: f64 = 6.5025;
    const C2: f64 = 58.5225;
    let mut min_ssim = 1.0f64;
    let mut sum_ssim = 0.0f64;
    let mut tile_count = 0u32;
    let mut max_tile_tol = 0u32;
    let mut max_tile_ch = 0u32;
    let mut max_outliers = 0u32;

    let mut ty = 2usize;
    while ty <= N - 18 {
        let mut tx = 2usize;
        while tx <= N - 18 {
            let mut sa = 0u64;
            let mut sb = 0u64;
            let mut sa2 = 0u64;
            let mut sb2 = 0u64;
            let mut sab = 0u64;
            let mut t_tol = 0u32;
            let mut t_ch = 0u32;
            let mut outliers = 0u32;
            for y in ty..ty + 16 {
                let by = (y as isize + best_dy) as usize;
                let ra = y * N;
                let rb = by * N;
                for x in tx..tx + 16 {
                    let bx = (x as isize + best_dx) as usize;
                    let pa = u64::from(ya[ra + x]);
                    let pb = u64::from(yb[rb + bx]);
                    sa += pa;
                    sb += pb;
                    sa2 += pa * pa;
                    sb2 += pb * pb;
                    sab += pa * pb;
                    let tr = u32::from(tol_rgb[ra + x]);
                    t_tol += tr;
                    t_ch += u32::from(tol_ch[ra + x]);
                    // tr / 3 > 16  <=>  tr > 48
                    if tr > 48 {
                        outliers += 1;
                    }
                }
            }
            const CNT: f64 = 256.0;
            let ma = (sa as f64) / CNT;
            let mb = (sb as f64) / CNT;
            let va_raw = (sa2 as f64) / CNT - ma * ma;
            let vb_raw = (sb2 as f64) / CNT - mb * mb;
            let va = if va_raw > 0.0 { va_raw } else { 0.0 };
            let vb = if vb_raw > 0.0 { vb_raw } else { 0.0 };
            let cov = (sab as f64) / CNT - ma * mb;
            let ssim = ((2.0 * ma * mb + C1) * (2.0 * cov + C2))
                / ((ma * ma + mb * mb + C1) * (va + vb + C2));
            if ssim < min_ssim {
                min_ssim = ssim;
            }
            sum_ssim += ssim;
            tile_count += 1;
            if t_tol > max_tile_tol {
                max_tile_tol = t_tol;
            }
            if t_ch > max_tile_ch {
                max_tile_ch = t_ch;
            }
            if outliers > max_outliers {
                max_outliers = outliers;
            }
            tx += 8;
        }
        ty += 8;
    }

    [
        best_dx as f64,
        best_dy as f64,
        (global_tol_sum as f64) / ((global_count as f64) * 3.0),
        sum_ssim / (tile_count as f64),
        min_ssim,
        (max_tile_tol as f64) / (256.0 * 3.0),
        (max_tile_ch as f64) / (256.0 * 2.0),
        (max_outliers as f64) / 256.0,
    ]
}

unsafe fn array(env: H, value: H, expected_kind: i32, expected_len: usize) -> Option<H> {
    let mut data = ptr::null_mut();
    let mut length = 0usize;
    let mut kind = -1i32;
    let status = napi_get_typedarray_info(
        env, value, &mut kind, &mut length, &mut data, ptr::null_mut(), ptr::null_mut(),
    );
    (status == 0 && kind == expected_kind && length == expected_len && !data.is_null()).then_some(data)
}

unsafe extern "C" fn compare_strong(env: H, info: H) -> H {
    let mut args = [ptr::null_mut(); 3];
    let mut count = args.len();
    let nil = ptr::null_mut();
    if napi_get_cb_info(env, info, &mut count, args.as_mut_ptr(), nil, nil) == 0 && count == 3 {
        if let (Some(a), Some(b), Some(out)) = (
            array(env, args[0], NAPI_UINT8, RGB_BYTES),
            array(env, args[1], NAPI_UINT8, RGB_BYTES),
            array(env, args[2], NAPI_FLOAT64, OUT_LEN),
        ) {
            let sa = slice::from_raw_parts(a.cast::<u8>(), RGB_BYTES);
            let sb = slice::from_raw_parts(b.cast::<u8>(), RGB_BYTES);
            let res = compute(sa, sb);
            let dst = out.cast::<f64>();
            for (i, v) in res.iter().enumerate() {
                dst.add(i).write_volatile(*v);
            }
            return args[2];
        }
    }
    napi_throw_type_error(env, ptr::null(), b"Invalid strong-duplicate buffers\0".as_ptr());
    ptr::null_mut()
}

#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(env: H, _: H) -> H {
    let mut value = ptr::null_mut();
    napi_create_function(env, b"compareStrong".as_ptr(), 13, compare_strong, ptr::null_mut(), &mut value);
    value
}
