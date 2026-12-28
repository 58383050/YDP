//! work-dedup-strong and step21, actual encoded files through matrix compare.
use super::*;
use image::{codecs::jpeg::JpegEncoder, imageops};

fn illustration() -> RgbImage {
    RgbImage::from_fn(320, 400, |x, y| {
        let dx = x as i32 - 152;
        let dy = y as i32 - 148;
        let eye = (dx.abs() - 28).pow(2) + dy.pow(2) < 110;
        if eye || (dy == 30 && dx.abs() < 20) {
            Rgb([36, 42, 60])
        } else if dx * dx + dy * dy < 82 * 82 {
            Rgb([245, 210, 180])
        } else if y > 225 && dx.abs() < 40 + y as i32 / 10 {
            Rgb([45, 87, 156])
        } else if x < 70 && y < 86 {
            Rgb([64, 133, 167])
        } else {
            Rgb([220, (180 + x / 6) as u8, (240 - y / 8) as u8])
        }
    })
}

fn decision(root: &Path, name: &str, same: bool) {
    for (a, b) in [("source.png", name), (name, "source.png")] {
        let result = metrics(root, &["compare", a, b]);
        let matched = result["match"].as_bool().unwrap();
        let strong = matched && result["duplicate"]["strong"].as_bool().unwrap();
        assert_eq!(strong, same, "{a} vs {b}: {result}");
    }
}

#[test]
fn recompression_and_half_size_webp_keep_a_bidirectional_duplicate() {
    let d = tempfile::tempdir().unwrap();
    let root = d.path();
    let img = illustration();
    img.save(root.join("source.png")).unwrap();
    let mut bytes = vec![];
    JpegEncoder::new_with_quality(&mut bytes, 70)
        .encode_image(&img)
        .unwrap();
    std::fs::write(root.join("encoded.jpg"), bytes).unwrap();
    imageops::resize(&img, 160, 200, imageops::FilterType::Lanczos3)
        .save(root.join("half.webp"))
        .unwrap();
    for name in ["encoded.jpg", "half.webp"] {
        decision(root, name, true);
    }
}

#[test]
fn expression_caption_crop_and_mirror_are_never_strong_duplicates() {
    let d = tempfile::tempdir().unwrap();
    let root = d.path();
    let img = illustration();
    img.save(root.join("source.png")).unwrap();
    let mut wink = img.clone();
    for x in 165..196 {
        for y in 136..161 {
            wink.put_pixel(
                x,
                y,
                if (149..152).contains(&y) {
                    Rgb([36, 42, 60])
                } else {
                    Rgb([245, 210, 180])
                },
            );
        }
    }
    let mut text = img.clone();
    for x in 228..309 {
        for y in 40..78 {
            text.put_pixel(
                x,
                y,
                if x % 12 < 5 && y > 45 && y < 72 {
                    Rgb([5, 5, 5])
                } else {
                    Rgb([255, 255, 255])
                },
            );
        }
    }
    for (name, other) in [
        ("wink.webp", wink),
        ("caption.webp", text),
        (
            "crop.webp",
            imageops::crop_imm(&img, 32, 40, 256, 320).to_image(),
        ),
        ("mirror.webp", imageops::flip_horizontal(&img)),
    ] {
        other.save(root.join(name)).unwrap();
        decision(root, name, false);
    }
    // A small chroma edit must reach stage two in both directions.
    let mut local = RgbImage::from_fn(128, 128, |x, y| {
        Rgb([(24 + x + y / 2) as u8, (y + 60) as u8, 100])
    });
    local.save(root.join("base.png")).unwrap();
    for x in 70..78 {
        for y in 53..61 {
            local.put_pixel(x, y, Rgb([255, 0, 0]));
        }
    }
    local.save(root.join("local.webp")).unwrap();
    for (a,b) in [("base.png","local.webp"), ("local.webp","base.png")] {
        let pair = metrics(root, &["compare", a, b]);
        assert_eq!(pair["match"], true);
        assert_eq!(pair["duplicate"]["strong"], false);
    }
}
