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
    for (print, word) in baseline.iter().zip(["0000000000000000", "ffffffffffffffff", "0000000000000000"]) {
        assert_eq!(print["dhash"], serde_json::json!([word, word, word, word]));
    }
    assert_eq!(baseline[0], baseline[2]);
}

#[test]
fn concurrent_lossless_formats_preserve_each_distinct_fingerprint() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();
    let mut inputs = Vec::new();
    for (id, w, h) in [(1, 32, 32), (2, 129, 73), (3, 73, 129), (4, 73, 129)] {
        let img = RgbImage::from_fn(w, h, |x, y| {
            let v = if id == 1 {
                (x * 19 + y * 11 + 3 * x * y) as u8
            } else {
                let ramp = (x * 170 / w + y * 70 / h) as u8;
                if id == 4 { 255 - ramp } else { ramp }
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
    for i in 0..inputs.len() {
        for j in 0..i {
            assert_ne!(inputs[i].2, inputs[j].2);
            assert_ne!(inputs[i].2["mean"].as_f64().unwrap(), inputs[j].2["mean"].as_f64().unwrap());
        }
    }
    for (i, word) in [(1, "0000000000000000"), (2, "0000000000000000"), (3, "ffffffffffffffff")] {
        assert_eq!(inputs[i].2["dhash"], serde_json::json!([word,word,word,word]));
    }
    for (a, b) in [("2.png","4.webp"), ("4.png","2.webp")] {
        assert_eq!(metrics(root, &["compare",a,b])["match"], false);
    }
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
        let out = invoke(root, &args);
        assert_eq!(out.status.code(), Some(1));
        assert!(out.stdout.is_empty());
        let error = String::from_utf8_lossy(&out.stderr);
        let reasons: &[&str] = match bytes {
            b"GIF89a" => &["unsupported original format"],
            b"\0\0\0\x10ftypavisavis" => &["animatable_excluded"],
            _ => &["download_incomplete", "Decoding", "UnexpectedEof"],
        };
        assert!(reasons.iter().any(|reason| error.contains(reason)), "{error}");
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
        // Flat shared rows preserve the midpoint without reversing any edge.
        let level = if (30..34).contains(&y) { 127 } else if inverse { 255 - v } else { v };
        Rgb([level; 3])
    });
    let mut bytes = Vec::new();
    PngEncoder::new_with_quality(&mut bytes, CompressionType::Uncompressed, FilterType::NoFilter)
        .write_image(&img, img.width(), img.height(), image::ExtendedColorType::Rgb8)
        .unwrap();
    bytes
}
