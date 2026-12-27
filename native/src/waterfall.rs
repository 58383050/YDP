//! Geometry is shared between the desktop and the off-screen painter.
use crate::{cache::Cache, theme::Display};
use eframe::egui::{Rect, pos2, vec2};

const GAP: f32 = 8.;
pub const RADIUS: f32 = 5.;

pub fn layout(style: Display, width: f32, ids: &[u32], cache: &Cache) -> (Vec<(u32, Rect)>, f32) {
    let mut cards = Vec::with_capacity(ids.len());
    let available = ids.iter().filter_map(|&id| {
        if cache.absent.contains(&id) {
            return Some((id, 1.));
        }
        let size = cache.get(id)?.size_vec2();
        Some((id, size.x / size.y))
    });
    if style.horizontal {
        let base = (style.base as f32).min(width);
        let mut top = 0.;
        let mut row = vec![];
        let mut sum = 0.;
        let mut flush = |row: &mut Vec<(u32, f32)>, sum: f32, last: bool| {
            let room = width - GAP * (row.len() - 1) as f32;
            let scale = room / sum;
            let height = base * if last { scale.min(1.) } else { scale };
            let mut left = 0.;
            for (id, w) in row.drain(..) {
                let w = w * height / base;
                cards.push((id, Rect::from_min_size(pos2(left, top), vec2(w, height))));
                left += w + GAP;
            }
            top += height + GAP;
        };
        for (id, ratio) in available {
            let w = base * ratio;
            if !row.is_empty() && sum + GAP * row.len() as f32 + w > width {
                flush(&mut row, sum, false);
                sum = 0.;
            }
            row.push((id, w));
            sum += w;
        }
        if !row.is_empty() {
            flush(&mut row, sum, true)
        }
        return (cards, top);
    }
    let n = match style.columns {
        0 if width < 300. => 1,
        0 if width < 1050. => 2,
        0 if width < 1500. => 3,
        0 => 4,
        n => n,
    }
    .min(((width + GAP) / (GAP + 1.)).max(1.) as usize);
    let span = (width + GAP) / n as f32;
    let mut heights = vec![0f32; n];
    for (id, ratio) in available {
        let (col, &y) = heights
            .iter()
            .enumerate()
            .min_by(|a, b| a.1.total_cmp(b.1))
            .unwrap();
        let h = ((span - GAP) / ratio).ceil();
        cards.push((
            id,
            Rect::from_min_size(pos2(col as f32 * span, y), vec2(span - GAP, h)),
        ));
        heights[col] += h + GAP;
    }
    (cards, heights.into_iter().fold(0., f32::max))
}
