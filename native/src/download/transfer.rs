//! Stream one original into an unpublished file. Only checked routes.
use super::route::Route;
use super::*;
use crate::media::{self, kind};
use std::{
    fs::File,
    io::{Read, Seek},
    sync::atomic::{AtomicU64, Ordering},
};
use tokio::task::JoinHandle;
use windows_sys::Win32::Security::Cryptography::*;

// @state-holder One verified foreground original per desktop session.
// Prefetch and CLI downloads cannot replace the reader's current original.
#[derive(Clone, Default)]
pub struct PreviewCache(Arc<std::sync::Mutex<Option<Original>>>);

struct Original {
    page: (u32, u32),
    site: String,
    url: String,
    bytes: Vec<u8>,
}

pub(super) struct Task {
    pub page: (u32, u32),
    pub id: i64,
    pub site: String,
    pub url: String,
    pub ext: String,
    pub path: String,
    pub angle: i32,
    pub key: Option<String>,
    pub original_size: Option<i64>,
    pub dimensions: Option<(u32, u32)>,
}
pub(super) struct Image {
    pub size: u64,
    pub key: String,
    pub dimensions: (u32, u32),
}

// @state-holder Transport publishes bytes only. No task status mirrors.
#[derive(Default)]
struct Progress {
    received: AtomicU64,
    total: AtomicU64,
}

pub(super) struct Job {
    pub task: Task,
    pub handle: JoinHandle<Result<Image>>,
    progress: Arc<Progress>,
}

impl Job {
    pub fn bytes(&self) -> (u64, Option<u64>) {
        let p = &self.progress;
        let total = p.total.load(Ordering::Relaxed);
        (
            p.received.load(Ordering::Relaxed),
            (total > 0).then_some(total),
        )
    }

    pub fn start(db: &Connection, rt: &Runtime, task: Task, busy: watch::Receiver<bool>, cache: &PreviewCache) -> Self {
        let progress = Arc::new(Progress::default());
        let p = progress.clone();
        let id = task.id;
        let url = task.url.clone();
        let ext = task.ext.clone();
        let route = Route::read(db, &url, &task.site);
        let original = cache.0.lock().unwrap().take_if(|v|
            v.page == task.page && v.site == task.site && v.url == url);
        let handle = rt.spawn(async move {
            let route = route?;
            let size = if let Some(original) = original {
                let mut file = File::create_new(files::part(id))?;
                file.write_all(&original.bytes)?;
                file.sync_all()?;
                drop(file);
                original.bytes.len() as u64
            } else {
                fetch(route, id, &url, &p, busy).await?
            };
            let file = File::open(files::part(id))?;
            let (key, dimensions) =
                tokio::task::spawn_blocking(move || verify(file, &ext)).await??;
            Ok(Image {
                size,
                key,
                dimensions,
            })
        });
        Self {
            task,
            handle,
            progress,
        }
    }
}

async fn fetch(
    route: Route,
    id: i64,
    url: &str,
    p: &Progress,
    mut busy: watch::Receiver<bool>,
) -> Result<u64> {
    let mut response = route.send(url, busy.clone()).await?;
    let mut file = File::create_new(files::part(id))?;
    let size = receive(&mut response, &mut file, p, &mut busy).await?;
    file.sync_all()?;
    drop(file);
    Ok(size)
}

async fn receive(
    response: &mut reqwest::Response,
    output: &mut impl Write,
    p: &Progress,
    busy: &mut watch::Receiver<bool>,
) -> Result<u64> {
    let length = response.content_length();
    if length.is_some_and(|n| n > 128 << 20) {
        return Err("original too large for decoder".into());
    }
    p.total.store(length.unwrap_or_default(), Ordering::Relaxed);
    let mut size = 0;
    loop {
        busy.wait_for(|held| !*held)
            .await
            .map_err(|_| "view closed")?;
        let Some(chunk) = response.chunk().await.map_err(|_| "download_incomplete")? else {
            break;
        };
        if size + chunk.len() as u64 > 128 << 20 {
            return Err("original too large for decoder".into());
        }
        output.write_all(&chunk)?;
        size += chunk.len() as u64;
        p.received.store(size, Ordering::Relaxed);
    }
    if size == 0 || length.is_some_and(|v| v != size) {
        return Err("download_incomplete".into());
    }
    Ok(size)
}

/// A preview never creates a download task, a library file or a completion receipt.
pub async fn preview(
    db: &Connection,
    work: u32,
    index: u32,
    site: &str,
    cache: Option<&PreviewCache>,
) -> Result<Option<image::DynamicImage>> {
    if let Some(local) = files::original(db, work, index)? {
        return Ok(Some(local));
    }
    let page = super::naming::Page::read(db, work.into(), index, Some(site))?;
    let Some(url) = page.original_url() else {
        return Ok(None);
    };
    let route = Route::read(db, &url, site)?;
    let format = kind(&route.ext)?;
    let (_permit, mut active) = watch::channel(false);
    let mut response = route.send(&url, active.clone()).await?;
    let mut bytes = Vec::new();
    receive(&mut response, &mut bytes, &Progress::default(), &mut active).await?;
    let decoded = media::decode(&bytes, 8192, Some(format))?;
    if let Some(cache) = cache {
        *cache.0.lock().unwrap() = Some(Original {
            page: (work,index), site: site.to_owned(), url, bytes,
        });
    }
    Ok(Some(decoded))
}

// 065 content_key is a legacy MD5 image identifier. Hash in bounded chunks with
// system CNG, using its predefined provider and automatic hash object storage.
fn digest(mut file: File) -> Result<String> {
    let mut handle = std::ptr::null_mut();
    // SAFETY: CNG allocates the object, all input/output lengths match live buffers,
    // and the handle stays on this thread until released below, including I/O errors.
    unsafe {
        if BCryptCreateHash(
            BCRYPT_MD5_ALG_HANDLE,
            &mut handle,
            std::ptr::null_mut(),
            0,
            std::ptr::null(),
            0,
            0,
        ) < 0
        {
            return Err("content hash unavailable".into());
        }
        let result = (|| -> Result<String> {
            let mut buf = vec![0; 131072];
            loop {
                let n = file.read(&mut buf)?;
                if n == 0 {
                    break;
                }
                if BCryptHashData(handle, buf.as_ptr(), n as u32, 0) < 0 {
                    return Err("content hash failed".into());
                }
            }
            let mut out = [0; 16];
            if BCryptFinishHash(handle, out.as_mut_ptr(), 16, 0) < 0 {
                return Err("content hash failed".into());
            }
            Ok(format!("{:032x}", u128::from_be_bytes(out)))
        })();
        BCryptDestroyHash(handle);
        result
    }
}

fn verify(mut file: File, ext: &str) -> Result<(String, (u32, u32))> {
    let mut bytes = Vec::new();
    file.read_to_end(&mut bytes)?;
    let image = media::decode(&bytes, 8192, Some(kind(ext)?))?;
    let dims = (image.width(), image.height());
    drop(image);
    file.rewind()?;
    let key = digest(file)?;
    Ok((key, dims))
}
