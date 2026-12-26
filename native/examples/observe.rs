//! External measurement driver. Run from the isolated fixture directory.
use std::{
    os::windows::io::AsRawHandle,
    process::Command,
    thread::sleep,
    time::{Duration, Instant},
};
use windows_sys::Win32::{Graphics::Gdi::*, System::ProcessStatus::*, UI::WindowsAndMessaging::*};

fn client(pid: u32) -> Option<windows_sys::Win32::Foundation::HWND> {
    let title: Vec<u16> = "R275 Native Lab".encode_utf16().chain([0]).collect();
    let mut owner = 0;
    // Only the observed process owns the returned handle.
    unsafe {
        let hwnd = FindWindowW(std::ptr::null(), title.as_ptr());
        if hwnd.is_null() || IsWindowVisible(hwnd) == 0 {
            return None;
        }
        GetWindowThreadProcessId(hwnd, &mut owner);
        (owner == pid).then_some(hwnd)
    }
}

fn visible(pid: u32, surface: bool) -> bool {
    let Some(hwnd) = client(pid) else {
        return false;
    };
    // Sample three composited sky pixels only while the child owns those points.
    unsafe {
        let mut area = std::mem::zeroed();
        if GetClientRect(hwnd, &mut area) == 0 {
            return false;
        }
        let target = if surface { hwnd } else { std::ptr::null_mut() };
        let dc = GetDC(target);
        if dc.is_null() {
            return false;
        }
        let seen = [0, 1, 2].into_iter().all(|col| {
            let mut point = windows_sys::Win32::Foundation::POINT {
                x: area.right * col / 6 + 32,
                y: area.bottom / 8,
            };
            if !surface && (ClientToScreen(hwnd, &mut point) == 0 || WindowFromPoint(point) != hwnd)
            {
                return false;
            }
            let color = GetPixel(dc, point.x, point.y);
            color != u32::MAX && (color >> 16 & 255) > (color & 255) + 30
        });
        ReleaseDC(target, dc);
        seen
    }
}

fn marker(pid: u32, surface: bool) -> Option<u32> {
    let hwnd = client(pid)?;
    let mut point = windows_sys::Win32::Foundation::POINT { x: 4, y: 4 };
    // Read one sequence pixel from the benchmark. Occlusion is a missing observation.
    unsafe {
        if !surface && (ClientToScreen(hwnd, &mut point) == 0 || WindowFromPoint(point) != hwnd) {
            return None;
        }
        let target = if surface { hwnd } else { std::ptr::null_mut() };
        let dc = GetDC(target);
        if dc.is_null() {
            return None;
        }
        let value = GetPixel(dc, point.x, point.y);
        ReleaseDC(target, dc);
        ((value >> 16 & 255).abs_diff(187) <= 1).then_some(value & 65535)
    }
}

fn main() -> r275_lab::Result<()> {
    let mode = std::env::args().nth(1).ok_or("flash, bench or long")?;
    if !matches!(mode.as_str(), "flash" | "bench" | "long" | "quick") {
        return Err("unknown measurement".into());
    }
    let path = std::env::current_exe()?
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .join("r275-lab.exe");
    let start = Instant::now();
    let mut child = Command::new(path).arg(&mode).spawn()?;
    println!("pid={}", child.id());
    let mut seen = false;
    let mut previous = None;
    let mut sample_start = None;
    let mut next = Duration::from_secs(1);
    let surface = std::env::args().nth(2).as_deref() == Some("surface");
    println!("source={}", if surface { "window_dc" } else { "screen" });
    loop {
        if let Some(status) = child.try_wait()? {
            println!("exit={status} sampled={seen} visible={}", seen && !surface);
            if !status.success() || !seen {
                return Err("missing visible client sample".into());
            }
            return Ok(());
        }
        if !seen && visible(child.id(), surface) {
            println!("client_us={}", start.elapsed().as_micros());
            seen = true;
            if mode != "flash" {
                let delay = match mode.as_str() {
                    "quick" => 4,
                    "long" => 368,
                    _ => 83,
                };
                sample_start = Some(Instant::now() + Duration::from_secs(delay))
            }
        }
        if start.elapsed() >= next {
            let mut data = PROCESS_MEMORY_COUNTERS_EX::default();
            let size = std::mem::size_of_val(&data) as u32;
            data.cb = size;
            // K32 writes exactly the indicated size into this EX structure.
            if unsafe {
                K32GetProcessMemoryInfo(
                    child.as_raw_handle(),
                    (&mut data as *mut PROCESS_MEMORY_COUNTERS_EX).cast(),
                    size,
                )
            } != 0
            {
                println!(
                    "mem {} {} {} {}",
                    start.elapsed().as_millis(),
                    data.WorkingSetSize,
                    data.PrivateUsage,
                    data.PeakWorkingSetSize
                );
            }
            next += Duration::from_secs(1)
        }
        if sample_start.is_some_and(|t| (t..t + Duration::from_secs(5)).contains(&Instant::now())) {
            if let Some(color) = marker(child.id(), surface)
                && previous != Some(color)
            {
                println!("pixel {} {}", start.elapsed().as_micros(), color);
                previous = Some(color)
            }
        } else {
            sleep(Duration::from_millis(if seen { 20 } else { 2 }));
        }
    }
}
