//! Geometry is shared between the desktop and the off-screen painter.
use crate::sample::{CardId, Snapshot};
use eframe::egui::{Rect, pos2, vec2};

const GAP: f32 = 8.;
pub const RADIUS: f32 = 4.;

pub fn layout(
    data: &Snapshot,
    viewport: f32,
    width: f32,
    ids: &[CardId],
) -> (Vec<(CardId, Rect)>, f32) {
    let mut cards = Vec::with_capacity(ids.len());
    let style = data.display;
    let available = ids.iter().map(|&id| {
        let ratio = data.cards[&id].resolution.as_deref().and_then(|s| {
            let (w, h) = s.split_once(['x', 'X'])?;
            let (w, h) = (w.parse::<u32>().ok()?, h.parse::<u32>().ok()?);
            (w > 0 && h > 0).then_some(w as f64 / h as f64)
        });
        (id, ratio)
    });
    if style.horizontal {
        let base = style.base as f32;
        let mut top = 0.;
        let mut row = vec![];
        let mut sum = 0.;
        let mut flush = |row: &mut Vec<(CardId, f32)>, sum: f32, last: bool| {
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
            let w = base * ratio.map_or(base.min(width) / 240., |r| r as f32);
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
        0 if viewport < 300. => 1,
        0 if viewport < 1050. => 2,
        0 if viewport < 1500. => 3,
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
        let h = ratio.map_or(240., |r| (((span - GAP) as f64 / r).ceil() as f32).max(1.));
        cards.push((
            id,
            Rect::from_min_size(pos2(col as f32 * span, y), vec2(span - GAP, h)),
        ));
        heights[col] += h + GAP;
    }
    (cards, heights.into_iter().fold(0., f32::max))
}

// @state-holder The loaded page interval shares one geometry cache. A seek replaces
// the interval. Appending leaves the document origin and the scroll offset intact.
#[derive(Default)]
pub struct Window {
    pub first: usize,
    key: Option<(usize, usize, u64, f32, crate::theme::Display)>,
    cards: Vec<(CardId, Rect)>,
    bottoms: Vec<f32>,
    total: f32,
}

impl Window {
    pub fn restore_page(&mut self, data: &Snapshot, page: &mut usize, offset: f32) {
        let anchor = self.visible(offset, f32::MAX).next();
        if offset > 0.
            && let Some((anchor, _)) = anchor
            && let Some(index) = data.pages.iter().position(|ids| ids.contains(&anchor))
            && !(self.first..=*page).contains(&index)
        {
            self.first = index;
            *page = index;
        }
    }

    pub fn position(
        &mut self,
        data: &Snapshot,
        page: usize,
        revision: u64,
        offset: &mut f32,
        width: f32,
        viewport: f32,
    ) -> f32 {
        self.first = self.first.min(page);
        let key = (self.first, page, revision, width, data.display);
        if self.key != Some(key) {
            let anchor = self.key.and_then(|(_, _, old, _, _)| {
                if *offset == 0. || old == revision {
                    return None;
                }
                self.visible(*offset, f32::MAX).next()
            });
            let ids = data.pages[self.first..=page]
                .iter()
                .flatten()
                .copied()
                .collect::<Vec<_>>();
            (self.cards, self.total) = layout(data, viewport, width, &ids);
            if let Some((id, before)) = anchor
                && let Some((_, after)) = self.cards.iter().find(|(key, _)| *key == id)
            {
                *offset += after.top() - before.top();
            }
            self.bottoms.clear();
            let mut bottom = 0f32;
            for (_, rect) in &self.cards {
                bottom = bottom.max(rect.bottom());
                self.bottoms.push(bottom);
            }
            self.key = Some(key);
        }
        self.total
    }

    pub fn visible(&self, from: f32, to: f32) -> impl Iterator<Item = (CardId, Rect)> + '_ {
        let start = self.bottoms.partition_point(|y| *y < from);
        self.cards[start..]
            .iter()
            .copied()
            .take_while(move |(_, r)| r.top() <= to)
            .filter(move |(_, r)| r.bottom() >= from)
    }
}
