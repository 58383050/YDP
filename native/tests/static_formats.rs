//! Static material goes through HTTP, durable publication and the desktop.
mod loopback;
use serde_json::Value;
use std::{
    io::{BufRead, BufReader, Write},
    path::Path,
    process::Command,
    thread,
};

fn run(dir: &Path, args: &[&str]) -> String {
    let out = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "{args:?} {}",
        String::from_utf8_lossy(&out.stderr)
    );
    String::from_utf8(out.stdout).unwrap()
}
fn bytes(hex: &str) -> Vec<u8> {
    (0..hex.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&hex[i..i + 2], 16).unwrap())
        .collect()
}
// Solid 16×12 RGBA, including an auxiliary alpha item.
fn avif() -> Vec<u8> {
    bytes(concat!(
        "0000001c667479706176696600000000617669666d6966316d696166000001706d6574610000000000000021",
        "68646c72000000000000000070696374000000000000000000000000000000000e7069746d00000000000100",
        "000034696c6f63000000004440000200010000000001940001000000000000001c00020000000001b0000100",
        "000000000000150000003869696e6600000000000200000015696e6665020000000001000061763031000000",
        "0015696e666502000000000200006176303100000000af697072700000008a6970636f0000000c6176314381",
        "200200000000146973706500000000000000100000000c000000107069786900000000030808080000000c61",
        "76314381001c000000000e7069786900000000010800000038617578430000000075726e3a6d7065673a6d70",
        "6567423a636963703a73797374656d733a617578696c696172793a616c706861000000001d69706d61000000",
        "0000000002000103810203000204840205860000001a69726566000000000000000e6175786c000200010001",
        "000000396d64617412000a08380cfed8404341a4320e1800000050a3cfa22acb317bf7b912000a05180cfed8",
        "54320a180000010001fd65e3d0"
    ))
}

// GM-085 reference for the two fixed rasters. Use the fixture-specific sample
// windows and evaluate each frequency separately, without a matrix CLI baseline.
fn check_print(ext: &str, rgb: &image::RgbImage, windows: [u32; 4], print: &Value) {
    use image::{
        GrayImage, Luma,
        imageops::{FilterType::Lanczos3, resize},
    };
    let [width, left, edge_width, edge_left] = windows;
    let grey = GrayImage::from_fn(rgb.width(), rgb.height(), |x, y| {
        let [r, g, b] = rgb.get_pixel(x, y).0.map(|channel| {
            let v = f64::from(channel) / 255.0;
            if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) }
        });
        let light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        let value = if light <= 0.0031308 {
            12.92 * light
        } else {
            1.055 * light.powf(1.0 / 2.4) - 0.055
        };
        Luma([(255.0 * value).round() as u8])
    });
    let sample = resize(&grey, width, 32, Lanczos3);
    let basis = |pos: u32, freq: u32| {
        (f64::from((2 * pos + 1) * freq) * std::f64::consts::PI / 64.0).cos()
    };
    let mut spectrum = Vec::new();
    for v in 1..=7 {
        for u in 0..8 {
            let mut coefficient = 0.0;
            for y in 0..32 {
                let mut row = 0.0;
                for x in 0..32 {
                    row += f64::from(sample[(left + x, y)][0]) * basis(x, u);
                }
                coefficient += row * basis(y, v);
            }
            spectrum.push(coefficient);
        }
    }
    let mut ranked = spectrum.clone();
    ranked.sort_by(f64::total_cmp);
    let hash = spectrum.iter().rev().fold(0u64, |bits, &c| {
        (bits << 1) | u64::from(c > ranked[31])
    });
    assert_eq!(print["phash"], format!("{hash:014x}"), "{ext}");

    let edge = resize(&grey, edge_width, 16, Lanczos3);
    let words: [String; 4] = std::array::from_fn(|i| {
        let mut word = 0u64;
        for bit in 0u32..64 {
            let x = edge_left + bit % 16;
            let y = i as u32 * 4 + bit / 16;
            if edge[(x, y)][0] > edge[(x + 1, y)][0] {
                word |= 1u64 << bit;
            }
        }
        format!("{word:016x}")
    });
    assert_eq!(print["dhash"], serde_json::json!(words), "{ext}");
}

#[test]
fn original_bytes_reach_cover_detail_and_fingerprint() {
    let jxl = bytes(
        "ff0ac3070013880200e000b59f200000152aa38c1bbc9cebf9f24387c5b48deb0c6db56d610963b3bd3048483862701b219a071f04766b62000e200118da2a804a1200",
    );
    for (ext, payload, w, h, windows) in [
        ("avif", avif(), 16, 12, [43, 6, 21, 2]),
        ("jxl", jxl, 32, 16, [64, 16, 32, 8]),
    ] {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        run(
            root,
            &[
                "seed",
                concat!(env!("CARGO_MANIFEST_DIR"), "/../src/server/db/migrations"),
            ],
        );
        let listener = loopback::listen().unwrap();
        let url = format!("http://{}/art.{ext}", listener.local_addr().unwrap());
        let data = payload.clone();
        let server = thread::spawn(move || {
            let (mut client, _) = listener.accept().unwrap();
            for line in BufReader::new(&client).lines() {
                if line.unwrap().is_empty() {
                    break;
                }
            }
            write!(
                client,
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                data.len()
            )
            .unwrap();
            client.write_all(&data).unwrap();
        });
        let result: Value =
            serde_json::from_str(&run(root, &["download", "add", "1", &url])).unwrap();
        assert_eq!(result["status"], "completed", "{ext} {result}");
        server.join().unwrap();
        let path = root
            .join("originals")
            .join(result["fileRelPath"].as_str().unwrap());
        assert_eq!(std::fs::read(&path).unwrap(), payload);
        let obligation = if ext == "avif" { "EA-77" } else { "EA-80" };
        assert_eq!(path.extension().unwrap(), ext, "{obligation}");
        let history: Value = serde_json::from_str(&run(root, &["download","history"])).unwrap();
        assert_eq!(history["history"][0]["present"], true, "{obligation}");
        assert_eq!(history["history"][0]["fileSize"], payload.len(), "{obligation}");
        let im = r275_lab::media::load(&path, 2048).unwrap();
        assert_eq!((im.width(), im.height()), (w, h));
        let output = run(root, &["matrix", "fingerprint", path.to_str().unwrap()]);
        let print: Value = serde_json::from_str(&output).unwrap();
        check_print(ext, &im.to_rgb8(), windows, &print);
        if ext == "avif" {
            assert_eq!(print["dhash"], serde_json::json!((["0000000000000000"; 4])));
            assert_eq!(print["variance"], 0.0);
        }
        let rendered = run(root, &["render", "open"]);
        assert!(
            rendered.contains("detail=1") && rendered.contains("original=true"),
            "{rendered}"
        );
        if ext == "avif" {
            let img = image::open(root.join("view.png")).unwrap().into_rgb8();
            let pixel = img.get_pixel(600, 400);
            assert!(
                pixel[0] > 190 && pixel[1] < 80 && pixel[2] > 95,
                "{pixel:?}"
            );
        }
    }
}

#[test]
fn animated_brand_truncated_codestream_and_oversized_input_are_refused() {
    let dir = tempfile::tempdir().unwrap();
    let p = dir.path().join("sample.bin");
    std::fs::write(&p, avif()).unwrap();
    assert!(r275_lab::media::load(&p, 8).is_err());
    let mut sequence = avif();
    sequence[8..12].copy_from_slice(b"avis");
    for bytes in [sequence, vec![255, 10, 195, 7], avif()[..90].to_vec()] {
        std::fs::write(&p, bytes).unwrap();
        assert!(r275_lab::media::load(&p, 2048).is_err());
    }
}
