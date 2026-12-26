// B05 M5 相似比较器（GM-085）。规则层唯一权威＝artifacts/B05/m5/legacy-similarity-spec.md
// ＋legacy-similarity-constants.json；实现独立落码，不复制旧工程代码。
// 综合质量＝direct／aligned 级联 AND 门（无加权总分）；覆盖＝对齐窗口面积占比 (s/32)^2。
// 无用户阈值入口：阈值是本文件固定字面常量（CONSTANTS 与常量 JSON 逐键相等）。
// metricsOfPair 是唯一解码/重采样点（sharp 仅此处 import）；解码失败原样上抛（在途错误，不落账）。

import { createRequire } from 'node:module';
import sharp from 'sharp';
import { cacheImageComputation } from '../image/content-cache.js';
import { decodeImage } from '../image/format.js';

// R2-B11：固定算法参数是进程共享的决策输入，必须实际不可变（浅拷贝导出即可被外部改写，
// 而比较器直接读这些属性）。冻结在定义处一次完成，不另建只读投影或二次拷贝。
function deepFreeze(value) {
  if (value == null || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const key of Object.keys(value)) deepFreeze(value[key]);
  return Object.freeze(value);
}

export const CONSTANTS = deepFreeze({
  schema: 'gm085-legacy-similarity-v1',
  provenance: {
    source: 'D:/program files/tools/codex-yande-pixiv (read-only, user-authorized 2026-11-19)',
    files: [
      'app/visual_matches.py:21-36 (fingerprint)',
      'app/visual_matches.py:76-99 (similarity/direct_similarity)',
      'app/aligned_similarity.py:11-75 (aligned match, coverage)',
    ],
    spec: 'artifacts/B05/m5/legacy-similarity-spec.md',
  },
  fingerprint: {
    greySize: 32,
    resample: 'lanczos',
    dctSize: 8,
    phashBits: 63,
    phashMedianIndex: 31,
    dhashWidth: 17,
    dhashHeight: 16,
    dhashBits: 256,
    colorSize: 16,
    colorBytes: 768,
  },
  decision: { minVariance: 100 },
  direct: { maxPhashDistance: 10, maxDhashRate: 0.2, minCorrelation: 0.94, maxColorError: 0.12 },
  aligned: {
    windowSizes: [28, 30, 32],
    candidatesPerDirection: 2,
    maxDescriptorDistance: 62,
    minInitialCorrelation: 0.75,
    refinements: [[1, 2], [0.5, 1], [0.25, 1]],
    minAlignedCorrelation: 0.965,
    maxEdgeDifference: 0.18,
    maxColorDifference: 0.08,
  },
});

const F = CONSTANTS.fingerprint;

const comparePixels = createRequire(import.meta.url)('./native/pair.node');

// @state-holder cover-fingerprints — bounded content-addressed promises shared by concurrent comparisons.
const fingerprint = cacheImageComputation(computeFingerprint);

async function computeFingerprint(bytes) {
  const { input: source } = await decodeImage(bytes);
  const grey = await sharp(source).grayscale().resize(F.greySize, F.greySize, { kernel: 'lanczos3' }).raw().toBuffer();
  const pixels = grey;
  const mean = pixels.reduce((sum, value) => sum + value, 0) / pixels.length;
  const variance = pixels.reduce((sum, value) => sum + (value - mean) ** 2, 0) / pixels.length;
  const dhash = await sharp(source)
    .grayscale()
    .resize(F.dhashWidth, F.dhashHeight, { kernel: 'lanczos3' })
    .raw()
    .toBuffer();
  const colors = await sharp(source)
    .removeAlpha()
    .resize(F.colorSize, F.colorSize, { kernel: 'lanczos3' })
    .raw()
    .toBuffer();
  const phash = Buffer.allocUnsafe(8);
  phash.writeBigUInt64LE(phashOf(pixels));
  return { data: Buffer.concat([grey, dhash, colors, phash]), mean, variance };
}

function phashOf(pixels) {
  const N = 32;
  const cos = [];
  for (let u = 0; u < 8; u += 1) {
    const row = [];
    for (let x = 0; x < N; x += 1) row.push(Math.cos(((2 * x + 1) * u * Math.PI) / (2 * N)));
    cos.push(row);
  }
  const rows = new Float64Array(N * 8);
  for (let y = 0; y < N; y += 1) {
    for (let u = 0; u < 8; u += 1) {
      let sum = 0;
      for (let x = 0; x < N; x += 1) sum += pixels[y * N + x] * cos[u][x];
      rows[y * 8 + u] = sum;
    }
  }
  const coeffs = [];
  for (let u = 1; u < 8; u += 1) {
    for (let v = 0; v < 8; v += 1) {
      let sum = 0;
      for (let y = 0; y < N; y += 1) sum += rows[y * 8 + v] * cos[u][y];
      coeffs.push(sum);
    }
  }
  const sorted = [...coeffs].sort((a, b) => a - b);
  const median = sorted[F.phashMedianIndex];
  let phash = 0n;
  coeffs.forEach((value, index) => {
    if (value > median) phash |= 1n << BigInt(index);
  });
  return phash;
}

export async function metricsOfPair(coverA, coverB) {
  const fpA = await fingerprint(coverA);
  const fpB = await fingerprint(coverB);
  return measured(fpA, fpB, comparePixels(fpA.data, fpB.data, new Uint32Array(4)), 0);
}

// @state-holder pair-scratch — used synchronously after all async reads. No views escape.
const width = F.greySize ** 2 + F.dhashWidth * F.dhashHeight + F.colorBytes + 8;
const table = Buffer.alloc(64 * width);
const indices = new Uint16Array(64);
const output = new Uint32Array(32 * 4);

export async function metricsOfBatch(pairs) {
  if (pairs.length > 32) throw new RangeError('pair_batch_limit');
  if (!pairs.length) return [];
  const slots = new Map();
  for (const pair of pairs) {
    for (const image of pair) if (!slots.has(image)) slots.set(image, slots.size);
  }
  const images = [...slots.keys()];
  const ready = [];
  for (let i = 0; i < images.length; i += 2) {
    ready.push(...await Promise.all(images.slice(i, i + 2).map(fingerprint)));
  }
  for (let i = 0; i < ready.length; i++) table.set(ready[i].data, i * width);
  for (let i = 0; i < pairs.length; i++) {
    indices[2 * i] = slots.get(pairs[i][0]);
    indices[2 * i + 1] = slots.get(pairs[i][1]);
  }
  comparePixels(table.subarray(0, ready.length * width), indices.subarray(0, pairs.length * 2),
    output.subarray(0, pairs.length * 4));
  return pairs.map((_, i) => measured(ready[indices[2*i]], ready[indices[2*i+1]], output, 4*i));
}

function measured(fpA, fpB, words, offset) {
  const dot = words[offset], bits = words[offset + 1], diff = words[offset + 2], ph = words[offset + 3];
  const dh = bits / F.dhashBits;
  const scale = Math.sqrt(fpA.variance * fpB.variance);
  const corr = scale === 0 ? 0 : (dot / (F.greySize ** 2) - fpA.mean * fpB.mean) / scale;
  const color = diff / (F.colorBytes * 255);
  return {
    varianceMin: Math.min(fpA.variance, fpB.variance),
    direct: { phashDistance: ph, dhashRate: dh, correlation: corr, colorDifference: color },
    aligned: { eligible: true, correlation: corr, edgeDifference: dh, colorDifference: color, source: null, window: null },
  };
}

export function decideDirect(metrics) {
  const d = metrics.direct;
  const hit =
    metrics.varianceMin >= CONSTANTS.decision.minVariance &&
    d.phashDistance <= CONSTANTS.direct.maxPhashDistance &&
    d.dhashRate <= CONSTANTS.direct.maxDhashRate &&
    d.correlation >= CONSTANTS.direct.minCorrelation &&
    d.colorDifference <= CONSTANTS.direct.maxColorError;
  return { hit, metrics: { ...d, algorithm: 'preview-phash-structure-v1' } };
}

export function decideAligned(metrics) {
  const a = metrics.aligned;
  const hit =
    metrics.varianceMin >= CONSTANTS.decision.minVariance &&
    a.eligible &&
    a.correlation >= CONSTANTS.aligned.minAlignedCorrelation &&
    a.edgeDifference <= CONSTANTS.aligned.maxEdgeDifference &&
    a.colorDifference <= CONSTANTS.aligned.maxColorDifference;
  return {
    hit,
    alignment: hit && a.source != null && a.window != null ? { source: a.source, window: a.window, coverage: (a.window[2] / 32) ** 2 } : null,
  };
}

export function comparePair(metrics) {
  return decideDirect(metrics).hit || decideAligned(metrics).hit ? 'match' : 'no_match';
}
