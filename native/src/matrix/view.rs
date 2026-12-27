use super::tile::{BYTES, Tile, address, origin};
use crate::Result;
use memmap2::Mmap;
use rusqlite::Connection;
use std::{
    collections::HashMap,
    fs::{self, File, OpenOptions},
    io::{self, Write},
    os::windows::fs::OpenOptionsExt,
    path::Path,
    time::SystemTime,
};

// Keep the non-write-sharing handle alive until the last access. Replacing the
// directory entry is safe, mutating the bytes of a published generation isn't.
struct Generation {
    map: Mmap,
    _file: File,
}

fn mapped(path: &Path, size: usize) -> io::Result<Generation> {
    let file = OpenOptions::new().read(true).share_mode(1 | 4).open(path)?;
    if file.metadata()?.len() != size as u64 {
        return Err(io::ErrorKind::InvalidData.into());
    }
    // SAFETY: FILE_SHARE_READ | FILE_SHARE_DELETE excludes writable opens,
    // and all cache writers use a new file followed by atomic replacement.
    let map = unsafe { Mmap::map(&file)? };
    Ok(Generation { map, _file: file })
}

fn publish(path: &Path, bytes: &[u8]) -> io::Result<Generation> {
    let stamp = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map_err(io::Error::other)?
        .as_nanos();
    let tmp = path.with_extension(format!("mmap.{}.{stamp}.tmp", std::process::id()));
    let mut file = File::create_new(&tmp)?;
    let result = (|| {
        file.write_all(bytes)?;
        file.sync_data()?;
        drop(file);
        let view = mapped(&tmp, bytes.len())?;
        if view.map[..] != *bytes {
            return Err(io::ErrorKind::InvalidData.into());
        }
        fs::rename(&tmp, path)?;
        Ok(view)
    })();
    if result.is_err() {
        let _ = fs::remove_file(tmp);
    }
    result
}

enum Projection {
    Mapped(Generation),
    Local(Vec<u8>),
}

pub struct Snapshot {
    pages: HashMap<i64, HashMap<String, u32>>,
    blocks: Vec<u64>,
    projection: Projection,
    pub(super) pairs: usize,
}

impl Snapshot {
    /// Open on a background reader. The returned value owns no SQLite lock.
    pub fn open(db: &Connection, artist: i64) -> Result<Self> {
        let tx = db
            .is_autocommit()
            .then(|| db.unchecked_transaction())
            .transpose()?;
        // An externally pinned view may contain uncommitted changes. Never
        // publish those bytes unless the connection itself is read-only.
        let publishable = tx.is_some() || db.is_readonly("main")?;
        let mut pages = HashMap::<i64, HashMap<String, u32>>::new();
        let mut page_count = 0u32;
        {
            let mut q = db.prepare(
                "SELECT ordinal,work_id,ifnull(page_key,'') FROM similarity_page
                WHERE artist_id=? ORDER BY ordinal",
            )?;
            let mut rows = q.query([artist])?;
            while let Some(row) = rows.next()? {
                let n: u32 = row.get(0)?;
                if n != page_count
                    || n >= 1 << 27
                    || pages
                        .entry(row.get(1)?)
                        .or_default()
                        .insert(row.get(2)?, n)
                        .is_some()
                {
                    return Err("damaged similarity page dictionary".into());
                }
                page_count += 1;
            }
        }
        let count: i64 = db.query_row(
            "SELECT count(*) FROM similarity_tile WHERE artist_id=?",
            [artist],
            |r| r.get(0),
        )?;
        let count = usize::try_from(count)?;
        let mut blocks = Vec::with_capacity(count);
        let path = db
            .path()
            .filter(|p| !p.is_empty())
            .map(|p| std::path::PathBuf::from(format!("{p}.similarity-{artist}.mmap")));
        let size = count.checked_mul(BYTES).ok_or("matrix too large")?;
        let mut cache = path
            .as_ref()
            .filter(|_| size != 0)
            .and_then(|p| mapped(p, size).ok());
        let mut local = Vec::new();
        if cache.is_none() {
            local.try_reserve_exact(size)?;
        }
        let mut pairs = 0;
        {
            let mut q =
                db.prepare("SELECT * FROM similarity_tile WHERE artist_id=? ORDER BY block")?;
            let mut rows = q.query([artist])?;
            while let Some(row) = rows.next()? {
                let block = u64::try_from(row.get::<_, i64>("block")?)?;
                let tile = Tile::load(row)?;
                pairs += tile.validate(block, &row.get::<_, String>("digest")?, page_count)?;
                let start = blocks.len() * BYTES;
                if let Some(view) = &cache {
                    if view.map[start..start + BYTES] != tile.bits {
                        local.try_reserve_exact(size)?;
                        local.extend_from_slice(&view.map[..start]);
                        cache = None;
                    }
                }
                if cache.is_none() {
                    local.extend_from_slice(&tile.bits);
                }
                blocks.push(block);
            }
        }
        if let Some(tx) = tx {
            tx.commit()?;
        }
        if publishable && cache.is_none() && size > 0 {
            cache = path.as_ref().and_then(|p| publish(p, &local).ok());
        }
        Ok(Self {
            pages,
            blocks,
            pairs,
            projection: match cache {
                Some(view) => Projection::Mapped(view),
                None => Projection::Local(local),
            },
        })
    }

    pub fn is_mapped(&self) -> bool {
        matches!(self.projection, Projection::Mapped(_))
    }

    fn ordinal(&self, work: i64, page: Option<&str>) -> Option<u32> {
        self.pages
            .get(&work)?
            .get(page.unwrap_or_default())
            .copied()
    }

    fn bits(&self) -> &[u8] {
        match &self.projection {
            Projection::Mapped(view) => &view.map,
            Projection::Local(bytes) => bytes,
        }
    }

    fn position(&self, block: u64) -> Option<usize> {
        let direct = block as usize;
        if self.blocks.get(direct) == Some(&block) {
            Some(direct)
        } else {
            self.blocks.binary_search(&block).ok()
        }
    }

    /// Dense membership, row-major, ceil(right.len()/32) words per row.
    /// Resolve work/page identities once per band, never per candidate pair.
    pub fn project(
        &self,
        left: &[(i64, Option<&str>)],
        right: &[(i64, Option<&str>)],
    ) -> Result<Vec<u32>> {
        let stride = right.len().div_ceil(32);
        let mut out = vec![
            0;
            left.len()
                .checked_mul(stride)
                .ok_or("projection too large")?
        ];
        let right: Vec<_> = right
            .iter()
            .map(|&(id, key)| self.ordinal(id, key))
            .collect();
        let bits = self.bits();
        let mut last = (u64::MAX, None);
        for (i, &(id, key)) in left.iter().enumerate() {
            let Some(a) = self.ordinal(id, key) else {
                continue;
            };
            for (j, &b) in right.iter().enumerate() {
                let Some((block, index)) = b.and_then(|b| address(a, b)) else {
                    continue;
                };
                if last.0 != block {
                    last = (block, self.position(block));
                }
                if last
                    .1
                    .is_some_and(|pos| origin(&bits[pos * BYTES..], index).is_some())
                {
                    out[i * stride + j / 32] |= 1 << (j % 32);
                }
            }
        }
        Ok(out)
    }

    /// Only completed dense negatives have a 2-bit origin. Absence is not a match.
    pub fn origin(
        &self,
        work: i64,
        page: Option<&str>,
        peer: i64,
        peer_page: Option<&str>,
    ) -> Option<&'static str> {
        let (block, index) = address(self.ordinal(work, page)?, self.ordinal(peer, peer_page)?)?;
        let pos = self.position(block)?;
        origin(&self.bits()[pos * BYTES..], index)
    }
}
