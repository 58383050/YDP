//! Copy one visible screen pixel. DXGI LastPresentTime is in QPC ticks.
use r275_lab::Result;
use std::time::{Duration, Instant};
use windows::{
    Win32::{
        Foundation::HMODULE,
        Graphics::{
            Direct3D::D3D_DRIVER_TYPE_HARDWARE,
            Direct3D11::*,
            Dxgi::{Common::*, *},
        },
        System::Performance::QueryPerformanceFrequency,
    },
    core::Interface,
};
use windows_sys::Win32::{
    Foundation::POINT, Graphics::Gdi::ClientToScreen, UI::WindowsAndMessaging::WindowFromPoint,
};

pub fn sample(pid: u32, start: Instant) -> Result<()> {
    let hwnd = super::client(pid).ok_or("no visible client")?;
    let mut pt = POINT { x: 4, y: 4 };
    // Read only during AcquireNextFrame, release the mapping before the frame.
    unsafe {
        if ClientToScreen(hwnd, &mut pt) == 0 || WindowFromPoint(pt) != hwnd {
            return Err("marker occluded".into());
        }
        let (mut device, mut context) = (None, None);
        D3D11CreateDevice(
            None,
            D3D_DRIVER_TYPE_HARDWARE,
            HMODULE::default(),
            D3D11_CREATE_DEVICE_BGRA_SUPPORT,
            None,
            D3D11_SDK_VERSION,
            Some(&mut device),
            None,
            Some(&mut context),
        )?;
        let device = device.unwrap();
        let context = context.unwrap();
        let adapter = device.cast::<IDXGIDevice>()?.GetAdapter()?;
        let mut index = 0;
        let (output, x, y) = loop {
            let output = adapter.EnumOutputs(index)?;
            let r = output.GetDesc()?.DesktopCoordinates;
            if pt.x >= r.left && pt.y >= r.top && pt.x < r.right && pt.y < r.bottom {
                break (
                    output.cast::<IDXGIOutput1>()?,
                    (pt.x - r.left) as u32,
                    (pt.y - r.top) as u32,
                );
            }
            index += 1;
        };
        let copy = output.DuplicateOutput(&device)?;
        let area = D3D11_BOX {
            left: x,
            right: x + 1,
            top: y,
            bottom: y + 1,
            front: 0,
            back: 1,
        };
        let mut read = None;
        device.CreateTexture2D(
            &D3D11_TEXTURE2D_DESC {
                Width: 1,
                Height: 1,
                MipLevels: 1,
                ArraySize: 1,
                Format: DXGI_FORMAT_B8G8R8A8_UNORM,
                SampleDesc: DXGI_SAMPLE_DESC {
                    Count: 1,
                    Quality: 0,
                },
                Usage: D3D11_USAGE_STAGING,
                CPUAccessFlags: D3D11_CPU_ACCESS_READ.0 as _,
                ..Default::default()
            },
            None,
            Some(&mut read),
        )?;
        let read = read.unwrap();
        let mut freq = 0;
        QueryPerformanceFrequency(&mut freq)?;
        let mut previous = None;
        let mut trace = vec![];
        let since = Instant::now();
        while since.elapsed() < Duration::from_secs(5) {
            let mut info = DXGI_OUTDUPL_FRAME_INFO::default();
            let mut resource = None;
            if let Err(e) = copy.AcquireNextFrame(50, &mut info, &mut resource) {
                if e.code() == DXGI_ERROR_WAIT_TIMEOUT {
                    continue;
                }
                return Err(e.into());
            }
            if info.LastPresentTime != 0 && WindowFromPoint(pt) == hwnd {
                let texture = resource.unwrap().cast::<ID3D11Texture2D>()?;
                context.CopySubresourceRegion(&read, 0, 0, 0, 0, &texture, 0, Some(&area));
                let mut mapped = D3D11_MAPPED_SUBRESOURCE::default();
                context.Map(&read, 0, D3D11_MAP_READ, 0, Some(&mut mapped))?;
                let [b, g, r, _] = mapped.pData.cast::<[u8; 4]>().read();
                context.Unmap(&read, 0);
                let color = u16::from_le_bytes([r, g]);
                if b.abs_diff(187) <= 1 && previous != Some(color) {
                    trace.push((
                        info.LastPresentTime,
                        color,
                        start.elapsed().as_micros(),
                        info.AccumulatedFrames,
                    ));
                    previous = Some(color);
                }
            }
            copy.ReleaseFrame()?;
        }
        println!("qpc_hz={freq}");
        if trace.len() < 2 || (trace.last().unwrap().0 - trace[0].0) * 10 < 49 * freq {
            return Err("no visible desktop sequence".into());
        }
        for &(time, color, observed, frames) in &trace {
            let us = (time - trace[0].0) * 1_000_000 / freq;
            println!("pixel {us} {color} {observed} {frames}");
        }
    }
    Ok(())
}
