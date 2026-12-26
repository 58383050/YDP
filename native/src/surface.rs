use crate::{Result, desktop::Desktop, raster::Raster};
use eframe::egui;
use std::{sync::Arc, time::Instant};
use windows_sys::Win32::Graphics::Gdi::*;
use winit::{
    application::ApplicationHandler,
    dpi::LogicalSize,
    event::WindowEvent,
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop},
    raw_window_handle::{HasWindowHandle, RawWindowHandle},
    window::{Window, WindowId},
};

fn blit(window: &Window, pixels: &[u8], w: i32, h: i32) -> Result<()> {
    let RawWindowHandle::Win32(handle) = window.window_handle()?.as_raw() else {
        return Err("Windows required".into());
    };
    let hwnd = handle.hwnd.get() as _;
    let info = BITMAPINFO {
        bmiHeader: BITMAPINFOHEADER {
            biSize: std::mem::size_of::<BITMAPINFOHEADER>() as _,
            biWidth: w,
            biHeight: -h,
            biPlanes: 1,
            biBitCount: 32,
            ..Default::default()
        },
        ..Default::default()
    };
    // HWND is live on its owner thread. Pixels are w*h tightly packed BGRA
    // quads, borrowed until the synchronous top-down copy completes.
    unsafe {
        let dc = GetDC(hwnd);
        if dc.is_null() {
            return Err("no window DC".into());
        }
        let rows = StretchDIBits(
            dc,
            0,
            0,
            w,
            h,
            0,
            0,
            w,
            h,
            pixels.as_ptr().cast(),
            &info,
            DIB_RGB_COLORS,
            SRCCOPY,
        );
        ReleaseDC(hwnd, dc);
        if rows <= 0 {
            return Err("DIB presentation failed".into());
        }
    }
    Ok(())
}

// @state-holder The winit event loop is the only owner of the window, input
// queue, frame clock and surface. Exit drops them together on the UI thread.
struct Surface {
    window: Option<Arc<Window>>,
    input: Option<egui_winit::State>,
    ctx: egui::Context,
    raster: Raster,
    app: Desktop,
    result: Result<()>,
    measuring: bool,
}

impl Surface {
    fn draw(&mut self, events: &ActiveEventLoop) -> Result<()> {
        let begin = Instant::now();
        let window = self.window.as_ref().unwrap();
        let size = window.inner_size();
        if size.width == 0 || size.height == 0 {
            return Ok(());
        }
        let input = self.input.as_mut().unwrap();
        let mut result = Ok(());
        let mut out = self.ctx.run(input.take_egui_input(window), |ctx| {
            result = self.app.update(ctx)
        });
        result?;
        if self.app.finished {
            events.exit();
            return Ok(());
        }
        input.handle_platform_output(window, std::mem::take(&mut out.platform_output));
        let delay = out.viewport_output[&egui::ViewportId::ROOT].repaint_delay;
        self.raster
            .paint(&self.ctx, out, size.width as _, size.height as _)?;
        blit(
            window,
            &self.raster.pixels,
            size.width as _,
            size.height as _,
        )?;
        self.app.presented(&self.raster.pixels)?;
        if self.app.rolling {
            events.set_control_flow(ControlFlow::WaitUntil(
                begin + std::time::Duration::from_micros(4000),
            ));
        } else if delay.is_zero() {
            window.request_redraw()
        } else {
            events.set_control_flow(ControlFlow::wait_duration(delay));
        }
        Ok(())
    }
}

impl ApplicationHandler for Surface {
    fn resumed(&mut self, events: &ActiveEventLoop) {
        if self.window.is_some() {
            return;
        }
        let mut attrs = Window::default_attributes()
            .with_title("R275 Native Lab")
            .with_inner_size(LogicalSize::new(1160., 720.));
        if self.measuring {
            attrs = attrs.with_position(winit::dpi::PhysicalPosition::new(100, 75));
        }
        let win = match events.create_window(attrs) {
            Ok(win) => Arc::new(win),
            Err(e) => {
                self.result = Err(e.into());
                events.exit();
                return;
            }
        };
        println!(
            "window={:?} at={:?} scale={} refresh_mhz={:?}",
            win.inner_size(),
            win.inner_position(),
            win.scale_factor(),
            win.current_monitor()
                .and_then(|m| m.refresh_rate_millihertz())
        );
        self.input = Some(egui_winit::State::new(
            self.ctx.clone(),
            egui::ViewportId::ROOT,
            &*win,
            Some(win.scale_factor() as _),
            win.theme(),
            None,
        ));
        let weak = Arc::downgrade(&win);
        self.ctx.set_request_repaint_callback(move |r| {
            if r.delay.is_zero()
                && let Some(win) = weak.upgrade()
            {
                win.request_redraw()
            }
        });
        win.request_redraw();
        self.window = Some(win);
    }

    fn new_events(&mut self, events: &ActiveEventLoop, cause: winit::event::StartCause) {
        if matches!(cause, winit::event::StartCause::ResumeTimeReached { .. }) {
            events.set_control_flow(ControlFlow::Wait);
            if let Some(win) = &self.window {
                win.request_redraw()
            }
        }
    }

    fn window_event(&mut self, events: &ActiveEventLoop, _: WindowId, event: WindowEvent) {
        let Some(win) = &self.window else { return };
        match event {
            WindowEvent::CloseRequested => events.exit(),
            WindowEvent::RedrawRequested => {
                if let Err(err) = self.draw(events) {
                    self.result = Err(err);
                    events.exit()
                }
            }
            _ => {
                let response = self.input.as_mut().unwrap().on_window_event(win, &event);
                if response.repaint {
                    win.request_redraw()
                }
            }
        }
    }
}

pub fn run(mode: String, start: Instant, args: Vec<String>) -> Result<()> {
    let ctx = egui::Context::default();
    let measuring = mode != "browse";
    let app = Desktop::new(mode, start, args);
    let mut surface = Surface {
        window: None,
        input: None,
        ctx,
        raster: Raster::default(),
        app,
        result: Ok(()),
        measuring,
    };
    let events = EventLoop::new()?;
    events.set_control_flow(ControlFlow::Wait);
    events.run_app(&mut surface)?;
    surface.app.finish()?;
    surface.result
}
