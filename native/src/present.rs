//! Flip-model presentation for continuous scrolling. The initial frame uses
//! the CPU bitmap while the device is created outside the event loop.
use crate::Result;
use windows::Win32::{
    Foundation::{HMODULE, HWND},
    Graphics::{
        Direct3D::D3D_DRIVER_TYPE_HARDWARE,
        Direct3D11::*,
        Dxgi::{Common::*, *},
    },
};
use windows::core::Interface;

pub struct Device(ID3D11Device, ID3D11DeviceContext);

// @state-holder Owned by Surface on the winit thread.
pub struct Chain {
    device: Device,
    swap: IDXGISwapChain1,
    size: [usize; 2],
}
impl Device {
    pub fn open() -> Result<Self> {
        let (mut device, mut ctx) = (None, None);
        // Both objects transfer to the event thread before first use.
        unsafe {
            D3D11CreateDevice(
                None,
                D3D_DRIVER_TYPE_HARDWARE,
                HMODULE::default(),
                D3D11_CREATE_DEVICE_BGRA_SUPPORT,
                None,
                D3D11_SDK_VERSION,
                Some(&mut device),
                None,
                Some(&mut ctx),
            )?;
        }
        Ok(Self(device.unwrap(), ctx.unwrap()))
    }
    pub fn attach(self, window: isize, size: [usize; 2]) -> Result<Chain> {
        let hwnd = HWND(window as _);
        let desc = DXGI_SWAP_CHAIN_DESC1 {
            Width: size[0] as u32,
            Height: size[1] as u32,
            Format: DXGI_FORMAT_B8G8R8A8_UNORM,
            SampleDesc: DXGI_SAMPLE_DESC {
                Count: 1,
                Quality: 0,
            },
            BufferUsage: DXGI_USAGE_RENDER_TARGET_OUTPUT,
            BufferCount: 3,
            SwapEffect: DXGI_SWAP_EFFECT_FLIP_DISCARD,
            AlphaMode: DXGI_ALPHA_MODE_IGNORE,
            ..Default::default()
        };
        // The owner keeps the HWND alive for the lifetime of this swap chain.
        unsafe {
            let device = self.0.cast::<IDXGIDevice1>()?;
            let factory: IDXGIFactory2 = device.GetAdapter()?.GetParent()?;
            device.SetMaximumFrameLatency(2)?;
            let swap = factory.CreateSwapChainForHwnd(&self.0, hwnd, &desc, None, None)?;
            factory.MakeWindowAssociation(hwnd, DXGI_MWA_NO_ALT_ENTER)?;
            Ok(Chain {
                device: self,
                swap,
                size,
            })
        }
    }
}
impl Chain {
    pub fn displayed(&self) -> Option<[i64; 4]> {
        let mut stats = DXGI_FRAME_STATISTICS::default();
        // DXGI updates these counters for frames actually presented. A
        // disjoint interval cannot be used to infer a presentation timestamp.
        unsafe {
            self.swap.GetFrameStatistics(&mut stats).ok()?;
        }
        Some([
            stats.SyncQPCTime,
            stats.PresentCount.into(),
            stats.PresentRefreshCount.into(),
            stats.SyncRefreshCount.into(),
        ])
    }

    pub fn present(&mut self, size: [usize; 2], pixels: &[u8]) -> Result<()> {
        // No buffer reference survives ResizeBuffers or Present. The CPU
        // surface is a contiguous, top-down, opaque BGRA bitmap.
        unsafe {
            if self.size != size {
                self.swap.ResizeBuffers(
                    0,
                    size[0] as _,
                    size[1] as _,
                    DXGI_FORMAT_UNKNOWN,
                    DXGI_SWAP_CHAIN_FLAG(0),
                )?;
                self.size = size;
            }
            let back: ID3D11Texture2D = self.swap.GetBuffer(0)?;
            self.device.1.UpdateSubresource(
                &back,
                0,
                None,
                pixels.as_ptr().cast(),
                size[0] as u32 * 4,
                0,
            );
            self.swap.Present(1, DXGI_PRESENT(0)).ok()?;
        }
        Ok(())
    }
}
