//! Paths are relative to one selected folder. Never follow a reparse point
//! during enumeration, upload or settlement. A destination is never replaced.
use super::{Result, Value, json};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::Read,
    os::windows::fs::MetadataExt,
    path::{Component, Path, PathBuf},
};

const MAX: u64 = 64 << 20;
fn linked(meta: &fs::Metadata) -> bool {
    meta.file_attributes() & 0x400 != 0
}

pub(super) fn directory(path: &str) -> Result<PathBuf> {
    if path.trim().is_empty() {
        return Err("请选择杂图文件夹".into());
    }
    let path = std::path::absolute(path)?;
    if !matches!(path.components().next(),Some(Component::Prefix(p)) if matches!(p.kind(),std::path::Prefix::Disk(_)))
    {
        return Err("需要本地磁盘目录".into());
    }
    let meta = fs::symlink_metadata(&path)?;
    if !meta.is_dir() || linked(&meta) {
        return Err("无效杂图目录".into());
    }
    Ok(path)
}

fn local(root: &Path, rel: &Path, create: bool) -> Result<PathBuf> {
    let mut dest = root.to_owned();
    let mut parts = rel.components().peekable();
    while let Some(part) = parts.next() {
        let Component::Normal(part) = part else {
            return Err("invalid image path".into());
        };
        if part.to_string_lossy().contains(':') {
            return Err("invalid image name".into());
        }
        dest.push(part);
        if parts.peek().is_some() {
            if create && !dest.try_exists()? {
                fs::create_dir(&dest)?;
            }
            let meta = fs::symlink_metadata(&dest)?;
            if !meta.is_dir() || linked(&meta) {
                return Err("unsafe image folder".into());
            }
        }
    }
    Ok(dest)
}

pub(super) fn bytes(root: &Path, rel: &Path) -> Result<Vec<u8>> {
    let path = local(root, rel, false)?;
    let meta = fs::symlink_metadata(&path)?;
    if !meta.is_file() || linked(&meta) || meta.len() > MAX {
        return Err("invalid or oversized file".into());
    }
    let mut data = vec![];
    fs::File::open(path)?.take(MAX + 1).read_to_end(&mut data)?;
    if data.len() as u64 > MAX {
        return Err("oversized file".into());
    }
    Ok(data)
}

pub(super) fn digest(data: &[u8]) -> String {
    Sha256::digest(data)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect()
}

pub(super) fn enumerate(root: &Path) -> Result<Vec<String>> {
    let mut todo = vec![root.to_owned()];
    let mut paths = vec![];
    while let Some(parent) = todo.pop() {
        for entry in fs::read_dir(parent)? {
            let path = entry?.path();
            let meta = fs::symlink_metadata(&path)?;
            if linked(&meta) {
                continue;
            }
            let rel = path
                .strip_prefix(root)?
                .to_str()
                .ok_or("invalid Unicode filename")?;
            if meta.is_dir() {
                if !rel.eq_ignore_ascii_case("not found") {
                    todo.push(path)
                }
            } else if meta.is_file()
                && path.extension().is_some_and(|v| {
                    matches!(
                        v.to_ascii_lowercase().to_str(),
                        Some("jpg" | "jpeg" | "png" | "webp" | "gif" | "avif" | "jxl")
                    )
                })
            {
                paths.push(rel.replace('\\', "/"));
            }
        }
    }
    paths.sort();
    Ok(paths)
}

pub(super) struct Photo {
    pub rel: String,
    pub hash: String,
    pub pixels: u64,
    pub signature: String,
    pub print: Option<crate::matrix::Print>,
}

pub(super) fn inspect(root: &Path, rel: String) -> Photo {
    let data = bytes(root, Path::new(&rel));
    let hash = data.as_ref().map(|v| digest(v)).unwrap_or_default();
    let Ok(image) =
        data.and_then(|v| crate::media::decode(&v, 8192, None).map(|im| im.into_rgba8()))
    else {
        return Photo {
            rel,
            hash,
            pixels: 0,
            signature: String::new(),
            print: None,
        };
    };
    let (w, h) = image.dimensions();
    let pixels = u64::from(w) * u64::from(h);
    let signature = format!("{w}x{h}-{}", digest(image.as_raw()));
    let rgb = image::DynamicImage::ImageRgba8(image).into_rgb8();
    Photo {
        rel,
        hash,
        pixels,
        signature,
        print: Some(crate::matrix::Print::new(&rgb)),
    }
}

// A similarity edge only saves a query. It does not establish identity.
pub(super) fn clusters(images: &[Photo]) -> Vec<Value> {
    let mut labels: Vec<_> = (0..images.len()).collect();
    for (i, a) in images.iter().enumerate() {
        let Some(left) = &a.print else { continue };
        for (j, b) in images[..i].iter().enumerate() {
            if labels[i] == labels[j] {
                continue;
            }
            if let Some(right) = &b.print
                && (a.signature == b.signature || left.compare(right).hit())
            {
                let old = labels[j];
                let new = labels[i];
                for label in &mut labels {
                    if *label == old {
                        *label = new
                    }
                }
            }
        }
    }
    let mut leaders = labels.clone();
    for (i, &label) in labels.iter().enumerate() {
        let best = leaders[label];
        if images[i].pixels > images[best].pixels
            || (images[i].pixels == images[best].pixels && i < best)
        {
            leaders[label] = i;
        }
    }
    labels
        .iter()
        .enumerate()
        .map(|(i, &label)| {
            let rep = leaders[label];
            json!({"representative":images[rep].rel,"representativeHash":images[rep].hash,
            "same":images[i].signature==images[rep].signature,"pixels":images[i].pixels})
        })
        .collect()
}

pub(super) fn move_empty(root: &Path, rel: &str, hash: &str) -> Result<String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::MoveFileW;
    let source = local(root, Path::new(rel), false)?;
    let target = format!("not found/{rel}");
    let dest = local(root, Path::new(&target), true)?;
    if !source.try_exists()? && digest(&bytes(root, Path::new(&target))?) == hash {
        return Ok(target);
    }
    if dest.try_exists()? || digest(&bytes(root, Path::new(rel))?) != hash {
        return Err("target exists or source changed".into());
    }
    let wide = |path: &Path| {
        path.as_os_str()
            .encode_wide()
            .chain([0])
            .collect::<Vec<_>>()
    };
    // MoveFileW, unlike rename, rejects an existing destination atomically.
    if unsafe { MoveFileW(wide(&source).as_ptr(), wide(&dest).as_ptr()) } == 0 {
        return Err(std::io::Error::last_os_error().into());
    }
    Ok(target)
}
