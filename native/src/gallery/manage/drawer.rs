use super::*;
use egui::{Align2, Frame, ScrollArea};

// @state-holder Window-local focus, nested return destination and pointer-leave timer.
#[derive(Default)]
pub(super) struct State {
    shown: Option<Panel>,
    pub(super) loaded: bool,
    parent: Option<Panel>,
    entered: bool,
    leave: Option<Instant>,
}

pub(in crate::gallery) fn dismiss(g: &mut Gallery, ctx: &egui::Context) {
    let m = &mut g.management;
    if g.bar.panel == Some(Panel::Artists) && m.sources.take().is_some() {
        return;
    }
    if g.bar.panel == Some(Panel::Accounts) && m.accounts.cancel_remove() {
        return;
    }
    m.results.leave();
    let parent = m.drawer.parent.take();
    g.bar.panel = parent;
    m.drawer.shown = None;
    m.review_panel = None;
    m.error.clear();
    if parent.is_none() {
        g.keys.cancel();
        m.draft = None;
        if let Some(opener) = g.bar.opener.take() {
            ctx.memory_mut(|mem| mem.request_focus(opener));
        }
    }
    ctx.request_repaint();
}

fn load(g: &mut Gallery, ctx: &egui::Context, panel: Panel) {
    let m = &mut g.management;
    if !m.drawer.loaded && m.job.is_none() {
        m.drawer.loaded = true;
        let args = match panel {
            Panel::Artists => {
                let names = g
                    .data
                    .artists
                    .iter()
                    .map(|(id, name, _)| (*id, name.clone()))
                    .collect();
                m.job = Some(thread::spawn(move || sources::load(names)));
                return;
            }
            Panel::Accounts => vec!["accounts".into()],
            Panel::Notices | Panel::Misc => {
                m.review_panel = Some(panel);
                m.review = Value::Null;
                if panel == Panel::Notices {
                    vec!["review".into(), "feed".into()]
                } else if let Some(id) = m.target.batch.take() {
                    vec!["review".into(), "batch".into(), id.to_string()]
                } else {
                    vec!["review".into(), "batches".into()]
                }
            }
            _ => return,
        };
        m.run(&g.runtime, args);
    }
    if panel == Panel::Artists
        && let Some(t) = m.due
    {
        if t <= Instant::now() && m.job.is_none() {
            m.due = None;
            m.run(
                &g.runtime,
                vec![
                    "review".into(),
                    "reminders".into(),
                    m.reminders["artist"].as_str().unwrap().into(),
                ],
            );
        } else if t > Instant::now() {
            ctx.request_repaint_after(t.saturating_duration_since(Instant::now()));
        }
    }
    if panel == Panel::Notices
        && m.review["cards"].is_array()
        && let Some(t) = m.notices_due
    {
        let now = ctx.input(|i| i.time);
        if t <= now && m.job.is_none() {
            m.notices_due = None;
            m.run(&g.runtime, vec!["review".into(), "feed".into()]);
        } else if t > now {
            ctx.request_repaint_after(Duration::from_secs_f64(t - now));
        }
    }
}

fn review(g: &mut Gallery, ui: &mut egui::Ui, panel: Panel) {
    let m = &mut g.management;
    ui.add_enabled_ui(m.job.is_none() && m.review_panel == Some(panel), |ui| {
        let mut action = None;
        if panel == Panel::Misc {
            ui.label("源目录");
            ui.text_edit_singleline(&mut m.folder);
            if ui
                .add_enabled(!m.folder.is_empty(), egui::Button::new("扫描源目录杂图"))
                .clicked()
            {
                action = Some(vec!["scan".into(), m.folder.clone()]);
            }
        }
        if let Some(mut args) = action.or_else(|| {
            notices::show(
                ui,
                &m.review,
                panel == Panel::Misc,
                &mut m.target,
                &g.data.artists,
                &mut m.owner,
            )
        }) {
            args.insert(0, "review".into());
            m.run(&g.runtime, args);
        }
    });
}

fn follow(g: &mut Gallery) {
    use notices::Jump;
    let m = &mut g.management;
    let Some(jump) = m.target.jump.take() else {
        return;
    };
    let panel = match jump {
        Jump::Account(site) => {
            m.accounts.open(Some(&site));
            Panel::Accounts
        }
        Jump::Artist(id) => {
            m.artists.locate(id);
            Panel::Artists
        }
        Jump::Task(id) => {
            m.target.task = Value::Null;
            m.run(&g.runtime, vec!["task".into(), id.to_string()]);
            Panel::Crawl
        }
        Jump::Batch(id) => {
            m.target.batch = Some(id);
            Panel::Misc
        }
        Jump::Download(key) => {
            m.history = false;
            m.next = None;
            m.target.download = Some(key);
            Panel::Downloads
        }
        Jump::Work(id) => {
            if let Some(page) = g.data.pages.iter().position(|ids| ids.contains(&id)) {
                g.window.first = page;
                g.page = page;
                g.offset = 0.;
                g.detail = Some(id);
                g.bar.panel = None;
            } else {
                m.error = "该作品不在当前筛选结果中".into();
            }
            return;
        }
    };
    m.drawer.parent = Some(Panel::Notices);
    g.bar.panel = Some(panel);
}

pub(super) fn show(g: &mut Gallery, ctx: &egui::Context) -> Result<()> {
    let m = &mut g.management;
    if !m.ready() {
        ctx.request_repaint_after(Duration::from_millis(40));
    }
    let Some(panel) = g.bar.panel else {
        if m.drawer.shown.take().is_some() {
            m.drawer = Default::default();
            m.draft = None;
            m.review_panel = None;
            g.keys.cancel();
        }
        return Ok(());
    };
    let source_modal = panel == Panel::Artists && m.sources.is_some();
    let opening = m.drawer.shown != Some(panel);
    if opening {
        if m.drawer.shown == Some(Panel::Settings) && panel == Panel::Accounts {
            m.drawer.parent = Some(Panel::Settings);
        } else if m.drawer.shown != Some(Panel::Notices) {
            m.drawer.parent = None;
        }
        m.drawer.shown = Some(panel);
        m.drawer.loaded = false;
        m.drawer.entered = false;
        m.drawer.leave = None;
        m.review_panel = None;
        if panel == Panel::Crawl {
            m.catalog.tab = usize::from(!m.target.task.is_null() || m.drawer.parent == Some(Panel::Notices));
            m.catalog.details = Default::default();
            m.catalog.hide_tabs=false;
            m.next = None;
        }
        m.results.leave();
        m.library = Default::default();
        if panel != Panel::Crawl {
            m.target.task = Value::Null;
        }
        ctx.memory_mut(|mem| {
            if let Some(id) = mem.focused() {
                mem.surrender_focus(id)
            }
        });
    }
    load(g, ctx, panel);
    let title = match panel {
        Panel::Misc => "杂图反查",
        Panel::Notices => "通知",
        Panel::Artists => "画师",
        Panel::Downloads => "下载任务与进度",
        Panel::Settings => "设置",
        Panel::Accounts => "全平台账号",
        Panel::Crawl => "仪表盘 · 抓取状态",
        Panel::Exit => "安全退出",
    };
    let screen = ctx.screen_rect();
    let modal = matches!(panel, Panel::Exit | Panel::Accounts | Panel::Settings);
    let top = if modal { 0. } else { navigation::BAR };
    let width = match panel {
        Panel::Artists => screen.width() * 0.5,
        Panel::Settings => 400.,
        Panel::Crawl if g.management.catalog.tab==1 => (screen.width()*0.75).clamp(500.,1200.),
        Panel::Accounts => 680.,
        Panel::Exit => 360.,
        _ => 500.,
    }
    .min(screen.width());
    let height = if panel == Panel::Exit {
        160.
    } else {
        (screen.height() - top).max(1.)
    };
    let size = vec2(width, height);
    let anchor = match panel {
        Panel::Artists => Align2::LEFT_TOP,
        Panel::Exit | Panel::Accounts => Align2::CENTER_CENTER,
        _ => Align2::RIGHT_TOP,
    };
    let mut close = false;
    if modal {
        ctx.layer_painter(egui::LayerId::new(egui::Order::Middle, "backdrop".into()))
            .rect_filled(screen, 0, Color32::from_black_alpha(90));
    }
    let window = egui::Area::new(title.into())
        .movable(false)
        .order(egui::Order::Foreground)
        .anchor(anchor, vec2(0., top))
        .default_size(size)
        .show(ctx, |ui| {
            if modal {
                let layer = ui.layer_id();
                ui.memory_mut(|mem| mem.set_modal_layer(layer));
            }
            ui.set_clip_rect(ui.max_rect().intersect(screen));
            Frame::window(ui.style())
                .show(ui, |ui| -> Result<()> {
                    ui.set_width((width - 18.).max(1.));
                    ui.set_height((height - 18.).max(1.));
                    ui.horizontal(|ui| {
                        ui.heading(title);
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            close = ui.button("关闭").clicked();
                        });
                    });
                    if !g.management.error.is_empty() {
                        ui.colored_label(ui.visuals().hyperlink_color, &g.management.error);
                    }
                    if g.management.job.is_some()
                        && !matches!(panel, Panel::Notices | Panel::Artists | Panel::Crawl)
                    {
                        ui.label("处理中…");
                    }
                    let contents: fn(&mut Gallery, &mut egui::Ui) = match panel {
                        Panel::Artists => {
                            sources::show(g,ui);
                            return artists::show(g, ui);
                        }
                        Panel::Misc => |g, ui| review(g, ui, Panel::Misc),
                        Panel::Notices => |g, ui| review(g, ui, Panel::Notices),
                        Panel::Crawl => {catalog::show(g,ui); return Ok(());},
                        Panel::Downloads => board,
                        Panel::Settings => settings::show,
                        Panel::Accounts => accounts::show,
                        Panel::Exit => {
                            ui.label("等待写入结束并退出程序？");
                            ui.horizontal(|ui| {
                                close |= ui.button("继续浏览").clicked();
                                g.bar.exit = ui.button("安全退出").clicked();
                            });
                            return Ok(());
                        }
                    };
                    ScrollArea::vertical()
                        .auto_shrink([false, false])
                        .show(ui, |ui| {
                            if matches!(panel, Panel::Settings | Panel::Accounts)
                                && g.management.job.is_some()
                            {
                                ui.disable();
                            }
                            contents(g, ui)
                        });
                    Ok(())
                })
                .inner
        });
    window.inner?;
    if source_modal || (panel==Panel::Artists && g.management.sources.is_some()) {
        g.management.drawer.leave=None;
        ctx.request_repaint_after(Duration::from_millis(80));
        return Ok(());
    }
    let m = &mut g.management;
    if !m.ready() {
        ctx.request_repaint_after(Duration::from_millis(40));
    }
    if panel == Panel::Artists {
        let state = &mut m.drawer;
        let inside = ctx
            .pointer_hover_pos()
            .is_some_and(|p| window.response.rect.contains(p));
        state.entered |= inside;
        if inside || ctx.wants_keyboard_input() || ctx.memory(|m| m.any_popup_open()) {
            state.leave = None;
        } else if state.entered {
            let deadline = *state
                .leave
                .get_or_insert_with(|| Instant::now() + Duration::from_millis(400));
            close |= deadline <= Instant::now();
            ctx.request_repaint_after(deadline.saturating_duration_since(Instant::now()));
        }
    }
    if panel == Panel::Settings && g.bar.panel.is_none() {
        g.reset();
    }
    if !opening
        && g.management.target.marker.is_none()
        && window.response.clicked_elsewhere()
        && !ctx.memory(|m| m.any_popup_open())
        && (modal || ctx.pointer_hover_pos().is_some_and(|p| p.y >= top))
    {
        close = true;
    }
    if close && g.bar.panel == Some(panel) {
        dismiss(g, ctx);
    } else {
        follow(g);
    }
    if g.bar.panel != Some(panel) {
        ctx.request_repaint();
    }
    Ok(())
}
