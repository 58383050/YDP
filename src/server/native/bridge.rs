//! Windows x64 Node-API. Handles are scoped to the synchronous callback.
//! No JS reference or buffer pointer is kept across calls.
#![allow(dead_code)]
use core::{ffi::c_void,ptr,alloc::{GlobalAlloc,Layout}};
use alloc::vec::Vec;

type H = *mut c_void;
type Callback = unsafe extern "C" fn(H,H)->H;
#[link(name="node.exe",kind="raw-dylib",modifiers="+verbatim")]
extern "C" {
    fn napi_get_cb_info(e:H,i:H,n:*mut usize,args:*mut H,this:*mut H,data:*mut H)->i32;
    fn napi_create_function(e:H,s:*const u8,n:usize,f:Callback,data:H,out:*mut H)->i32;
    fn napi_set_named_property(e:H,obj:H,name:*const u8,v:H)->i32;
    fn napi_get_named_property(e:H,obj:H,name:*const u8,out:*mut H)->i32;
    fn napi_get_element(e:H,obj:H,i:u32,out:*mut H)->i32;
    fn napi_set_element(e:H,obj:H,i:u32,v:H)->i32;
    fn napi_get_array_length(e:H,obj:H,out:*mut u32)->i32;
    fn napi_create_array_with_length(e:H,n:usize,out:*mut H)->i32;
    fn napi_create_double(e:H,x:f64,out:*mut H)->i32;
    fn napi_get_value_double(e:H,v:H,out:*mut f64)->i32;
    fn napi_create_string_utf8(e:H,s:*const u8,n:usize,out:*mut H)->i32;
    fn napi_get_value_string_utf8(e:H,v:H,s:*mut u8,n:usize,out:*mut usize)->i32;
    fn napi_get_value_bool(e:H,v:H,out:*mut bool)->i32;
    fn napi_get_boolean(e:H,x:bool,out:*mut H)->i32;
    fn napi_typeof(e:H,v:H,t:*mut i32)->i32;
    fn napi_strict_equals(e:H,x:H,y:H,out:*mut bool)->i32;
    fn napi_call_function(e:H,this:H,f:H,n:usize,args:*const H,out:*mut H)->i32;
    fn napi_throw_type_error(e:H,code:*const u8,s:*const u8)->i32;
}

// Link compiler-generated memory operations to the Windows CRT.
#[link(name="msvcrt",kind="raw-dylib")]
extern "C" {
    pub fn memcpy(dest:*mut c_void,src:*const c_void,n:usize)->*mut c_void;
    pub fn memset(dest:*mut c_void,byte:i32,n:usize)->*mut c_void;
    pub fn memmove(dest:*mut c_void,src:*const c_void,n:usize)->*mut c_void;
}
#[no_mangle]
pub static _fltused:i32=0;

#[link(name="kernel32",kind="raw-dylib")]
extern "system" {
    fn GetProcessHeap()->H;
    fn HeapAlloc(h:H,flags:u32,n:usize)->H;
    fn HeapFree(h:H,flags:u32,v:H)->i32;
}

struct Heap;
unsafe impl GlobalAlloc for Heap {
    unsafe fn alloc(&self,l:Layout)->*mut u8 {
        if l.align()>16 {return ptr::null_mut()}
        HeapAlloc(GetProcessHeap(),0,l.size()).cast()
    }
    unsafe fn dealloc(&self,p:*mut u8,_:Layout) {HeapFree(GetProcessHeap(),0,p.cast());}
}
#[global_allocator]
static HEAP:Heap=Heap;
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { unsafe { core::arch::asm!("ud2",options(noreturn)) } }

pub type R<T=Js> = Result<T,()>;
#[derive(Copy,Clone)]
pub struct Js(H,H);
fn ok(code:i32)->R<()> {if code==0 {Ok(())} else {Err(())}}
impl Js {
    fn out(self,f:impl FnOnce(*mut H)->i32)->R {
        let mut v=ptr::null_mut(); ok(f(&mut v))?; Ok(Js(self.0,v))
    }
    pub fn get(self,key:&'static [u8])->R {
        if key.last()!=Some(&0){return Err(())}
        self.out(|o|unsafe{napi_get_named_property(self.0,self.1,key.as_ptr(),o)})
    }
    pub fn at(self,i:u32)->R {self.out(|o|unsafe{napi_get_element(self.0,self.1,i,o)})}
    pub fn put(self,i:u32,v:Js)->R<()> {ok(unsafe{napi_set_element(self.0,self.1,i,v.1)})}
    pub fn len(self)->R<u32> {
        let mut n=0; ok(unsafe{napi_get_array_length(self.0,self.1,&mut n)})?; Ok(n)
    }
    pub fn array(self,n:u32)->R {self.out(|o|unsafe{napi_create_array_with_length(self.0,n as usize,o)})}
    pub fn number(self,x:f64)->R {self.out(|o|unsafe{napi_create_double(self.0,x,o)})}
    pub fn value(self)->R<f64> {
        let mut x=0.; ok(unsafe{napi_get_value_double(self.0,self.1,&mut x)})?; Ok(x)
    }
    pub fn flag(self)->R<bool> {
        let mut x=false; ok(unsafe{napi_get_value_bool(self.0,self.1,&mut x)})?; Ok(x)
    }
    pub fn boolean(self,x:bool)->R {self.out(|o|unsafe{napi_get_boolean(self.0,x,o)})}
    pub fn same(self,v:Js)->R<bool> {
        let mut x=false; ok(unsafe{napi_strict_equals(self.0,self.1,v.1,&mut x)})?; Ok(x)
    }
    pub fn absent(self)->R<bool> {
        let mut t=0; ok(unsafe{napi_typeof(self.0,self.1,&mut t)})?; Ok(t<=1)
    }
    pub fn string(self,s:&[u8])->R {self.out(|o|unsafe{napi_create_string_utf8(self.0,s.as_ptr(),s.len(),o)})}
    pub fn bytes(self)->R<Vec<u8>> {
        let mut n=0;
        unsafe{
            ok(napi_get_value_string_utf8(self.0,self.1,ptr::null_mut(),0,&mut n))?;
            let mut v=Vec::with_capacity(n+1);
            ok(napi_get_value_string_utf8(self.0,self.1,v.as_mut_ptr(),n+1,&mut n))?;
            v.set_len(n);
            Ok(v)
        }
    }
    pub fn invoke<const N:usize>(self,receiver:Js,args:[Js;N])->R {
        let values=args.map(|x|x.1);
        self.out(|o|unsafe{napi_call_function(self.0,receiver.1,self.1,N,values.as_ptr(),o)})
    }
    pub fn method<const N:usize>(self,key:&'static [u8],args:[Js;N])->R {
        self.get(key)?.invoke(self,args)
    }
}
pub type Op=fn(&[Js])->R;
pub struct Export(pub &'static [u8],pub usize,pub Op);
unsafe extern "C" fn dispatch(e:H,i:H)->H {
    let nil=ptr::null_mut();
    let mut raw=[nil;10];
    let mut n=raw.len();
    let mut data=nil;
    if napi_get_cb_info(e,i,&mut n,raw.as_mut_ptr(),ptr::null_mut(),&mut data)==0 {
        let Export(_,arity,func)=&*data.cast::<Export>();
        if n==*arity && n<=raw.len() {
            if let Ok(out)=func(&raw.map(|v|Js(e,v))[..n]) {return out.1}
        }
    }
    napi_throw_type_error(e,ptr::null(),b"Invalid R275 native input\0".as_ptr());
    nil
}
pub unsafe fn register(e:H,obj:H,ops:&'static [Export])->H {
    for op in ops {
        let mut f=ptr::null_mut();
        if napi_create_function(e,op.0.as_ptr(),op.0.len()-1,dispatch,ptr::from_ref(op).cast_mut().cast(),&mut f)!=0
            || napi_set_named_property(e,obj,op.0.as_ptr(),f)!=0 {return ptr::null_mut()}
    }
    obj
}
