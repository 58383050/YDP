use crate::*;
use r275_lab::catalog::directory;

#[test]
fn repeated_reads_reflect_same_id_edits_and_directory_changes_without_paths() -> Result<()> {
    let temp = sample()?;
    let path = temp.path().join("sample.db");
    let writer = Connection::open(&path)?;
    writer.execute_batch("INSERT INTO artist_folder(artist_id,rel_path) VALUES(1,'private_folder')")?;
    let reader = Connection::open(&path)?;
    let before = directory(&reader)?;
    assert!(before[&1]["accounts"].as_str().unwrap().contains("Y:alice"));
    assert!(before[&1]["date"].is_null());
    let folder = temp.path().join("originals/private_folder");
    fs::create_dir_all(&folder)?;
    writer.execute_batch("UPDATE account SET account_uid='changed' WHERE id=1")?;
    let current = directory(&reader)?;
    let names = current[&1]["accounts"].as_str().unwrap();
    assert!(names.contains("Y:changed") && !names.contains("Y:alice"));
    assert!(current[&1]["date"].is_number());
    assert!(!serde_json::to_string(&current)?.contains("private_folder"));
    fs::remove_dir(folder)?;
    assert!(directory(&reader)?[&1]["date"].is_null());
    Ok(())
}
