use super::*;
use std::fs;

pub(super) fn originals() -> TempDir {
    let d = seeded(
        "UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=2;
        INSERT INTO work_version(id,work_id,source,source_pid,resolution,created_at)
        VALUES(1,1,'Y','1','37x29',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'studio/saved.png',1,1,1);",
    );
    fs::create_dir_all(d.path().join("originals/studio")).unwrap();
    d
}

fn save(d: &TempDir, w: u32, h: u32) {
    image::RgbImage::from_pixel(w, h, image::Rgb([31, 127, 235]))
        .save(d.path().join("originals/studio/saved.png"))
        .unwrap();
}

fn inspect(d: &TempDir, fact: &str) {
    frame(
        d.path(),
        &["next", "label=只看新站", "open", "visible=Y 1"],
        &["count=2 first=1 ", "detail=1 ", fact],
    );
}

#[test]
fn imported_original_pixels_are_read_without_creating_a_download_receipt() {
    let d = originals();
    save(&d, 37, 29);
    inspect(&d, "original=true pixels=37x29");
    assert_eq!(
        json(d.path(), &["download", "history"])["history"],
        serde_json::json!([])
    );
}

#[test]
fn reopening_uses_the_new_file_dimensions_instead_of_catalog_metadata() {
    let d = originals();
    save(&d, 37, 29);
    inspect(&d, "pixels=37x29");
    save(&d, 43, 61);
    inspect(&d, "pixels=43x61");
}

#[test]
fn corrupt_bytes_do_not_count_as_a_loaded_original_and_repair_is_visible() {
    let d = originals();
    fs::write(d.path().join("originals/studio/saved.png"), b"invalid").unwrap();
    inspect(&d, "original=false");
    save(&d, 32, 48);
    inspect(&d, "pixels=32x48");
}

#[test]
fn a_stale_presence_receipt_keeps_the_cover_usable() {
    let d = originals();
    let (w, h) = image::image_dimensions(d.path().join("covers/1.webp")).unwrap();
    frame(
        d.path(),
        &[
            "next",
            "label=只看新站",
            "open",
            "visible=Y 1",
            &format!("texture={w}x{h}"),
        ],
        &["count=2 first=1 painted=true detail=1 ", "original=false"],
    );
    frame(
        d.path(),
        &["next", "label=只看新站", "open", "label=›", "visible=Y 2"],
        &["detail=2 "],
    );
}

#[test]
fn a_file_marked_missing_is_not_read_even_if_bytes_still_exist() {
    let d = originals();
    save(&d, 37, 29);
    inject(d.path(), "UPDATE local_file SET present=0;");
    inspect(&d, "original=false");
}

#[test]
fn an_unowned_copy_cannot_replace_the_cover() {
    let d = originals();
    save(&d, 37, 29);
    inject(d.path(), "UPDATE local_file SET owned=0;");
    inspect(&d, "original=false");
}

#[test]
fn another_artists_file_does_not_supply_the_original() {
    let d = originals();
    save(&d, 37, 29);
    inject(d.path(), "UPDATE local_file SET artist_id=2;");
    inspect(&d, "original=false");
}

#[test]
fn an_imported_path_cannot_escape_the_library_to_read_a_valid_image() {
    let d = originals();
    inject(
        d.path(),
        "UPDATE local_file SET rel_path='../covers/9.webp';",
    );
    inspect(&d, "original=false");
}

fn with_remote(d: &TempDir, expected: &str) {
    let bytes = fs::read(d.path().join("covers/9.webp")).unwrap();
    let requests = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            inject(
                d.path(),
                &format!(
                    "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/Y/1.webp' WHERE work_id=1;"
                ),
            );
            inspect(d, expected);
        },
    );
    assert!(requests.is_empty(), "{requests:?}");
}

#[test]
fn local_decoding_precedes_an_available_remote_original() {
    let d = originals();
    save(&d, 49, 35);
    with_remote(&d, "pixels=49x35");
}

#[test]
fn a_failed_local_read_cannot_silently_switch_to_the_network() {
    let d = originals();
    with_remote(&d, "original=false");
}

#[test]
fn an_incomplete_local_png_is_not_replaced_by_the_remote_candidate() {
    let d = originals();
    save(&d, 37, 29);
    let file = d.path().join("originals/studio/saved.png");
    let bytes = fs::read(&file).unwrap();
    fs::write(file, &bytes[..bytes.len() - 12]).unwrap();
    with_remote(&d, "original=false");
}

#[test]
fn static_webp_is_identified_by_content_even_with_a_png_filename() {
    let d = originals();
    fs::copy(
        d.path().join("covers/9.webp"),
        d.path().join("originals/studio/saved.png"),
    )
    .unwrap();
    inspect(&d, "pixels=192x176");
}

#[test]
fn an_unrelated_works_original_is_never_reused_between_detail_pages() {
    let d = originals();
    save(&d, 37, 29);
    frame(
        d.path(),
        &[
            "next",
            "label=只看新站",
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
        ],
        &["detail=2 ", "original=false"],
    );
}

// The desktop must use the actual linked bytes even when the ordinary cover
// has disappeared. Regenerating a persistent thumbnail is a separate contract.
fn missing_cover(ea: &str, width: u32, height: u32) {
    let d = originals();
    save(&d, width, height);
    let root = d.path();
    let original = root.join("originals/studio/saved.png");
    let before = fs::read(&original).unwrap();
    fs::remove_file(root.join("covers/1.webp")).unwrap();
    let paths = transport::observe(
        |_, _| (503, vec![]),
        |port| {
            inject(root, &format!(
                "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/remote.webp'
                 WHERE work_id=1;"
            ));
            let screen = gui(root, &["next", "label=只看新站", "open", "visible=Y 1"]);
            assert!(screen.contains(&format!("original=true pixels={width}x{height}")), "{ea} {screen}");
            assert_eq!(fs::read(&original).unwrap(), before, "{ea}");
            assert_eq!(json(root, &["download", "history"])["history"], serde_json::json!([]), "{ea}");
        },
    );
    assert!(paths.is_empty(), "{ea} {paths:?}");
}

#[test]
fn missing_thumbnail_keeps_the_complete_original_available() {
    missing_cover("EA-742", 37, 29);
}

#[test]
fn reuse_reads_actual_pixels_instead_of_trusting_the_cached_size() {
    missing_cover("EA-883", 43, 61);
}
