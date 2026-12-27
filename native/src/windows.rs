use crate::simulation;
use eframe::egui::{self, ViewportCommand, ViewportId};
use r275_lab::{Sessions, Target, Ticket};
use std::time::{Duration, Instant};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    FindWindowW, GetWindowThreadProcessId, IsWindow, IsWindowVisible,
};

fn owned(title: &str) -> Option<isize> {
    let wide: Vec<_> = title.encode_utf16().chain([0]).collect();
    let mut pid = 0;
    // Only observe the lab's own uniquely named HWND. Never send messages by title.
    unsafe {
        let h = FindWindowW(std::ptr::null(), wide.as_ptr());
        if h.is_null() || IsWindowVisible(h) == 0 {
            return None;
        }
        GetWindowThreadProcessId(h, &mut pid);
        (pid == std::process::id()).then_some(h as isize)
    }
}

enum Phase {
    Idle,
    Waiting(Ticket, Instant),
    Closing(isize, Instant),
    Failed(String),
}

// @state-holder Only update() advances this simulator. It owns all child viewports
// and cancels outstanding tickets on user close, timeout or root destruction.
pub struct Rehearsal {
    targets: Vec<Target>,
    pending: Sessions,
    phase: Phase,
    index: usize,
    automatic: bool,
    completed: Vec<Target>,
}

impl Rehearsal {
    pub fn new(automatic: bool) -> Self {
        Self {
            targets: simulation::targets(),
            pending: Sessions::default(),
            phase: Phase::Idle,
            index: 0,
            automatic,
            completed: vec![],
        }
    }
}

impl eframe::App for Rehearsal {
    fn update(&mut self, ctx: &egui::Context, _: &mut eframe::Frame) {
        if self.index == self.targets.len() {
            ctx.send_viewport_cmd(ViewportCommand::Close);
            return;
        }
        let mut start = self.automatic && matches!(self.phase, Phase::Idle);
        egui::CentralPanel::default().show(ctx, |ui| {
            ui.heading("R275 / Account contract lab");
            ui.label("Offline simulation only. All live sign-ins are blocked.");
            for (i, target) in self.targets.iter().enumerate() {
                ui.horizontal(|ui| {
                    ui.label(target.site);
                    let available = matches!(self.phase, Phase::Idle | Phase::Failed(_));
                    let done = self.completed.contains(target);
                    if ui
                        .add_enabled(
                            available,
                            egui::Button::new(if done {
                                "Simulate again"
                            } else {
                                "Simulate sign-in"
                            }),
                        )
                        .clicked()
                    {
                        self.index = i;
                        start = true
                    }
                    if done {
                        ui.label("Sample 101 / verified in simulation");
                    }
                });
            }
            if let Phase::Failed(reason) = &self.phase {
                ui.label(reason);
            }
        });
        let target = self.targets[self.index];
        let title = format!("R275 simulation {} {}", std::process::id(), target.site);
        let id = ViewportId::from_hash_of(&title);
        if start {
            self.phase = match self.pending.begin(target, Instant::now()) {
                Ok(ticket) => Phase::Waiting(ticket, Instant::now()),
                Err(e) => Phase::Failed(e.to_string()),
            }
        }
        match self.phase {
            Phase::Waiting(ticket, since) => {
                let child = egui::ViewportBuilder::default()
                    .with_title(&title)
                    .with_inner_size([390., 130.]);
                let cancelled = ctx.show_viewport_immediate(id, child, |child, _| {
                    egui::CentralPanel::default().show(child, |ui| {
                        ui.heading(format!("{} / Offline simulation", target.site));
                        ui.label("Waiting for the local test provider");
                        ui.spinner();
                    });
                    child.input(|i| i.viewport().close_requested())
                });
                if cancelled || since.elapsed() > Duration::from_secs(5) {
                    self.pending.cancel(ticket);
                    self.phase = Phase::Failed("Cancelled or timed out".into());
                } else if since.elapsed() > Duration::from_millis(350)
                    && let Some(h) = owned(&title)
                {
                    self.phase = match simulation::deliver(&mut self.pending, ticket) {
                        Ok(_) => {
                            let committed = Instant::now();
                            self.completed.push(target);
                            println!(
                                "{} simulated hwnd={h} verified committed_ms={}",
                                target.site,
                                since.elapsed().as_millis()
                            );
                            Phase::Closing(h, committed)
                        }
                        Err(error) => Phase::Failed(error.to_string()),
                    };
                }
                ctx.request_repaint();
            }
            Phase::Closing(h, committed) => {
                // Omitting the child from the next viewport list releases its native surface.
                if unsafe { IsWindow(h as _) } == 0 {
                    println!(
                        "{} destroyed_us={}",
                        target.site,
                        committed.elapsed().as_micros()
                    );
                    self.phase = Phase::Idle;
                    if self.automatic {
                        self.index += 1
                    } else {
                        ctx.send_viewport_cmd(ViewportCommand::Focus)
                    }
                } else if committed.elapsed() > Duration::from_secs(2) {
                    self.phase = Phase::Failed("Committed, but window still open".into())
                }
                ctx.request_repaint();
            }
            Phase::Failed(ref e) if self.automatic => panic!("{}: {e}", target.site),
            _ => {}
        }
    }
}
