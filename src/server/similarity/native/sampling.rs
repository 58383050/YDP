//! libvips 8.16 C ABI. Only opaque, unprofiled 8-bit sRGB enters this path.
use super::{g_free, Job, H, NIL};
use core::ptr;

#[link(name = "libvips-42.dll", kind = "raw-dylib", modifiers = "+verbatim")]
extern "C" {
    fn g_object_unref(p: H);
    fn vips_image_get_width(p: H) -> i32;
    fn vips_image_get_height(p: H) -> i32;
    fn vips_image_copy_memory(p: H) -> H;
    fn vips_jpegload_buffer(p: H, len: usize, out: *mut H, ...) -> i32;
    fn vips_pngload_buffer(p: H, len: usize, out: *mut H, ...) -> i32;
    fn vips_webpload_buffer(p: H, len: usize, out: *mut H, ...) -> i32;
    fn vips_colourspace(p: H, out: *mut H, space: i32, ...) -> i32;
    fn vips_resize(p: H, out: *mut H, scale: f64, ...) -> i32;
    fn vips_extract_area(p: H, out: *mut H, x: i32, y: i32, w: i32, h: i32, ...) -> i32;
    fn vips_image_write_to_memory(p: H, len: *mut usize) -> H;
    fn vips_webpsave_buffer(p: H, out: *mut H, len: *mut usize, ...) -> i32;
}

struct Image(H);
impl Drop for Image {
    fn drop(&mut self) { unsafe { g_object_unref(self.0); } }
}

fn image(op: impl FnOnce(*mut H) -> i32) -> Option<Image> {
    let mut p = NIL;
    if op(&mut p) != 0 || p.is_null() { None } else { Some(Image(p)) }
}

fn ratio(w: u32, h: u32, x: u32, y: u32, inside: bool) -> f64 {
    let a = w as f64 / x as f64;
    let b = h as f64 / y as f64;
    if inside { a.max(b).max(1.0) } else { a.min(b) }
}

fn preload(j: &Job, x: u32, y: u32) -> f64 {
    let r = ratio(j.width, j.height, x, y, j.edge != 0)
        .min(j.width.min(j.height) as f64);
    match j.format {
        1 => {
            // Leave room for final Lanczos filtering at libjpeg rounding boundaries.
            let n = if r >= 8.0 { 8 } else if r >= 4.0 { 4 } else if r >= 2.0 { 2 } else { 1 };
            if n > 1 && r as i32 == n { (n / 2) as f64 } else { n as f64 }
        }
        3 => 1.0 / r.max(1.0),
        _ => 1.0,
    }
}

unsafe fn load(j: &Job, scale: f64) -> Option<Image> {
    // VIPS_ACCESS_SEQUENTIAL, VIPS_FAIL_ON_WARNING.
    let access = c"access".as_ptr();
    let fail = c"fail_on".as_ptr();
    image(|out| match j.format {
        1 => vips_jpegload_buffer(j.input, j.len, out, access, 1, fail, 3, c"shrink".as_ptr(), scale as i32, NIL),
        3 => vips_webpload_buffer(j.input, j.len, out, access, 1, fail, 3, c"scale".as_ptr(), scale, NIL),
        _ => vips_pngload_buffer(j.input, j.len, out, access, 1, fail, 3, NIL),
    })
}

unsafe fn resized(src: &Image, x: u32, y: u32, inside: bool, grey: bool) -> Option<Image> {
    let w = vips_image_get_width(src.0) as u32;
    let h = vips_image_get_height(src.0) as u32;
    let r = ratio(w, h, x, y, inside);
    let mono;
    let input = if grey {
        mono = image(|out| vips_colourspace(src.0, out, 1, NIL))?;
        mono.0
    } else { src.0 };
    let scaled = image(|out| vips_resize(input, out, 1.0 / r.min(w as f64),
        c"vscale".as_ptr(), 1.0 / r.min(h as f64), c"kernel".as_ptr(), 5, NIL))?;
    if inside { return Some(scaled); }
    let dx = vips_image_get_width(scaled.0) - x as i32;
    let dy = vips_image_get_height(scaled.0) - y as i32;
    if dx == 0 && dy == 0 { return Some(scaled); }
    image(|out| vips_extract_area(scaled.0, out, (dx + 1) / 2, (dy + 1) / 2, x as i32, y as i32, NIL))
}

pub(super) unsafe fn cover(j: &mut Job) -> H {
    let edge = j.edge;
    let Some(img) = load(j, preload(j, edge, edge))
        .and_then(|src| resized(&src, edge, edge, true, false)) else { return NIL };
    let mut out = NIL;
    if vips_webpsave_buffer(img.0, &mut out, &mut j.size, c"keep".as_ptr(), 0,
        c"Q".as_ptr(), j.quality as i32, c"effort".as_ptr(), 4, NIL) != 0 { return NIL; }
    out
}

unsafe fn write(src: &Image, x: u32, y: u32, grey: bool, dest: *mut u8) -> bool {
    let Some(sample) = resized(src, x, y, false, grey) else { return false };
    let mut len = 0;
    let p = vips_image_write_to_memory(sample.0, &mut len);
    if p.is_null() { return false; }
    let ok = len == (x * y * if grey { 1 } else { 3 }) as usize;
    if ok { ptr::copy_nonoverlapping(p.cast(), dest, len); }
    g_free(p);
    ok
}

pub(super) unsafe fn samples(j: &Job, out: *mut u8) -> bool {
    let mut shared: Option<Image> = None;
    let mut previous = 0.0;
    let targets = [(32,32,true,0), (17,16,true,1024), (16,16,false,1296)];
    for (i, &(x,y,grey,offset)) in targets.iter().enumerate() {
        let scale = preload(j, x, y);
        if scale != previous { shared = None; }
        let single;
        let src = if let Some(ref cached) = shared {
            cached
        } else {
            let Some(decoded) = load(j, scale) else { return false };
            let pixels = vips_image_get_width(decoded.0) as i64 * vips_image_get_height(decoded.0) as i64;
            if pixels <= 262144 && targets.get(i+1).is_some_and(|&(a,b,_,_)| preload(j,a,b) == scale) {
                let p = vips_image_copy_memory(decoded.0);
                if p.is_null() { return false; }
                previous = scale;
                shared.insert(Image(p))
            } else {
                single = decoded;
                &single
            }
        };
        if !write(src, x, y, grey, out.add(offset)) { return false; }
    }
    true
}
