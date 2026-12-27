//! Shared input contract for covers, original files, fingerprints and review.
use crate::Result;
use image::{
    DynamicImage, ImageDecoder, ImageFormat, ImageReader,
    codecs::{png::PngDecoder, webp::WebPDecoder},
};
use jxl_oxide::{AllocTracker, JxlImage, PixelFormat};
use std::{io::Cursor, path::Path};

#[derive(PartialEq)]
pub(crate) enum Kind {
    Common(ImageFormat),
    Jxl,
}
pub(crate) fn kind(ext: &str) -> Result<Kind> {
    Ok(match ext {
        "jpg" | "jpeg" | "jfif" | "jpe" => Kind::Common(ImageFormat::Jpeg),
        "png" => Kind::Common(ImageFormat::Png),
        "webp" => Kind::Common(ImageFormat::WebP),
        "avif" => Kind::Common(ImageFormat::Avif),
        "jxl" => Kind::Jxl,
        _ => return Err("unsupported original format".into()),
    })
}

fn jpeg_xl(bytes: &[u8], edge: u32, budget: usize) -> Result<DynamicImage> {
    let file = JxlImage::builder()
        .alloc_tracker(AllocTracker::with_limit(budget))
        .read(bytes)?;
    if file.image_header().metadata.animation.is_some() {
        return Err("animatable_excluded".into());
    }
    let (w, h) = (file.width(), file.height());
    let format = file.pixel_format();
    if w > edge || h > edge || !file.is_loading_done() || file.num_loaded_keyframes() != 1 {
        return Err("invalid or oversized JXL".into());
    }
    let len = w as usize * h as usize * format.channels();
    if len > budget {
        return Err("oversized JXL".into());
    }
    let frame = file.render_frame(0)?;
    let mut buf = vec![0u8; len];
    if frame.stream().write_to_buffer(&mut buf) != len {
        return Err("incomplete JXL".into());
    }
    Ok(match format {
        PixelFormat::Gray => {
            DynamicImage::ImageLuma8(image::GrayImage::from_raw(w, h, buf).unwrap())
        }
        PixelFormat::Graya => {
            DynamicImage::ImageLumaA8(image::GrayAlphaImage::from_raw(w, h, buf).unwrap())
        }
        PixelFormat::Rgb => DynamicImage::ImageRgb8(image::RgbImage::from_raw(w, h, buf).unwrap()),
        PixelFormat::Rgba => {
            DynamicImage::ImageRgba8(image::RgbaImage::from_raw(w, h, buf).unwrap())
        }
        _ => return Err("unsupported JXL colour model".into()),
    })
}

pub fn load(path: impl AsRef<Path>, edge: u32) -> Result<DynamicImage> {
    decode(&std::fs::read(path)?, edge, None)
}

fn render(mut decoder: impl ImageDecoder, limits: image::Limits) -> Result<DynamicImage> {
    decoder.set_limits(limits.clone())?;
    if decoder.total_bytes() > limits.max_alloc.unwrap() {
        return Err("oversized raster".into());
    }
    let orientation = decoder.orientation()?;
    let mut image = DynamicImage::from_decoder(decoder)?;
    image.apply_orientation(orientation);
    Ok(image)
}

pub(crate) fn decode(bytes: &[u8], edge: u32, expected: Option<Kind>) -> Result<DynamicImage> {
    let budget = if edge <= 2048 { 32 << 20 } else { 128 << 20 };
    let actual = if bytes.starts_with(b"\xff\x0a") || bytes.starts_with(b"\0\0\0\x0cJXL \r\n\x87\n")
    {
        Kind::Jxl
    } else if bytes.get(4..8) == Some(b"ftyp") {
        let size = u32::from_be_bytes(bytes[..4].try_into()?) as usize;
        let brands = bytes.get(8..size).ok_or("invalid box length")?;
        if brands.chunks_exact(4).any(|b| b == b"avis") {
            return Err("animatable_excluded".into());
        }
        if !brands.chunks_exact(4).any(|b| b == b"avif") {
            return Err("not AVIF".into());
        }
        Kind::Common(ImageFormat::Avif)
    } else {
        Kind::Common(image::guess_format(bytes).map_err(|_| "download_format_mismatch")?)
    };
    if expected.is_some_and(|v| v != actual) {
        return Err("download_format_mismatch".into());
    }
    let mut limits = image::Limits::default();
    limits.max_image_width = Some(edge);
    limits.max_image_height = Some(edge);
    limits.max_alloc = Some(budget as u64);
    let Kind::Common(format) = actual else {
        return jpeg_xl(bytes, edge, budget);
    };
    let data = Cursor::new(bytes);
    match format {
        ImageFormat::Avif => return render(av1oxide_image::AvifDecoder::new(data)?, limits),
        ImageFormat::Png => {
            if PngDecoder::new(data)?.is_apng()? {
                return Err("animatable_excluded".into());
            }
            if !bytes.ends_with(b"\0\0\0\0IEND\xaeB\x60\x82") {
                return Err("download_incomplete".into());
            }
        }
        ImageFormat::WebP => {
            if u32::from_le_bytes(bytes[4..8].try_into()?) as usize + 8 != bytes.len() {
                return Err("download_incomplete".into());
            }
            if WebPDecoder::new(data)?.has_animation() {
                return Err("animatable_excluded".into());
            }
        }
        ImageFormat::Jpeg => {
            if !bytes.ends_with(b"\xff\xd9") {
                return Err("download_incomplete".into());
            }
        }
        _ => return Err("unsupported original format".into()),
    }
    let mut reader = ImageReader::with_format(Cursor::new(bytes), format);
    reader.limits(limits.clone());
    render(reader.into_decoder()?, limits)
}

// The schema 065 startup probe is a real 32×16 codestream, independent of image files.
pub fn check_jxl() -> Result<()> {
    let fixture = [
        0xFF, 0x0A, 0xC3, 0x07, 0x00, 0x13, 0x88, 0x02, 0x00, 0xE0, 0x00, 0xB5, 0x9F, 0x20, 0x00,
        0x00, 0x15, 0x2A, 0xA3, 0x8C, 0x1B, 0xBC, 0x9C, 0xEB, 0xF9, 0xF2, 0x43, 0x87, 0xC5, 0xB4,
        0x8D, 0xEB, 0x0C, 0x6D, 0xB5, 0x6D, 0x61, 0x09, 0x63, 0xB3, 0xBD, 0x30, 0x48, 0x48, 0x38,
        0x62, 0x70, 0x1B, 0x21, 0x9A, 0x07, 0x1F, 0x04, 0x76, 0x6B, 0x62, 0x00, 0x0E, 0x20, 0x01,
        0x18, 0xDA, 0x2A, 0x80, 0x4A, 0x12, 0x00,
    ];
    let image = decode(&fixture, 2048, Some(Kind::Jxl))?;
    if image.width() != 32 || image.height() != 16 {
        return Err("JXL startup probe failed".into());
    }
    Ok(())
}

pub fn cover_path(id: i64, page: Option<&str>) -> Result<String> {
    match page {
        None => Ok(format!("covers/{id}.webp")),
        Some(k)
            if !k.is_empty()
                && k.bytes()
                    .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-')) =>
        {
            Ok(format!("covers/{id}_{k}.webp"))
        }
        Some(_) => Err("invalid cover key".into()),
    }
}
