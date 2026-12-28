use super::*;
use std::path::PathBuf;

pub(super) fn lookup(work: &str, page: &str) -> Result<Value> {
    let db = crate::sample::reader()?;
    let path = r275_lab::download::original_path(&db, work.parse()?, page.parse()?)?
        .ok_or("未找到本地原图")?;
    Ok(json!({"reveal":path.to_str().ok_or("路径编码不可用")?}))
}

// This host command is emitted only by the card menu. Replay consumes
// the same path without starting Explorer.
pub(in crate::gallery) fn button(
    m: &mut Management,
    rt: &crate::runtime::Runtime,
    ui: &mut egui::Ui,
    id: CardId,
) {
    if ui
        .add_enabled(m.job.is_none(), egui::Button::new("在资源管理器中定位原图"))
        .clicked()
    {
        m.run(
            rt,
            vec![
                "locate".into(),
                id.work.to_string(),
                id.page.unwrap_or(0).to_string(),
            ],
        );
        ui.close_menu();
    }
}

pub(crate) fn take_location(g: &mut Gallery) -> Option<PathBuf> {
    g.management.location.take()
}
pub(crate) fn open_location(g: &mut Gallery) {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    let Some(path) = take_location(g) else { return };
    let open = "open\0".encode_utf16().collect::<Vec<_>>();
    let Some(root) = std::env::var_os("SystemRoot") else {
        g.status = "找不到资源管理器".into();
        return;
    };
    let exe = PathBuf::from(root)
        .join("explorer.exe")
        .as_os_str()
        .encode_wide()
        .chain([0])
        .collect::<Vec<_>>();
    let args = "/select,\""
        .encode_utf16()
        .chain(path.as_os_str().encode_wide())
        .chain("\"\0".encode_utf16())
        .collect::<Vec<_>>();
    // SAFETY: all strings are NUL terminated through the synchronous call.
    let result = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            open.as_ptr(),
            exe.as_ptr(),
            args.as_ptr(),
            std::ptr::null(),
            1,
        )
    };
    if result as isize <= 32 {
        g.status = "无法打开资源管理器".into();
    }
}
