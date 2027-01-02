import { createRequire } from 'node:module';
import sharp from 'sharp';
import { decodeImage } from './format.js';

const raster = createRequire(import.meta.url)('../similarity/native/raster.node');
const quality = 82;
// Use the same Math.cos rounding as the GM-085 reference, once per isolate.
const cosine = Float64Array.from({ length: 256 }, (_, i) =>
  Math.cos(((2 * (i >> 3) + 1) * (i % 8) * Math.PI) / 64));

function render({ input, meta }, edge) {
  return raster(input, meta.codec, meta.width, meta.height, edge, edge ? quality : cosine);
}

export async function resizeCover(image, edge) {
  const bytes = image.meta.codec
    ? await render(image, edge)
    : await sharp(image.input).rotate()
      .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality }).toBuffer();
  return { bytes, contentType: 'image/webp' };
}

// Profile conversion, premultiplied alpha and high bit depths need the colour-managed pipeline.
async function colourManagedSamples(input) {
  const sample = (image, x, y) => image.resize(x, y, { kernel: 'lanczos3' }).raw().toBuffer();
  const grey = await sample(sharp(input).grayscale(), 32, 32);
  const gradient = await sample(sharp(input).grayscale(), 17, 16);
  const colors = await sample(sharp(input).removeAlpha(), 16, 16);
  return raster(Buffer.concat([grey, gradient, colors]), 0, 32, 32, 0, cosine);
}

export async function computeFingerprint(bytes) {
  const image = await decodeImage(bytes, { raster: true });
  const out = image.meta.codec ? await render(image, 0) : await colourManagedSamples(image.input);
  return { data: out.subarray(0, 2072), mean: out.readDoubleLE(2072), variance: out.readDoubleLE(2080) };
}
