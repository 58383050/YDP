//! Windows x64 asynchronous image jobs. Sharp initializes the shared libvips DLL.
#![no_std]
mod dct;
mod sampling;
use core::{ffi::c_void, ptr, mem::size_of};
type H = *mut c_void;
const NIL: H = ptr::null_mut();

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    unsafe { core::arch::asm!("ud2", options(noreturn)) }
}

#[no_mangle]
pub static _fltused: i32 = 0;

#[link(name = "msvcrt.dll", kind = "raw-dylib", modifiers = "+verbatim")]
#[allow(dead_code)]
extern "C" {
    fn memcpy(dst: H, src: *const c_void, n: usize) -> H;
    fn memset(dst: H, value: i32, n: usize) -> H;
}

#[link(name = "libvips-42.dll", kind = "raw-dylib", modifiers = "+verbatim")]
extern "C" {
    fn g_memdup2(p: H, n: usize) -> H;
    fn g_malloc(n: usize) -> H;
    fn g_free(p: H);
    fn vips_error_clear();
}

#[link(name = "node.exe", kind = "raw-dylib", modifiers = "+verbatim")]
extern "C" {
    fn napi_create_function(e: H, name: *const u8, len: usize, f: unsafe extern "C" fn(H,H)->H, d: H, out: *mut H) -> i32;
    fn napi_get_cb_info(e: H, info: H, count: *mut usize, args: *mut H, this: H, data: H) -> i32;
    fn napi_get_typedarray_info(e: H, v: H, kind: *mut i32, len: *mut usize, data: *mut H, ab: H, offset: H) -> i32;
    fn napi_get_value_uint32(e: H, v: H, out: *mut u32) -> i32;
    fn napi_create_string_utf8(e: H, s: *const u8, n: usize, out: *mut H) -> i32;
    fn napi_create_promise(e: H, deferred: *mut H, promise: *mut H) -> i32;
    fn napi_create_async_work(e: H, resource: H, name: H, execute: unsafe extern "C" fn(H,H),
        complete: unsafe extern "C" fn(H,i32,H), data: H, work: *mut H) -> i32;
    fn napi_queue_async_work(e: H, work: H) -> i32;
    fn napi_delete_async_work(e: H, work: H) -> i32;
    fn napi_create_buffer_copy(e: H, n: usize, bytes: H, data: H, result: *mut H) -> i32;
    fn napi_resolve_deferred(e: H, deferred: H, result: H) -> i32;
    fn napi_reject_deferred(e: H, deferred: H, reason: H) -> i32;
    fn napi_create_error(e: H, code: H, msg: H, out: *mut H) -> i32;
    fn napi_throw_type_error(e: H, code: *const u8, msg: *const u8) -> i32;
}

struct Job {
    work: H, deferred: H,
    input: H, len: usize, cos: H,
    format: u32, width: u32, height: u32, edge: u32, quality: u32,
    result: H, size: usize,
}

unsafe extern "C" fn execute(_: H, data: H) {
    let job = &mut *data.cast::<Job>();
    if job.edge != 0 {
        job.result = sampling::cover(job);
    } else {
        let out = g_malloc(2088);
        if job.format == 0 {
            ptr::copy_nonoverlapping(job.input.cast::<u8>(), out.cast(), 2064);
        } else if !sampling::samples(job, out.cast()) {
            g_free(out);
            vips_error_clear();
            return;
        }
        dct::finish(out.cast(), job.cos.cast());
        job.result = out;
        job.size = 2088;
    }
    vips_error_clear();
}

unsafe extern "C" fn complete(env: H, status: i32, data: H) {
    let job = data.cast::<Job>().read();
    if !env.is_null() {
        let mut value = NIL;
        if status == 0 && !job.result.is_null() &&
            napi_create_buffer_copy(env, job.size, job.result, NIL, &mut value) == 0 {
            napi_resolve_deferred(env, job.deferred, value);
        } else {
            let mut message = NIL;
            napi_create_string_utf8(env, b"Image processing failed".as_ptr(), 23, &mut message);
            napi_create_error(env, NIL, message, &mut value);
            napi_reject_deferred(env, job.deferred, value);
        }
        if !job.work.is_null() { napi_delete_async_work(env, job.work); }
    }
    g_free(job.result);
    g_free(job.cos);
    g_free(job.input);
    g_free(data);
}

unsafe fn typed(e: H, v: H, expected: i32) -> Option<(H, usize)> {
    let (mut p, mut n, mut kind) = (NIL, 0, -1);
    (napi_get_typedarray_info(e, v, &mut kind, &mut n, &mut p, NIL, NIL) == 0 &&
        kind == expected && n > 0 && !p.is_null()).then_some((p, n))
}

unsafe fn queue(e: H, info: H) -> Option<H> {
    let mut args = [NIL; 6];
    let mut n = args.len();
    if napi_get_cb_info(e, info, &mut n, args.as_mut_ptr(), NIL, NIL) != 0 || n != 6 { return None; }
    let mut params = [0; 4];
    for (value, p) in args[1..5].iter().zip(&mut params) {
        if napi_get_value_uint32(e, *value, p) != 0 { return None; }
    }
    let [format, width, height, edge] = params;
    let (bytes, len) = typed(e, args[0], 1)?;
    let mut quality = 0;
    let table = if edge == 0 {
        let (table, count) = typed(e, args[5], 8)?;
        if count != 256 { return None; }
        table
    } else {
        if napi_get_value_uint32(e, args[5], &mut quality) != 0 { return None; }
        NIL
    };
    if format > 3 || width == 0 || height == 0 ||
        (format == 0 && (len != 2064 || edge != 0)) { return None; }
    let (mut name, mut deferred, mut promise) = (NIL, NIL, NIL);
    if napi_create_string_utf8(e, b"raster".as_ptr(), 6, &mut name) != 0 ||
        napi_create_promise(e, &mut deferred, &mut promise) != 0 { return None; }
    // An ArrayBuffer may be transferred after return. Only owned snapshots cross threads.
    let data = g_malloc(size_of::<Job>());
    let job = data.cast::<Job>();
    job.write(Job {
        work: NIL, deferred, input: g_memdup2(bytes, len), len,
        cos: if edge == 0 { g_memdup2(table, 2048) } else { NIL },
        format, width, height, edge, quality, result: NIL, size: 0,
    });
    if napi_create_async_work(e, NIL, name, execute, complete, data, &mut (*job).work) != 0 ||
        napi_queue_async_work(e, (*job).work) != 0 { complete(e, -1, data); }
    Some(promise)
}

unsafe extern "C" fn raster(e: H, info: H) -> H {
    queue(e, info).unwrap_or_else(|| {
        napi_throw_type_error(e, ptr::null(), b"Invalid raster request\0".as_ptr());
        NIL
    })
}

#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(e: H, _: H) -> H {
    let mut value = NIL;
    napi_create_function(e, b"raster".as_ptr(), 6, raster, NIL, &mut value);
    value
}
