use crate::Result;
use eframe::egui::{self, Color32 as C, CornerRadius, Stroke, vec2};
use rusqlite::{Connection, OptionalExtension};

pub const VISITED: C = C::from_rgb(255, 170, 174);
pub const COLUMNS: [usize; 16] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];

#[derive(Clone, Copy, PartialEq)]
pub struct Display {
    pub dark: bool,
    pub horizontal: bool,
    pub columns: usize,
    pub base: u32,
    pub strict: bool,
    pub resolution: bool,
    pub keep: usize,
}

impl Display {
    pub fn read(db: &Connection) -> Result<Self> {
        let get = |k: &str| -> rusqlite::Result<Option<String>> {
            db.query_row("SELECT value FROM ui_pref WHERE key=?", [k], |r| r.get(0))
                .optional()
        };
        Ok(Self {
            dark: get("waterfall_theme")?.as_deref() != Some("light"),
            horizontal: get("waterfall_masonry_layout")?.as_deref() == Some("justified"),
            columns: get("waterfall_columns")?
                .and_then(|v| v.parse().ok())
                .filter(|v| COLUMNS.contains(v))
                .unwrap_or(0),
            base: get("waterfall_justified_base_width")?
                .and_then(|v| v.parse().ok())
                .unwrap_or(340),
            keep: r275_lab::storage::daily_keep(db)?,
            resolution: get("waterfall_show_reso")?.as_deref() == Some("true"),
            strict: get("waterfall_strict")?.as_deref() == Some("strict"),
        })
    }

    pub fn save(self, db: &Connection) -> Result<()> {
        let mut set = db.prepare_cached(
            "INSERT INTO ui_pref(key,value) VALUES(?,?)
            ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        )?;
        for (key, value) in [
            ("managed_backup_keep_daily", &self.keep.to_string() as &str),
            ("waterfall_theme", if self.dark { "dark" } else { "light" }),
            (
                "waterfall_masonry_layout",
                if self.horizontal {
                    "justified"
                } else {
                    "masonry"
                },
            ),
            (
                "waterfall_show_reso",
                if self.resolution { "true" } else { "false" },
            ),
            ("waterfall_columns", &self.columns.to_string()),
            ("waterfall_justified_base_width", &self.base.to_string()),
            (
                "waterfall_strict",
                if self.strict { "strict" } else { "lenient" },
            ),
        ] {
            set.execute([key, value])?;
        }
        Ok(())
    }

    pub fn apply(self, ctx: &egui::Context) {
        let mut v = if self.dark {
            egui::Visuals::dark()
        } else {
            egui::Visuals::light()
        };
        let pick = |a, b| if self.dark { a } else { b };
        v.panel_fill = pick(C::from_gray(33), C::WHITE);
        v.window_fill = pick(C::from_rgb(36, 36, 41), C::from_rgb(246, 248, 252));
        v.extreme_bg_color = pick(C::from_rgb(19, 19, 22), C::from_rgb(234, 241, 251));
        v.window_stroke = Stroke::new(
            1.0f32,
            pick(C::from_rgb(66, 65, 73), C::from_rgb(202, 214, 229)),
        );
        v.window_corner_radius = CornerRadius::same(10);
        let accent = pick(VISITED, C::from_rgb(160, 37, 85));
        v.selection.stroke = Stroke::new(1.5f32, accent);
        v.selection.bg_fill = pick(C::from_rgb(91, 46, 66), C::from_rgb(255, 221, 225));
        v.hyperlink_color = accent;
        let normal = pick(C::from_rgb(49, 49, 56), C::from_rgb(223, 234, 247));
        let hover = pick(C::from_rgb(78, 54, 69), C::from_rgb(255, 221, 225));
        for (state, fill) in [
            (&mut v.widgets.inactive, normal),
            (&mut v.widgets.hovered, hover),
            (&mut v.widgets.active, v.selection.bg_fill),
            (&mut v.widgets.open, hover),
        ] {
            state.corner_radius = CornerRadius::same(6);
            state.bg_fill = fill;
            state.weak_bg_fill = fill;
            state.fg_stroke = Stroke::new(
                1.5f32,
                pick(C::from_rgb(241, 239, 245), C::from_rgb(0, 29, 53)),
            );
            state.bg_stroke = Stroke::NONE;
            state.expansion = 0.;
        }
        v.widgets.noninteractive.bg_stroke = v.window_stroke;
        v.widgets.noninteractive.fg_stroke.color =
            pick(C::from_rgb(220, 218, 227), C::from_rgb(34, 55, 81));
        ctx.set_visuals(v);
        ctx.style_mut(|s| {
            s.spacing.button_padding = vec2(10., 5.);
            s.spacing.interact_size.y = 30.;
            s.spacing.item_spacing = vec2(8., 8.);
            s.spacing.window_margin = egui::Margin::same(14);
        });
    }
}

pub fn fonts(ctx: &egui::Context) -> Result<()> {
    let mut fonts = egui::FontDefinitions::default();
    let path =
        std::path::PathBuf::from(std::env::var_os("WINDIR").ok_or("Windows fonts unavailable")?)
            .join("Fonts/simhei.ttf");
    fonts.font_data.insert(
        "SimHei".into(),
        egui::FontData::from_owned(std::fs::read(path)?).into(),
    );
    for family in fonts.families.values_mut() {
        family.push("SimHei".into())
    }
    ctx.set_fonts(fonts);
    Ok(())
}
