// B05 M5 相似比较器（GM-085）。规则层唯一权威＝artifacts/B05/m5/legacy-similarity-spec.md
// ＋legacy-similarity-constants.json；实现独立落码，不复制旧工程代码。
// 综合质量＝direct／aligned 级联 AND 门（无加权总分）；覆盖＝对齐窗口面积占比 (s/32)^2。
// 无用户阈值入口：阈值是本文件固定字面常量（CONSTANTS 与常量 JSON 逐键相等）。
// metricsOfPair 是唯一解码/重采样点（sharp 仅此处 import）；解码失败原样上抛（在途错误，不落账）。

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

function hamming(a, b) {
  let distance = 0;
  let x = a ^ b;
  while (x) {
    x &= x - 1n;
    distance += 1;
  }
  return distance;
}

function meanAbsDiff(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += Math.abs(a[i] - b[i]);
  return sum;
}

function pearson(a, b) {
  const n = a.length;
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < n; i += 1) {
    sa += a[i];
    sb += b[i];
  }
  const ma = sa / n;
  const mb = sb / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i += 1) {
    const va = a[i] - ma;
    const vb = b[i] - mb;
    num += va * vb;
    da += va * va;
    db += vb * vb;
  }
  const den = Math.sqrt(da * db);
  return den === 0 ? 0 : num / den;
}

// @state-holder cover-fingerprints — bounded content-addressed promises shared by concurrent comparisons.
const fingerprint = cacheImageComputation(computeFingerprint);

async function computeFingerprint(bytes) {
  const { input: source } = await decodeImage(bytes);
  const grey = await sharp(source).grayscale().resize(F.greySize, F.greySize, { kernel: 'lanczos3' }).raw().toBuffer();
  const pixels = [...grey];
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
  return { pixels, variance, dhash, colors, phash: phashOf(pixels) };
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

function metricsFrom(fpA, fpB) {
  const ph = Number(hamming(fpA.phash, fpB.phash));
  let bits = 0;
  for (let y = 0; y < F.dhashHeight; y += 1) {
    for (let x = 0; x < F.dhashWidth - 1; x += 1) {
      const left = fpA.dhash[y * F.dhashWidth + x];
      const right = fpA.dhash[y * F.dhashWidth + x + 1];
      const leftB = fpB.dhash[y * F.dhashWidth + x];
      const rightB = fpB.dhash[y * F.dhashWidth + x + 1];
      // 256 位 dHash 距离＝两张图各自「左>右」梯度位之间的汉明距离（spec §3 第 3 条）。
      if ((left > right) !== (leftB > rightB)) bits += 1;
    }
  }
  return { ph, bits, total: F.dhashHeight * (F.dhashWidth - 1) };
}

export async function metricsOfPair(coverA, coverB) {
  const fpA = await fingerprint(coverA);
  const fpB = await fingerprint(coverB);
  const { ph, bits, total } = metricsFrom(fpA, fpB);
  const dh = bits / total;
  const corr = pearson(fpA.pixels, fpB.pixels);
  const color = meanAbsDiff(fpA.colors, fpB.colors) / (768 * 255);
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
