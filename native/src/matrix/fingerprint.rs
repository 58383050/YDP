//! GM-085 sample geometry and exact pair metrics. No configurable thresholds.
use crate::Result;
use image::{
    GrayImage, Luma, RgbImage,
    imageops::{self, FilterType},
};
use serde_json::{Value, json};
use std::{path::Path, sync::LazyLock};

pub(super) fn load(path: impl AsRef<Path>) -> Result<RgbImage> {
    Ok(crate::media::load(path, 8192)?.into_rgb8())
}

fn dimensions(w: u32, h: u32, x: u32, y: u32) -> (u32, u32) {
    let scale = (x as f64 / w as f64).max(y as f64 / h as f64);
    (
        (w as f64 * scale).round() as u32,
        (h as f64 * scale).round() as u32,
    )
}

fn grey(rgb: &RgbImage) -> GrayImage {
    static LINEAR: LazyLock<[f64; 256]> = LazyLock::new(|| {
        std::array::from_fn(|i| {
            let v = i as f64 / 255.;
            if v <= 0.04045 {
                v / 12.92
            } else {
                ((v + 0.055) / 1.055).powf(2.4)
            }
        })
    });
    GrayImage::from_fn(rgb.width(), rgb.height(), |x, y| {
        let [r, g, b] = rgb.get_pixel(x, y).0.map(|n| LINEAR[n as usize]);
        let y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        let v = if y <= 0.0031308 {
            12.92 * y
        } else {
            1.055 * y.powf(1. / 2.4) - 0.055
        };
        Luma([(v * 255.).round() as u8])
    })
}

fn mono(image: &GrayImage, x: u32, y: u32) -> Vec<u8> {
    let (w, h) = dimensions(image.width(), image.height(), x, y);
    let scaled = imageops::resize(image, w, h, FilterType::Lanczos3);
    imageops::crop_imm(&scaled, (w - x).div_ceil(2), (h - y).div_ceil(2), x, y)
        .to_image()
        .into_raw()
}

fn phash(samples: &[u8]) -> u64 {
    static COS: LazyLock<[[f64; 8]; 32]> = LazyLock::new(|| {
        std::array::from_fn(|x| {
            std::array::from_fn(|v| (((2 * x + 1) * v) as f64 * std::f64::consts::PI / 64.).cos())
        })
    });
    let mut coeff = [[0.; 8]; 7];
    for (y, scan) in samples.chunks_exact(32).enumerate() {
        let mut row = [0.; 8];
        for (x, p) in scan.iter().enumerate() {
            for (total, &c) in row.iter_mut().zip(&COS[x]) {
                *total += f64::from(*p) * c;
            }
        }
        // Exclude the entire zero-frequency row. Keep both reductions ordered.
        for (sums, &c) in coeff.iter_mut().zip(&COS[y][1..]) {
            for (sum, &value) in sums.iter_mut().zip(&row) {
                *sum += value * c;
            }
        }
    }
    let mut sorted = coeff;
    let cutoff = *sorted
        .as_flattened_mut()
        .select_nth_unstable_by(31, f64::total_cmp)
        .1;
    coeff
        .as_flattened()
        .iter()
        .enumerate()
        .fold(0, |bits, (i, &v)| bits | (u64::from(v > cutoff) << i))
}

pub(crate) struct Print {
    luma: Vec<u8>,
    edges: [u64; 4],
    color: Vec<u8>,
    hash: u64,
    mean: f64,
    variance: f64,
}

impl Print {
    pub fn new(rgb: &RgbImage) -> Self {
        let grey = grey(rgb);
        let luma = mono(&grey, 32, 32);
        let gradient = mono(&grey, 17, 16);
        let mut edges = [0; 4];
        for (i, p) in gradient
            .chunks_exact(17)
            .flat_map(|row| row.windows(2))
            .enumerate()
        {
            edges[i / 64] |= u64::from(p[0] > p[1]) << (i % 64);
        }
        let (w, h) = dimensions(rgb.width(), rgb.height(), 16, 16);
        let scaled = imageops::resize(rgb, w, h, FilterType::Lanczos3);
        let color = imageops::crop_imm(&scaled, (w - 16).div_ceil(2), (h - 16).div_ceil(2), 16, 16)
            .to_image()
            .into_raw();
        let mean = luma.iter().map(|&v| f64::from(v)).sum::<f64>() / 1024.;
        let variance =
            luma.iter().map(|&v| u32::from(v).pow(2)).sum::<u32>() as f64 / 1024. - mean * mean;
        let hash = phash(&luma);
        Self {
            luma,
            edges,
            color,
            hash,
            mean,
            variance,
        }
    }

    pub fn description(&self) -> Value {
        json!({"phash":format!("{:014x}",self.hash),"dhash":self.edges.map(|w|format!("{w:016x}")),
            "mean":self.mean,"variance":self.variance})
    }

    pub fn compare(&self, b: &Self) -> Comparison {
        let dot = self
            .luma
            .iter()
            .zip(&b.luma)
            .map(|(&a, &b)| u32::from(a) * u32::from(b))
            .sum::<u32>();
        let scale = (self.variance * b.variance).sqrt();
        let correlation = if scale == 0. {
            0.
        } else {
            (dot as f64 / 1024. - self.mean * b.mean) / scale
        };
        let edge = self
            .edges
            .iter()
            .zip(b.edges)
            .map(|(&a, b)| (a ^ b).count_ones())
            .sum::<u32>() as f64
            / 256.;
        let color = self
            .color
            .iter()
            .zip(&b.color)
            .map(|(&a, &b)| u32::from(a.abs_diff(b)))
            .sum::<u32>() as f64
            / (768. * 255.);
        Comparison {
            variance: self.variance.min(b.variance),
            distance: (self.hash ^ b.hash).count_ones(),
            correlation,
            edge,
            color,
        }
    }
}

pub(crate) struct Comparison {
    variance: f64,
    distance: u32,
    correlation: f64,
    edge: f64,
    color: f64,
}

impl Comparison {
    pub fn hit(&self) -> bool {
        self.variance >= 100.
            && ((self.distance <= 10
                && self.edge <= 0.2
                && self.correlation >= 0.94
                && self.color <= 0.12)
                || (self.correlation >= 0.965 && self.edge <= 0.18 && self.color <= 0.08))
    }
    pub fn description(&self) -> Value {
        json!({"match":self.hit(),"varianceMin":self.variance,"phashDistance":self.distance,
         "dhashRate":self.edge,"correlation":self.correlation,"colorDifference":self.color})
    }
}
