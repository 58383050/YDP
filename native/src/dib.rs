//! A top-down DIB selected once into its own DC. Never bind a window DC across paints.
use crate::Result;
use windows_sys::Win32::{Foundation::HWND, Graphics::Gdi::*};

// @state-holder The winit thread owns both handles and all writes to the selected bitmap.
pub struct Dib {
    dc: HDC,
    bitmap: HBITMAP,
    old: HGDIOBJ,
    bits: *mut u8,
    pub size: [usize; 2],
}

impl Dib {
    pub fn new(size: [usize; 2]) -> Result<Self> {
        let info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as _,
                biWidth: size[0] as i32,
                biHeight: -(size[1] as i32),
                biPlanes: 1,
                biBitCount: 32,
                ..Default::default()
            },
            ..Default::default()
        };
        // On failure, Drop releases every acquired handle, even before selection.
        unsafe {
            let mut surface = Self {
                size,
                dc: CreateCompatibleDC(std::ptr::null_mut()),
                bitmap: std::ptr::null_mut(),
                bits: std::ptr::null_mut(),
                old: std::ptr::null_mut(),
            };
            if surface.dc.is_null() {
                return Err("no memory DC".into());
            }
            let mut bits = std::ptr::null_mut();
            surface.bitmap = CreateDIBSection(
                surface.dc,
                &info,
                DIB_RGB_COLORS,
                &mut bits,
                std::ptr::null_mut(),
                0,
            );
            if surface.bitmap.is_null() {
                return Err("cannot allocate DIB".into());
            }
            surface.bits = bits.cast();
            surface.old = SelectObject(surface.dc, surface.bitmap);
            if surface.old.is_null() {
                return Err("cannot select DIB".into());
            }
            Ok(surface)
        }
    }

    pub fn pixels(&mut self) -> &mut [u8] {
        // GDI DWORD aligns 32-bit scanlines without padding. The only GDI
        // reader finishes before present returns. Borrow cannot outlive bitmap.
        unsafe { std::slice::from_raw_parts_mut(self.bits, self.size[0] * self.size[1] * 4) }
    }

    pub fn present(&self, hwnd: HWND) -> Result<()> {
        unsafe {
            let dest = GetDC(hwnd);
            if dest.is_null() {
                return Err("no window DC".into());
            }
            let copied = BitBlt(
                dest,
                0,
                0,
                self.size[0] as _,
                self.size[1] as _,
                self.dc,
                0,
                0,
                SRCCOPY,
            );
            let flushed = GdiFlush();
            ReleaseDC(hwnd, dest);
            if copied == 0 || flushed == 0 {
                return Err("DIB presentation failed".into());
            }
        }
        Ok(())
    }
}

impl Drop for Dib {
    fn drop(&mut self) {
        unsafe {
            if !self.old.is_null() {
                SelectObject(self.dc, self.old);
            }
            if !self.bitmap.is_null() {
                DeleteObject(self.bitmap);
            }
            if !self.dc.is_null() {
                DeleteDC(self.dc);
            }
        }
    }
}
