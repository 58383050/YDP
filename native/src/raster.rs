//! egui mesh painter for the gallery. BGRA surfaces go straight to a Win32 DIB.
//! Scale each texture once per physical size, then copy only the clipped rows.
use crate::Result;
use eframe::egui::{
    self, Color32, ImageData, TextureId,
    epaint::{Mesh, Primitive, Vertex},
};
use fast_image_resize::{FilterType, PixelType, ResizeAlg, ResizeOptions, Resizer, images::Image};
use std::{collections::HashMap, sync::Arc};

// Match the native media limit. This CPU renderer does not inherit a browser's
// conservative default texture size.
pub const MAX_SIDE: usize = 8192;

struct Tile {
    source: Arc<egui::ColorImage>,
    visible: bool,
    size: [usize; 2],
    rotation: u8,
    inset: Vec<usize>,
    pixels: Vec<u8>,
}

// @state-holder One backing store per gallery window. Only paint updates the
// atlas and tiles. Texture frees from egui evict both source and scaled copies.
#[derive(Default)]
pub struct Raster {
    atlas: Vec<u8>,
    stride: usize,
    tiles: HashMap<TextureId, Tile>,
}

fn bounds(r: egui::Rect, scale: f32, w: usize, h: usize) -> [usize; 4] {
    let x = |v: f32| ((v * scale).round() as usize).min(w);
    let y = |v: f32| ((v * scale).round() as usize).min(h);
    [x(r.left()), y(r.top()), x(r.right()), y(r.bottom())]
}

impl Raster {
    pub fn paint(
        &mut self,
        ctx: &egui::Context,
        out: egui::FullOutput,
        pixels: &mut [u8],
        w: usize,
        h: usize,
    ) -> Result<()> {
        debug_assert_eq!(pixels.len(), w * h * 4);
        for (id, delta) in out.textures_delta.set {
            match delta.image {
                ImageData::Font(font) => {
                    let [x, y] = delta.pos.unwrap_or([0, 0]);
                    if delta.pos.is_none() {
                        self.stride = font.width();
                        self.atlas.resize(font.pixels.len(), 0);
                    }
                    let mut alphas = font.srgba_pixels(None);
                    for row in y..y + font.height() {
                        let i = row * self.stride + x;
                        for p in &mut self.atlas[i..i + font.width()] {
                            *p = alphas.next().unwrap().a();
                        }
                    }
                }
                ImageData::Color(source) => {
                    self.tiles.insert(
                        id,
                        Tile {
                            source,
                            visible: false,
                            size: [0; 2],
                            rotation: 0,
                            inset: Vec::new(),
                            pixels: vec![],
                        },
                    );
                }
            }
        }
        let scale = out.pixels_per_point;
        for tile in self.tiles.values_mut() {
            tile.visible = false;
        }
        for draw in ctx.tessellate(out.shapes, scale) {
            let Primitive::Mesh(mesh) = draw.primitive else {
                return Err("unsupported callback".into());
            };
            let clip = bounds(draw.clip_rect, scale, w, h);
            if mesh.texture_id == TextureId::default() {
                self.controls(pixels, &mesh, clip, scale, w);
            } else {
                let tile = self.tiles.get_mut(&mesh.texture_id).ok_or("missing tile")?;
                let rect = mesh.calc_bounds();
                let x = (rect.left() * scale).round() as i32;
                let y = (rect.top() * scale).round() as i32;
                let width = (rect.width() * scale).round() as usize;
                let height = (rect.height() * scale).round() as usize;
                let left = clip[0].max(x.max(0) as usize);
                let right = clip[2].min((x + width as i32).max(0) as usize);
                let top = clip[1].max(y.max(0) as usize);
                let bottom = clip[3].min((y + height as i32).max(0) as usize);
                if right <= left || bottom <= top {
                    continue;
                }
                tile.visible = true;
                let origin = mesh
                    .vertices
                    .iter()
                    .min_by(|a, b| (a.pos.x + a.pos.y).total_cmp(&(b.pos.x + b.pos.y)))
                    .unwrap()
                    .uv;
                let rotation = match (origin.x > 0.5, origin.y > 0.5) {
                    (false, false) => 0,
                    (false, true) => 1,
                    (true, true) => 2,
                    (true, false) => 3,
                };
                if tile.size != [width, height] || tile.rotation != rotation {
                    let src = &tile.source;
                    let raw =
                        image::RgbaImage::from_fn(src.width() as _, src.height() as _, |i, j| {
                            let c = src[(i as usize, j as usize)];
                            let bg = ((255 - c.a()) as u16 * 27 / 255) as u8;
                            image::Rgba([c.b() + bg, c.g() + bg, c.r() + bg, 255])
                        });
                    let raw = match rotation {
                        1 => image::imageops::rotate90(&raw),
                        2 => image::imageops::rotate180(&raw),
                        3 => image::imageops::rotate270(&raw),
                        _ => raw,
                    };
                    let format = PixelType::U8x4;
                    let input =
                        Image::from_vec_u8(raw.width(), raw.height(), raw.into_raw(), format)?;
                    let mut output = Image::new(width as _, height as _, format);
                    let options = ResizeOptions::new()
                        .resize_alg(ResizeAlg::Convolution(FilterType::Bilinear))
                        .fit_into_destination(None)
                        .use_alpha(false);
                    Resizer::new().resize(&input, &mut output, &options)?;
                    tile.pixels = output.into_vec();
                    tile.size = [width, height];
                    tile.rotation = rotation;
                    let radius =
                        (crate::waterfall::RADIUS * scale).min(width.min(height) as f32 * 0.5);
                    tile.inset.clear();
                    for y in 0..height {
                        let edge = y.min(height - 1 - y) as f32 + 0.5;
                        let x = if edge < radius {
                            (radius - (edge * (2. * radius - edge)).sqrt()).round() as usize
                        } else {
                            0
                        };
                        tile.inset.push(x);
                    }
                }
                for row in top..bottom {
                    // A rectangular blit would fill the rounded corners. Clip
                    // the span using distance to the nearest horizontal edge.
                    let local = (row as i32 - y) as usize;
                    let inset = tile.inset[local] as i32;
                    let left = left.max((x + inset).max(0) as usize);
                    let right = right.min((x + width as i32 - inset).max(0) as usize);
                    if left >= right {
                        continue;
                    }
                    let from = (local * width + (left as i32 - x) as usize) * 4;
                    let to = (row * w + left) * 4;
                    let n = (right - left) * 4;
                    pixels[to..to + n].copy_from_slice(&tile.pixels[from..from + n]);
                }
            }
        }
        for id in out.textures_delta.free {
            self.tiles.remove(&id);
        }
        Ok(())
    }

    pub fn idle(&mut self) {
        for tile in self.tiles.values_mut().filter(|t| !t.visible) {
            tile.size = [0; 2];
            tile.pixels = vec![];
            tile.inset = vec![];
        }
    }

    fn controls(&self, pixels: &mut [u8], mesh: &Mesh, clip: [usize; 4], scale: f32, w: usize) {
        for tri in mesh.indices.chunks_exact(3) {
            let v = |i: usize| mesh.vertices[tri[i] as usize];
            let [a, b, c] = [v(0), v(1), v(2)];
            let p = |v: Vertex| v.pos.to_vec2() * scale;
            let origin = p(a);
            let u = p(b) - origin;
            let v = p(c) - origin;
            let det = u.x * v.y - v.x * u.y;
            if det.abs() < 0.0001 {
                continue;
            }
            let min = origin.min(p(b)).min(p(c));
            let max = origin.max(p(b)).max(p(c));
            let left = clip[0].max(min.x as usize);
            let right = clip[2].min(max.x.ceil() as usize);
            let solid = a.color == b.color
                && a.color == c.color
                && a.color.a() == 255
                && a.uv == egui::Pos2::ZERO
                && b.uv == a.uv
                && c.uv == a.uv;
            let color = [a.color.b(), a.color.g(), a.color.r(), 255];
            let uv = |v: Vertex| {
                egui::vec2(
                    v.uv.x * self.stride as f32,
                    v.uv.y * (self.atlas.len() / self.stride) as f32,
                )
            };
            let base = uv(a);
            let du = uv(b) - base;
            let dv = uv(c) - base;
            let xstep = egui::vec2(v.y, -u.y) / det;
            let ystep = egui::vec2(-v.x, u.x) / det;
            for y in clip[1].max(min.y as usize)..clip[3].min(max.y.ceil() as usize) {
                let start = ystep * (y as f32 + 0.5 - origin.y) + xstep * (0.5 - origin.x);
                // Intersect the three linear half-planes with this scanline.
                let mut lo = left;
                let mut hi = right;
                for (offset, slope) in [
                    (start.x, xstep.x),
                    (start.y, xstep.y),
                    (1. - start.x - start.y, -xstep.x - xstep.y),
                ] {
                    if slope > 0. {
                        lo = lo.max((-offset / slope).ceil() as usize)
                    } else if slope < 0. {
                        hi = hi.min((-offset / slope).ceil() as usize)
                    } else if offset < 0. {
                        hi = 0;
                    }
                }
                if lo >= hi {
                    continue;
                }
                let row = &mut pixels[(y * w + lo) * 4..(y * w + hi) * 4];
                if solid {
                    if color[0] == color[1] && color[1] == color[2] {
                        row.fill(color[0])
                    } else {
                        for pixel in row.chunks_exact_mut(4) {
                            pixel.copy_from_slice(&color)
                        }
                    }
                    continue;
                }
                for (x, dst) in (lo..hi).zip(row.chunks_exact_mut(4)) {
                    let t = start + xstep * x as f32;
                    let q = base + du * t.x + dv * t.y;
                    let alpha = self.atlas
                        [(q.y as usize * self.stride + q.x as usize).min(self.atlas.len() - 1)]
                        as f32
                        / 255.;
                    let mix = |f: fn(&Color32) -> u8| {
                        let i = f(&a.color) as f32;
                        (i + (f(&b.color) as f32 - i) * t.x + (f(&c.color) as f32 - i) * t.y)
                            * alpha
                    };
                    let inv = 1. - mix(Color32::a) / 255.;
                    for (byte, value) in
                        dst.iter_mut()
                            .zip([mix(Color32::b), mix(Color32::g), mix(Color32::r)])
                    {
                        *byte = (value + *byte as f32 * inv).round() as u8;
                    }
                }
            }
        }
    }
}
