import sharp from 'sharp';
import { pathToFileURL } from 'node:url';
const root = pathToFileURL('D:/program files/tools/codeg-YDP/src/server/similarity/comparator.js').href;
const { metricsOfPair, comparePair } = await import(root);
async function noisePng(seed) {
  const raw = Buffer.alloc(48 * 48 * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 43 + i * 67) % 251;
  return sharp(raw, { raw: { width: 48, height: 48, channels: 3 } }).png().toBuffer();
}
const covers = {};
for (const seed of [1, 2, 3, 4]) covers[seed] = await noisePng(seed);
const ids = [1, 2, 3, 4];
for (const a of ids) for (const b of ids) {
  if (a >= b) continue;
  const metrics = await metricsOfPair(covers[a], covers[b]);
  console.log(`${a}-${b}`, comparePair(metrics));
}
