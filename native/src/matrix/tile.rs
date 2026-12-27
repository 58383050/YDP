use crate::Result;
use rusqlite::Row;
use sha2::{Digest, Sha256};

pub(super) const BYTES: usize = 1024;
pub(super) const CELLS: u64 = BYTES as u64 * 4;
const SAFE: i64 = (1 << 53) - 1;
const ORIGINS: [&str; 4] = ["", "new", "reused", "admission"];

pub(super) fn code(origin: &str) -> Result<u8> {
    match ORIGINS.iter().position(|&s| s == origin) {
        Some(n @ 1..=3) => Ok(n as u8),
        _ => Err("unknown pair origin".into()),
    }
}

pub(super) fn origin(bits: &[u8], index: usize) -> Option<&'static str> {
    let value = (bits[index / 4] >> (index % 4 * 2)) & 3;
    (value != 0).then(|| ORIGINS[value as usize])
}

pub(super) fn address(a: u32, b: u32) -> Option<(u64, usize)> {
    if a == b {
        return None;
    }
    let high = a.max(b) as u64;
    let n = high * (high - 1) / 2 + a.min(b) as u64;
    Some((n / CELLS, (n % CELLS) as usize))
}

pub(super) fn digest(bits: &[u8]) -> String {
    use std::fmt::Write;
    let mut hex = String::with_capacity(64);
    for byte in Sha256::digest(bits) {
        write!(hex, "{byte:02x}").unwrap();
    }
    hex
}

fn append(out: &mut Vec<u8>, n: i64) {
    let mut v = ((n << 1) ^ (n >> 63)) as u64;
    while v >= 128 {
        out.push((v as u8) | 128);
        v >>= 7;
    }
    out.push(v as u8);
}

fn read(input: &mut &[u8]) -> Result<i64> {
    let mut n = 0i64;
    for shift in (0..=49).step_by(7) {
        let (&byte, tail) = input.split_first().ok_or("truncated similarity history")?;
        *input = tail;
        n |= i64::from(byte & 127) << shift;
        if byte < 128 {
            if (shift != 0 && byte == 0) || n > 2 * SAFE {
                break;
            }
            return Ok((n >> 1) ^ -(n & 1));
        }
    }
    Err("invalid similarity varint".into())
}

fn check_time(time: i64, round: i64) -> Result<()> {
    if !(0..=SAFE).contains(&time) || !(0..=SAFE).contains(&round) {
        return Err("invalid similarity time or round".into());
    }
    Ok(())
}

// @state-holder One transaction-local dirty extent, discarded on rollback.
pub(super) struct Tile {
    pub bits: [u8; BYTES],
    pub history: Vec<u8>,
    pub time: i64,
    pub round: i64,
}

impl Tile {
    pub fn empty() -> Self {
        Self {
            bits: [0; BYTES],
            history: vec![],
            time: 0,
            round: 0,
        }
    }

    pub fn load(row: &Row<'_>) -> rusqlite::Result<Self> {
        Ok(Self {
            bits: row.get("bits")?,
            history: row.get("history")?,
            time: row.get("last_time")?,
            round: row.get("last_round")?,
        })
    }

    pub fn validate(&self, block: u64, expected: &str, pages: u32) -> Result<usize> {
        if digest(&self.bits) != expected {
            return Err("damaged similarity tile digest".into());
        }
        let count = u64::from(pages);
        let limit = count * count.saturating_sub(1) / 2;
        let base = block
            .checked_mul(CELLS)
            .filter(|&n| n < limit)
            .ok_or("invalid similarity block")?;
        let mut pending = self.bits;
        let mut data = self.history.as_slice();
        let (mut time, mut round, mut records) = (0, 0, 0);
        while !data.is_empty() {
            let index = usize::try_from(read(&mut data)?)?;
            if index >= CELLS as usize
                || base + index as u64 >= limit
                || origin(&pending, index).is_none()
            {
                return Err("invalid, duplicate or unmapped similarity cell".into());
            }
            pending[index / 4] &= !(3 << (index % 4 * 2));
            time += read(&mut data)?;
            round += read(&mut data)?;
            check_time(time, round)?;
            records += 1;
        }
        if records == 0 || pending != [0; BYTES] || (time, round) != (self.time, self.round) {
            return Err("inconsistent similarity history".into());
        }
        Ok(records)
    }

    pub fn add(&mut self, index: usize, value: u8, time: i64, round: Option<i64>) -> Result<()> {
        let next = match round {
            Some(id) if (0..SAFE).contains(&id) => id + 1,
            Some(_) => return Err("invalid round id".into()),
            None => 0,
        };
        check_time(time, next)?;
        if origin(&self.bits, index).is_some() {
            return Err("duplicate similarity cell".into());
        }
        self.bits[index / 4] |= value << (index % 4 * 2);
        append(&mut self.history, index as i64);
        append(&mut self.history, time - self.time);
        append(&mut self.history, next - self.round);
        self.time = time;
        self.round = next;
        Ok(())
    }
}
