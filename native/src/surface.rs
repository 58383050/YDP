use crate::dib::Dib;
use crate::{Result, desktop::Desktop, raster::Raster};
use eframe::egui;
use std::{sync::Arc, time::Instant};
use winit::{
    application::ApplicationHandler,
    dpi::LogicalSize,
    event::WindowEvent,
    event_loop::{ActiveEventLoop, ControlFlow, EventLoop},
    raw_window_handle::{HasWindowHandle, RawWindowHandle},
    window::{Window, WindowId},
};

// @state-holder The winit event loop is the only owner of the window, input
// queue, frame clock and surface. Exit drops them together on the UI thread.
struct Surface {
    chain: Option<crate::present::Chain>,
    setup: Option<std::thread::JoinHandle<Result<crate::present::Device>>>,
    tried: bool,
    idle_at: Option<Instant>,
    window: Option<Arc<Window>>,
    input: Option<egui_winit::State>,
    ctx: egui::Context,
    raster: Raster,
    frame: Option<Dib>,
    app: Desktop,
    result: Result<()>,
    measuring: bool,
    stats: Vec<[i64; 4]>,
}

impl Surface {
    fn draw(&mut self, events: &ActiveEventLoop) -> Result<()> {
        if events.exiting() {
            return Ok(());
        }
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
        if self.app.fullscreen() != window.fullscreen().is_some() {
            window.set_fullscreen(
                self.app
                    .fullscreen()
                    .then_some(winit::window::Fullscreen::Borderless(None)),
            );
        }
        input.handle_platform_output(window, std::mem::take(&mut out.platform_output));
        let mut delay = out.viewport_output[&egui::ViewportId::ROOT].repaint_delay;
        let dims = [size.width as usize, size.height as usize];
        if self.frame.as_ref().map(|f| f.size) != Some(dims) {
            self.frame = Some(Dib::new(dims)?);
        }
        let dib = self.frame.as_mut().unwrap();
        self.raster
            .paint(&self.ctx, out, dib.pixels(), dims[0], dims[1])?;
        let RawWindowHandle::Win32(handle) = window.window_handle()?.as_raw() else {
            return Err("Windows required".into());
        };
        let motion = self.app.rolling || self.ctx.input(|i| i.smooth_scroll_delta.length_sq() > 0.);
        if motion && !self.tried {
            self.tried = true;
            self.setup = Some(std::thread::spawn(crate::present::Device::open));
        }
        if self
            .setup
            .as_ref()
            .is_some_and(|worker| worker.is_finished())
        {
            let device = self
                .setup
                .take()
                .unwrap()
                .join()
                .map_err(|_| "display worker failed")?;
            match device.and_then(|gpu| gpu.attach(handle.hwnd.get(), dims)) {
                Ok(chain) => {
                    self.chain = Some(chain);
                    println!("presentation=flip");
                }
                Err(e) => eprintln!("flip unavailable: {e}"),
            }
        }
        if self.setup.is_some() {
            delay = delay.min(std::time::Duration::from_millis(16));
        }
        if motion || self.setup.is_some() {
            self.idle_at = Some(begin + std::time::Duration::from_millis(850));
        } else if let Some(expiry) = self.idle_at {
            if expiry <= begin {
                self.idle_at = None;
                self.raster.idle();
                if self.chain.take().is_some() {
                    self.tried = false;
                }
            } else {
                delay = delay.min(expiry - begin);
            }
        }
        if let Some(chain) = &mut self.chain {
            chain.present(dims, dib.pixels())?;
            if self.measuring
                && self.app.rolling
                && let Some(stats) = chain.displayed()
            {
                self.stats.push(stats)
            }
        } else {
            dib.present(handle.hwnd.get() as _)?;
        }
        self.app.presented(dib.pixels())?;
        if let Some(wake) = self.app.wake {
            delay = delay.min(wake.saturating_duration_since(Instant::now()));
        }
        if self.app.rolling && self.chain.is_some() {
            window.request_redraw()
        } else if self.app.rolling {
            events.set_control_flow(ControlFlow::WaitUntil(
                begin + std::time::Duration::from_micros(3100),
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
            .with_visible(false)
            .with_title("R275 Native Lab")
            .with_inner_size(LogicalSize::new(1160., 720.));
        if self.measuring {
            attrs = attrs
                .with_window_level(winit::window::WindowLevel::AlwaysOnTop)
                .with_position(winit::dpi::PhysicalPosition::new(100, 75));
        }
        let win = match events.create_window(attrs) {
            Ok(win) => Arc::new(win),
            Err(e) => {
                self.result = Err(e.into());
                events.exit();
                return;
            }
        };
        // Apply the preference to this HWND before its first ShowWindow.
        // A shell fade would postpone the first visible covers after the blit.
        if let Ok(handle) = win.window_handle()
            && let RawWindowHandle::Win32(h) = handle.as_raw()
        {
            use windows_sys::Win32::Graphics::Dwm::{
                DWMWA_TRANSITIONS_FORCEDISABLED, DwmSetWindowAttribute,
            };
            let disabled = 1i32;
            // The handle belongs to win and the DWORD lives through this call.
            unsafe {
                DwmSetWindowAttribute(
                    h.hwnd.get() as _,
                    DWMWA_TRANSITIONS_FORCEDISABLED as _,
                    std::ptr::from_ref(&disabled).cast(),
                    4,
                );
            }
        }
        win.set_visible(true);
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
            Some(crate::raster::MAX_SIDE),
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

    fn about_to_wait(&mut self, events: &ActiveEventLoop) {
        // The benchmark phase clock must not depend on egui retaining a
        // delayed repaint through unrelated wakeups or an occluded window.
        if let Some(wake) = self.app.wake {
            if Instant::now() >= wake {
                if let Err(error) = self.draw(events) {
                    self.result = Err(error);
                    events.exit()
                }
            } else if !matches!(events.control_flow(),ControlFlow::WaitUntil(t) if t<=wake) {
                events.set_control_flow(ControlFlow::WaitUntil(wake));
            }
        }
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
            WindowEvent::CloseRequested => {
                if self.measuring && !self.app.finished {
                    self.result = Err("benchmark interrupted before scheduled end".into())
                }
                events.exit()
            }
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
    let app = Desktop::new(ctx.clone(), mode, start, args);
    crate::theme::fonts(&ctx)?;
    let mut surface = Surface {
        window: None,
        chain: None,
        setup: None,
        tried: false,
        idle_at: None,
        input: None,
        ctx,
        raster: Raster::default(),
        frame: None,
        app,
        result: Ok(()),
        measuring,
        stats: vec![],
    };
    let events = EventLoop::new()?;
    events.set_control_flow(ControlFlow::Wait);
    events.run_app(&mut surface)?;
    surface.app.finish()?;
    if !surface.stats.is_empty() {
        let mut frequency = 0;
        unsafe {
            windows::Win32::System::Performance::QueryPerformanceFrequency(&mut frequency)?;
        }
        println!("display_hz={frequency}");
        for [tick, frame, displayed, sync] in surface.stats {
            println!("display {tick} {frame} {displayed} {sync}")
        }
    }
    surface.result
}
