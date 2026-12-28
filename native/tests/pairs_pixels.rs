use image::{Rgb, RgbImage};
use serde_json::Value;
use std::{path::Path, process::Command};
#[path = "pairs_pixels/reencoding.rs"]
mod reencoding;
#[path = "pairs_pixels/decoding.rs"]
mod decoding;

fn invoke(dir: &Path, args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir)
        .arg("matrix")
        .args(args)
        .output()
        .unwrap()
}

fn metrics(dir: &Path, args: &[&str]) -> Value {
    let out = invoke(dir, args);
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    serde_json::from_slice(&out.stdout).unwrap()
}

#[test]
fn neutral_png_matches_independent_dct_and_rejects_bad_payload() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path();
    RgbImage::from_fn(32, 32, |x, y| Rgb([(x * 19 + y * 11 + 3 * x * y) as u8; 3]))
        .save(dir.join("grey.png"))
        .unwrap();
    let f = metrics(dir, &["fingerprint", "grey.png"]);
    assert_eq!(f["phash"], "caebe1c2a90052");
    // Independent separable Lanczos-3 on the grey formula, 17x17, omit row 0.
    // Four rows per word, top to bottom. Left > right sets the low bit first.
    assert_eq!(
        f["dhash"],
        serde_json::json!([
            "6db6b264558ca738", "2d5522a5a56b9ada",
            "8055744af6aa6cb5", "6a49a9656cb2c36a"
        ])
    );
    std::fs::write(dir.join("wrong.png"), b"<html>login</html>").unwrap();
    assert!(
        !invoke(dir, &["compare", "grey.png", "wrong.png"])
            .status
            .success()
    );
}

#[test]
fn variance_floor_is_inclusive_and_flat_images_never_trigger_stage_two() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path();
    for (delta, expected) in [(0u8, false), (9, false), (10, true)] {
        RgbImage::from_fn(32, 32, |x, _| {
            Rgb([if x < 16 { 100 - delta } else { 100 + delta }; 3])
        })
        .save(dir.join("a.png"))
        .unwrap();
        let pair = metrics(dir, &["compare", "a.png", "a.png"]);
        assert_eq!(pair["varianceMin"].as_f64(), Some((delta as f64).powi(2)));
        assert_eq!(pair["match"], expected);
        assert_eq!(pair["duplicate"].is_object(), expected);
    }
}

#[test]
fn stage_two_distinguishes_a_one_pixel_shift_local_edit_and_wrong_aspect() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path();
    let original = RgbImage::from_fn(128, 128, |x, y| {
        Rgb([(24 + x + y / 2) as u8, (y + 60) as u8, 100])
    });
    original.save(dir.join("base.png")).unwrap();
    let compare = |img: RgbImage| {
        img.save(dir.join("other.webp")).unwrap();
        metrics(dir, &["compare", "base.png", "other.webp"])
    };
    let shifted = compare(RgbImage::from_fn(128, 128, |x, y| {
        *original.get_pixel(x.saturating_sub(1), y)
    }));
    assert_eq!(shifted["duplicate"]["strong"], true, "{shifted}");
    let mut edit = original.clone();
    for x in 70..78 {
        for y in 53..61 {
            edit.put_pixel(x, y, Rgb([255, 0, 0]));
        }
    }
    let diff = compare(edit);
    assert_eq!(diff["match"], true, "{diff}");
    assert_eq!(diff["duplicate"]["strong"], false);
    assert!(diff["duplicate"]["maxTileChroma"].as_f64().unwrap() > 9.5);
    let wide = compare(RgbImage::from_fn(144, 128, |x, y| {
        *original.get_pixel(x.saturating_sub(8).min(127), y)
    }));
    assert_eq!(wide["duplicate"]["strong"], false, "{wide}");
    assert_eq!(wide["duplicate"]["score"].as_f64(), Some(0.0));
    let opposite = compare(RgbImage::from_fn(128, 128, |x, y| {
        Rgb(original.get_pixel(x, y).0.map(|v| 255 - v))
    }));
    assert_eq!(opposite["match"], false);
}
