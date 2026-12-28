//! Schema-065 external fixture. All 4,473 pages are mutually distinct.
//! The tile stream uses time zero and no round, with dense origin "new".
use r275_lab::{Result, matrix::Snapshot};
use rusqlite::{Connection, params};
use sha2::{Digest, Sha256};
use std::{path::Path, time::Instant};

#[test]
fn ten_million_pair_generation_and_hot_projection() -> Result<()> {
    let temp = tempfile::tempdir()?;
    let path = temp.path().join("sample.db");
    let mut db = Connection::open(&path)?;
    let migrations = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    db.execute_batch("PRAGMA journal_mode=WAL")?;
    for name in ["017_similarity.sql", "065_similarity_matrix.sql"] {
        db.execute_batch(&std::fs::read_to_string(migrations.join(name))?)?;
    }
    let tx = db.transaction()?;
    tx.execute_batch(
        "PRAGMA user_version=65;
        WITH RECURSIVE ids(n) AS (VALUES(0) UNION ALL SELECT n+1 FROM ids WHERE n<4472)
        INSERT INTO similarity_page(artist_id,ordinal,work_id) SELECT 1,n,n+1 FROM ids;",
    )?;
    let total = 10_001_628usize;
    for block in 0..total.div_ceil(4096) {
        let mut bits = [0u8; 1024];
        let mut history = vec![];
        for index in 0..4096.min(total - block * 4096) {
            bits[index / 4] |= 1 << ((index % 4) * 2);
            let offset = index * 2;
            if offset < 128 {
                history.push(offset as u8)
            } else {
                history.extend([(offset as u8) | 128, (offset >> 7) as u8])
            }
            history.extend([0, 0]);
        }
        let hash = Sha256::digest(bits)
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();
        tx.execute(
            "INSERT INTO similarity_tile VALUES(1,?1,?2,?3,?4,0,0)",
            params![block as i64, hash, bits.as_slice(), history],
        )?;
    }
    tx.commit()?;
    let first = Instant::now();
    let view = Snapshot::open(&db, 1)?;
    let rebuild = first.elapsed();
    assert!(view.is_mapped());
    assert_eq!(view.origin(4473, None, 4472, None), Some("new"));
    assert_eq!(view.origin(4473, None, 4474, None), None);
    let right = (1..=4473).map(|id| (id, None)).collect::<Vec<_>>();
    let stride = right.len().div_ceil(32);
    let mut expected = vec![u32::MAX; stride];
    expected[stride - 1] = (1u32 << (4473 % 32)) - 1;
    let mut elapsed = std::time::Duration::ZERO;
    let mut directed = 0u64;
    for band in right.chunks(32) {
        let start = Instant::now();
        let words = view.project(band, &right)?;
        elapsed += start.elapsed();
        assert_eq!(words.len(), band.len() * stride);
        for (&(id, _), row) in band.iter().zip(words.chunks_exact(stride)) {
            let diagonal = id as usize - 1;
            let mask = 1u32 << (diagonal % 32);
            expected[diagonal / 32] &= !mask;
            assert_eq!(row, expected.as_slice(), "work {id}");
            expected[diagonal / 32] |= mask;
        }
        directed += words
            .iter()
            .map(|word| u64::from(word.count_ones()))
            .sum::<u64>();
    }
    assert_eq!(directed, total as u64 * 2);
    let next = Instant::now();
    let reopened = Snapshot::open(&db, 1)?;
    assert!(reopened.is_mapped());
    let reopen = next.elapsed();
    let size = std::fs::metadata(temp.path().join("sample.db.similarity-1.mmap"))?.len();
    assert_eq!(size, 2_500_608);
    println!(
        "pairs={total} mmap_bytes={size} validate_rebuild={rebuild:?} reopen={reopen:?} both_directions={elapsed:?}"
    );
    Ok(())
}
