use super::*;
use rusqlite::OptionalExtension;
use std::collections::BTreeMap;

const DEFAULTS: [(&str, &str, &str); 10] = [
    ("list.selectAll", "Ctrl+A", "列表全选"),
    ("pageInput.prev", "ArrowUp", "上一页"),
    ("pageInput.next", "ArrowDown", "下一页"),
    ("pageInput.caretLeft", "ArrowLeft", "光标左移"),
    ("pageInput.caretRight", "ArrowRight", "光标右移"),
    ("pageInput.selectText", "Ctrl+A", "选择页码"),
    ("pageInput.submit", "Enter", "跳转页码"),
    ("preview.prev", "ArrowLeft", "上一张"),
    ("preview.next", "ArrowRight", "下一张"),
    ("preview.close", "Escape", "关闭预览"),
];

type Table = BTreeMap<String, String>;
fn defaults() -> Table {
    DEFAULTS
        .iter()
        .map(|&(name, key, _)| (name.to_owned(), key.to_owned()))
        .collect()
}

fn normalize(raw: &str) -> Option<String> {
    let mut parts: Vec<_> = raw.split('+').collect();
    let base = parts.pop()?;
    if !(base.len() == 1
        && base
            .bytes()
            .all(|n| n.is_ascii_uppercase() || n.is_ascii_digit())
        || matches!(
            base,
            "ArrowUp"
                | "ArrowDown"
                | "ArrowLeft"
                | "ArrowRight"
                | "Enter"
                | "Escape"
                | "Space"
                | "Home"
                | "End"
                | "PageUp"
                | "PageDown"
        )
        || (1..=12).any(|n| format!("F{n}") == base))
    {
        return None;
    }
    let mut result = String::new();
    for modifier in ["Ctrl", "Alt", "Shift"] {
        if let Some(index) = parts.iter().position(|v| *v == modifier) {
            parts.remove(index);
            result.push_str(modifier);
            result.push('+');
        }
    }
    parts.is_empty().then(|| result + base)
}

fn checked(input: &Table) -> Option<Table> {
    let mut seen = HashSet::new();
    let mut result = Table::new();
    for (action, _, _) in DEFAULTS {
        let key = normalize(input.get(action)?)?;
        if !seen.insert((action.split('.').next()?, key.clone())) {
            return None;
        }
        result.insert(action.into(), key);
    }
    Some(result)
}

pub(super) fn portable(raw: &str) -> bool {
    serde_json::from_str::<Table>(raw).is_ok_and(|table| {
        table.len()==DEFAULTS.len() && checked(&table).is_some()
    })
}

fn token(key: Key, m: egui::Modifiers) -> String {
    let base = match key {
        Key::Num0
        | Key::Num1
        | Key::Num2
        | Key::Num3
        | Key::Num4
        | Key::Num5
        | Key::Num6
        | Key::Num7
        | Key::Num8
        | Key::Num9 => key.name().to_owned(),
        _ => format!("{key:?}"),
    };
    format!(
        "{}{}{}{base}",
        if m.ctrl { "Ctrl+" } else { "" },
        if m.alt { "Alt+" } else { "" },
        if m.shift { "Shift+" } else { "" }
    )
}

// @state-holder One saved table and a cancellable editor per window.
pub(super) struct Bindings {
    active: Table,
    draft: Option<Table>,
    recording: Option<&'static str>,
}

impl Bindings {
    pub(super) fn load() -> Result<Self> {
        let raw: Option<String> = crate::sample::reader()?
            .query_row(
                "SELECT value FROM ui_pref WHERE key='waterfall_hotkeys'",
                [],
                |r| r.get(0),
            )
            .optional()?;
        let active = raw
            .and_then(|s| serde_json::from_str(&s).ok())
            .as_ref()
            .and_then(checked)
            .unwrap_or_else(defaults);
        Ok(Self {
            active,
            draft: None,
            recording: None,
        })
    }
    pub(super) fn resolve(
        &self,
        scope: &str,
        key: Key,
        m: egui::Modifiers,
    ) -> Option<&'static str> {
        let input = token(key, m);
        DEFAULTS
            .iter()
            .find(|(name, _, _)| name.starts_with(scope) && self.active[*name] == input)
            .map(|t| t.0)
    }
    pub(super) fn pressed(&self, ctx: &egui::Context, scope: &str) -> Option<&'static str> {
        ctx.input(|i| {
            i.events.iter().find_map(|e| match e {
                egui::Event::Key {
                    pressed: true,
                    key,
                    modifiers,
                    repeat: false,
                    ..
                } => self.resolve(scope, *key, *modifiers),
                _ => None,
            })
        })
    }
    pub(super) fn cancel(&mut self) {
        self.draft = None;
        self.recording = None;
    }
    pub(super) fn capture(&mut self, ctx: &egui::Context) -> bool {
        let Some(action) = self.recording else {
            return false;
        };
        ctx.input_mut(|input| {
            let ime = input
                .events
                .iter()
                .any(|e| matches!(e, egui::Event::Ime(_)));
            input.events.retain(|event| match event {
                egui::Event::Key {
                    key,
                    modifiers,
                    pressed: true,
                    repeat,
                    ..
                } => {
                    if *key == Key::Tab {
                        return true;
                    }
                    if !*repeat
                        && !ime
                        && !modifiers.mac_cmd
                        && self.recording.is_some()
                        && let Some(value) = normalize(&token(*key, *modifiers))
                    {
                        self.draft.as_mut().unwrap().insert(action.into(), value);
                        self.recording = None;
                    }
                    false
                }
                egui::Event::Text(_) => false,
                _ => true,
            });
        });
        true
    }
}

pub(super) fn editor(g: &mut Gallery, ui: &mut egui::Ui) {
    let keys = &mut g.keys;
    let draft = keys.draft.get_or_insert_with(|| keys.active.clone());
    for (name, _, title) in DEFAULTS {
        ui.horizontal(|ui| {
            ui.label(title);
            let recording = keys.recording == Some(name);
            if ui
                .button(if recording {
                    "按下新组合键"
                } else {
                    draft[name].as_str()
                })
                .clicked()
            {
                keys.recording = (!recording).then_some(name);
            }
        });
    }
    ui.horizontal_wrapped(|ui| {
        if ui.button("恢复默认").clicked() {
            *draft = defaults();
            keys.recording = None;
        }
        if let Some(table) = checked(draft) {
            if ui
                .add_enabled(table != keys.active, egui::Button::new("保存快捷键"))
                .clicked()
            {
                match g
                    .actions
                    .queue(Request::Hotkeys(serde_json::to_string(&table).unwrap()))
                {
                    Ok(()) => {
                        keys.active = table;
                        keys.recording = None;
                    }
                    Err(e) => g.status = e.to_string(),
                }
            }
        } else {
            ui.label("同一区域内的按键不能重复");
        }
    });
}
