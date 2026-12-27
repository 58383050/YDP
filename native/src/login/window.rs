use crate::Result;
use qrcode::{Color, QrCode};
use std::{
    cell::Cell,
    ptr::{null, null_mut},
};
use windows_sys::{
    Win32::{Foundation::HWND, Graphics::Gdi::*, UI::WindowsAndMessaging::*},
    core::w,
};

const SIDE: usize = 320;
const SS_BITMAP: u32 = 14;
const SS_CENTER: u32 = 1;
const SS_WHITERECT: u32 = 6;
const SS_NOTIFY: u32 = 0x100;
const TITLE: *const u16 = w!("R275 · 哔哩哔哩授权");

fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain([0]).collect()
}

// @state-holder Own only our native root, its two children and the current
// bitmap. All operations run on the thread that created this root.
pub(super) struct Window {
    root: HWND,
    label: HWND,
    image: HWND,
    bitmap: Cell<HBITMAP>,
}

impl Window {
    pub(super) fn open() -> Result<Self> {
        // Predefined STATIC controls need no custom callback or shared user data.
        unsafe {
            let root = CreateWindowExW(
                WS_EX_DLGMODALFRAME,
                w!("STATIC"),
                TITLE,
                WS_CAPTION | WS_SYSMENU | WS_CLIPCHILDREN | SS_WHITERECT | SS_NOTIFY,
                CW_USEDEFAULT,
                CW_USEDEFAULT,
                404,
                472,
                null_mut(),
                null_mut(),
                null_mut(),
                null(),
            );
            if root.is_null() {
                return Err("创建授权窗口失败".into());
            }
            let child = |style, x, y, width, height| {
                CreateWindowExW(
                    0,
                    w!("STATIC"),
                    null(),
                    WS_CHILD | WS_VISIBLE | style,
                    x,
                    y,
                    width,
                    height,
                    root,
                    null_mut(),
                    null_mut(),
                    null(),
                )
            };
            let window = Self {
                root,
                label: child(SS_CENTER, 8, 16, 378, 60),
                image: child(SS_BITMAP, 37, 80, SIDE as i32, SIDE as i32),
                bitmap: Cell::new(null_mut()),
            };
            if window.label.is_null()
                || window.image.is_null()
                || SetWindowDisplayAffinity(root, WDA_EXCLUDEFROMCAPTURE) == 0
            {
                return Err("无法初始化受保护的授权窗口".into());
            }
            ShowWindow(root, SW_SHOW);
            Ok(window)
        }
    }

    pub(super) fn status(&self, text: &str) {
        unsafe {
            SetWindowTextW(self.label, wide(text).as_ptr());
        }
    }

    pub(super) fn present(&self, code: &QrCode) -> Result<()> {
        let info = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: SIDE as i32,
                biHeight: -(SIDE as i32),
                biPlanes: 1,
                biBitCount: 32,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut bits = null_mut();
        // A top-down 32-bit DIB has no row padding. Keep the high byte zero
        // so the STATIC control uses our bitmap without making an alpha copy.
        unsafe {
            let bitmap =
                CreateDIBSection(null_mut(), &info, DIB_RGB_COLORS, &mut bits, null_mut(), 0);
            if bitmap.is_null() {
                return Err("二维码绘制失败".into());
            }
            let pixels = std::slice::from_raw_parts_mut(bits.cast::<u32>(), SIDE * SIDE);
            pixels.fill(0xffffff);
            let modules = code.width();
            let scale = SIDE / (modules + 8);
            let pad = (SIDE - scale * modules) / 2;
            for y in 0..modules {
                for x in 0..modules {
                    if code[(x, y)] == Color::Dark {
                        for dy in 0..scale {
                            let offset = (pad + y * scale + dy) * SIDE + pad + x * scale;
                            pixels[offset..offset + scale].fill(0);
                        }
                    }
                }
            }
            self.replace(bitmap);
        }
        Ok(())
    }

    fn replace(&self, next: HBITMAP) {
        unsafe {
            SendMessageW(
                self.image,
                STM_SETIMAGE,
                IMAGE_BITMAP as usize,
                next as isize,
            );
            let old = self.bitmap.replace(next);
            if !old.is_null() {
                DeleteObject(old);
            }
        }
    }

    pub(super) fn clear(&self) {
        self.replace(null_mut());
    }

    pub(super) fn retry(&self, error: &str) -> bool {
        self.clear();
        self.status("授权未完成");
        unsafe {
            MessageBoxW(
                self.root,
                wide(error).as_ptr(),
                TITLE,
                MB_RETRYCANCEL | MB_ICONWARNING,
            ) == IDRETRY
        }
    }

    pub(super) fn active(&self) -> bool {
        unsafe {
            let mut msg = MSG::default();
            while PeekMessageW(&mut msg, self.root, 0, 0, PM_REMOVE) != 0 {
                if matches!(msg.message, WM_CLOSE | WM_QUIT)
                    || (msg.message == WM_KEYDOWN && msg.wParam == 27)
                {
                    return false;
                }
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
                if IsWindow(self.root) == 0 {
                    return false;
                }
            }
            IsWindow(self.root) != 0
        }
    }

    pub(super) fn close(&self) -> Result<()> {
        unsafe {
            self.clear();
            if DestroyWindow(self.root) == 0 {
                return Err("凭据已提交，但授权窗口关闭失败，请勿重复授权".into());
            }
        }
        Ok(())
    }
}

impl Drop for Window {
    fn drop(&mut self) {
        unsafe {
            if IsWindow(self.root) != 0 {
                self.clear();
                DestroyWindow(self.root);
            }
            if !self.bitmap.get().is_null() {
                DeleteObject(self.bitmap.get());
            }
        }
    }
}
