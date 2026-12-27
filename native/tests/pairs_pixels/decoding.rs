//! tests/integration/image/step21.test.mjs and tests/unit/perf/r3-native.test.mjs.
use super::*;
use std::{fs, thread};

#[test]
fn same_length_and_midpoint_do_not_identify_a_replaced_image() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();
    let path = root.join("same.png");
    let mut baseline = Vec::new();
    let original = gradient_png(false);
    let replacement = gradient_png(true);

    assert_eq!(original.len(), replacement.len());
    let midpoint = original.len() / 2;
    assert_eq!(original[midpoint], replacement[midpoint]);

    for bytes in [&original, &replacement, &original] {
        fs::write(&path, bytes).unwrap();
        baseline.push(metrics(root, &["fingerprint", "same.png"]));
    }
    assert_ne!(baseline[0]["dhash"], baseline[1]["dhash"]);
    assert_eq!(baseline[0], baseline[2]);
}

#[test]
fn concurrent_lossless_formats_preserve_each_distinct_fingerprint() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();
    let mut inputs = Vec::new();
    for (id, w, h) in [(1, 32, 32), (2, 129, 73), (3, 73, 129)] {
        let img = RgbImage::from_fn(w, h, |x, y| {
            let v = if id == 1 {
                (x * 19 + y * 11 + 3 * x * y) as u8
            } else {
                (x * 170 / w + y * 70 / h) as u8
            };
            Rgb([v, v / id, v])
        });
        let png = format!("{id}.png");
        let webp = format!("{id}.webp");
        img.save(root.join(&png)).unwrap();
        img.save(root.join(&webp)).unwrap();
        let expected = metrics(root, &["fingerprint", &png]);
        if id == 1 {
            assert_eq!(expected["phash"], "caebe1c2a90052");
        }
        inputs.push((png, webp, expected));
    }
    assert_ne!(inputs[1].2, inputs[2].2);
    thread::scope(|scope| {
        for (png, webp, expected) in &inputs {
            scope.spawn(move || {
                assert_eq!(&metrics(root, &["fingerprint", webp]), expected);
                let result = metrics(root, &["compare", png, webp]);
                assert_eq!(result["phashDistance"], 0);
                assert_eq!(result["match"], true);
            });
        }
    });
}

#[test]
fn rejected_content_never_poisons_a_replacement_at_the_same_path() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();
    let file = root.join("candidate.png");
    RgbImage::from_fn(64, 64, |x, y| Rgb([(x * 3 + y) as u8; 3]))
        .save(&file).unwrap();
    let valid = fs::read(&file).unwrap();
    let args = ["fingerprint", "candidate.png"];
    let expected = metrics(root, &args);
    for bytes in [&valid[..8], &valid[..valid.len()/2], b"GIF89a", b"\0\0\0\x10ftypavisavis"] {
        fs::write(&file, bytes).unwrap();
        assert!(!invoke(root, &args).status.success());
        fs::write(&file, &valid).unwrap();
        assert_eq!(metrics(root, &args), expected);
    }
}

fn gradient_png(inverse: bool) -> Vec<u8> {
    use image::ImageEncoder;
    use image::codecs::png::{CompressionType, FilterType, PngEncoder};

    // Store scanlines verbatim so the shared center rows cover the file midpoint.
    let img = RgbImage::from_fn(64, 64, |x, y| {
        let v = (x * 3 + y) as u8;
        let invert = inverse && !(30..34).contains(&y);
        Rgb([if invert { 255 - v } else { v }; 3])
    });
    let mut bytes = Vec::new();
    PngEncoder::new_with_quality(&mut bytes, CompressionType::Uncompressed, FilterType::NoFilter)
        .write_image(&img, img.width(), img.height(), image::ExtendedColorType::Rgb8)
        .unwrap();
    bytes
}
