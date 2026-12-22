#![no_std]
extern crate alloc;
mod bridge;
mod links;
mod cover;
mod panel;
use bridge::Export;
use core::ffi::c_void;
static OPS:&[Export]=&[
    Export(b"group\0",2,panel::group),
    Export(b"failures\0",1,panel::failures),
    Export(b"segments\0", 1, links::segments),
    Export(b"step\0", 7, links::step),
    Export(b"schedule\0", 5, cover::schedule),
    Export(b"lookup\0", 3, cover::lookup),
    Export(b"admit\0", 5, cover::admit),
];
#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(env:*mut c_void,exports:*mut c_void)->*mut c_void {
    bridge::register(env,exports,OPS)
}
