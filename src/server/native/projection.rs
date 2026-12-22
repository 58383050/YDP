#![no_std]
extern crate alloc;
mod bridge;
mod view;
use bridge::Export;
use core::ffi::c_void;
static OPS:&[Export]=&[
    Export(b"pages\0", 2, view::pages),
    Export(b"inventory\0", 5, view::inventory),
    Export(b"candidates\0", 5, view::candidates),
    Export(b"materialize\0", 4, view::materialize),
    Export(b"bindings\0",3,view::bindings),
    Export(b"participants\0",5,view::participants),
];
#[no_mangle]
pub unsafe extern "C" fn napi_register_module_v1(env:*mut c_void,exports:*mut c_void)->*mut c_void {
    bridge::register(env,exports,OPS)
}
