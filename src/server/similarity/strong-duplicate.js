// 第二级强同图复核（在第一级 similarity/ + pair.node 粗筛之上运行）：
// 区分「跨站重压/缩放/微移同图」与「表情/腮红/文字气泡/局部改动/裁剪差分」。
// 128×128 RGB 像素核走 Rust N-API（native/strong.node），实测较纯 JS 提速 > 25×。
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { cacheImageComputation } from '../image/content-cache.js';
import { decodeImage } from '../image/format.js';

const compareStrongNative = createRequire(import.meta.url)('./native/strong.node');
const SIZE = 128;

export const STRONG_DUP_CONSTANTS = Object.freeze({
  size: SIZE,
  maxAspectRatioDiff: 0.025,
  maxGlobalTolRgb: 5.5,
  maxTileTolRgb: 11.5,
  maxTileChroma: 9.5,
  maxTileOutlierRate: 0.19,
  minMeanTileSsim: 0.92,
  minTileSsim: 0.65,
});

// @state-holder strong-dup-rgb — bounded content-addressed 128x128 RGB extraction cache.
const extractRgb = cacheImageComputation(async (bytes) => {
  const { input: source } = await decodeImage(bytes);
  const meta = await sharp(source).rotate().metadata();
  const rgb = await sharp(source)
    .rotate()
    .removeAlpha()
    .resize(SIZE, SIZE, { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer();
  return { rgb, width: meta.width ?? 0, height: meta.height ?? 0 };
});

function compareRgb(rgbA, rgbB) {
  const out = new Float64Array(8);
  compareStrongNative(rgbA, rgbB, out);
  return {
    globalTolRgb: out[2],
    meanTileSsim: out[3],
    minTileSsim: out[4],
    maxTileTolRgb: out[5],
    maxTileChroma: out[6],
    maxTileOutlierRate: out[7],
  };
}

// 纯 JS 对照核（供单测核验数值一致性与 Rust 加速比基准）。
export function strongMetricsJsReference(a, b) {
  const N = SIZE;
  const yA = new Uint8Array(N * N);
  const yB = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i += 1) {
    const k = i * 3;
    yA[i] = (77 * a[k] + 150 * a[k + 1] + 29 * a[k + 2]) >> 8;
    yB[i] = (77 * b[k] + 150 * b[k + 1] + 29 * b[k + 2]) >> 8;
  }
  const shifts = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  let bestDx = 0;
  let bestDy = 0;
  let bestMae = Infinity;
  for (const [dx, dy] of shifts) {
    let sum = 0;
    for (let y = 1; y < N - 1; y += 1) {
      const rA = y * N;
      const rB = (y + dy) * N + dx;
      for (let x = 1; x < N - 1; x += 1) sum += Math.abs(yA[rA + x] - yB[rB + x]);
    }
    if (sum < bestMae) {
      bestMae = sum;
      bestDx = dx;
      bestDy = dy;
      if (sum === 0) break;
    }
  }
  const tolRgb = new Uint16Array(N * N);
  const tolCh = new Uint16Array(N * N);
  let globalSum = 0;
  for (let y = 2; y < N - 2; y += 1) {
    const by0 = y + bestDy;
    for (let x = 2; x < N - 2; x += 1) {
      const bx0 = x + bestDx;
      const ia = (y * N + x) * 3;
      const rA = a[ia], gA = a[ia + 1], bA = a[ia + 2];
      let dAB = 9999, cAB = 0;
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const j = ((by0 + oy) * N + (bx0 + ox)) * 3;
          const d = Math.abs(rA - b[j]) + Math.abs(gA - b[j + 1]) + Math.abs(bA - b[j + 2]);
          if (d < dAB) {
            dAB = d;
            cAB = Math.abs((rA - gA) - (b[j] - b[j + 1])) + Math.abs((bA - gA) - (b[j + 2] - b[j + 1]));
          }
        }
      }
      const ib = (by0 * N + bx0) * 3;
      const rB = b[ib], gB = b[ib + 1], bB = b[ib + 2];
      let dBA = 9999, cBA = 0;
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const j = ((y + oy) * N + (x + ox)) * 3;
          const d = Math.abs(rB - a[j]) + Math.abs(gB - a[j + 1]) + Math.abs(bB - a[j + 2]);
          if (d < dBA) {
            dBA = d;
            cBA = Math.abs((rB - gB) - (a[j] - a[j + 1])) + Math.abs((bB - gB) - (a[j + 2] - a[j + 1]));
          }
        }
      }
      const pos = y * N + x;
      const sym = dAB > dBA ? dAB : dBA;
      tolRgb[pos] = sym;
      tolCh[pos] = cAB > cBA ? cAB : cBA;
      globalSum += sym;
    }
  }
  const C1 = 6.5025, C2 = 58.5225;
  let minSsim = 1, sumSsim = 0, tiles = 0, maxTol = 0, maxCh = 0, maxOut = 0;
  for (let ty = 2; ty <= N - 18; ty += 8) {
    for (let tx = 2; tx <= N - 18; tx += 8) {
      let sA = 0, sB = 0, sA2 = 0, sB2 = 0, sAB = 0, tTol = 0, tCh = 0, out = 0;
      for (let y = ty; y < ty + 16; y += 1) {
        const ra = y * N;
        const rb = (y + bestDy) * N + bestDx;
        for (let x = tx; x < tx + 16; x += 1) {
          const pA = yA[ra + x], pB = yB[rb + x];
          sA += pA; sB += pB; sA2 += pA * pA; sB2 += pB * pB; sAB += pA * pB;
          const tr = tolRgb[ra + x];
          tTol += tr;
          tCh += tolCh[ra + x];
          if (tr > 48) out += 1;
        }
      }
      const mA = sA / 256, mB = sB / 256;
      const vA = Math.max(0, sA2 / 256 - mA * mA), vB = Math.max(0, sB2 / 256 - mB * mB);
      const cov = sAB / 256 - mA * mB;
      const ssim = ((2 * mA * mB + C1) * (2 * cov + C2)) / ((mA * mA + mB * mB + C1) * (vA + vB + C2));
      if (ssim < minSsim) minSsim = ssim;
      sumSsim += ssim;
      tiles += 1;
      if (tTol > maxTol) maxTol = tTol;
      if (tCh > maxCh) maxCh = tCh;
      if (out > maxOut) maxOut = out;
    }
  }
  return {
    globalTolRgb: globalSum / ((N - 4) * (N - 4) * 3),
    meanTileSsim: sumSsim / tiles,
    minTileSsim: minSsim,
    maxTileTolRgb: maxTol / (256 * 3),
    maxTileChroma: maxCh / (256 * 2),
    maxTileOutlierRate: maxOut / 256,
  };
}

export function decideStrongDuplicate(metrics) {
  const C = STRONG_DUP_CONSTANTS;
  const strong =
    metrics.aspectRatioDiff <= C.maxAspectRatioDiff &&
    metrics.globalTolRgb <= C.maxGlobalTolRgb &&
    metrics.maxTileTolRgb <= C.maxTileTolRgb &&
    metrics.maxTileChroma <= C.maxTileChroma &&
    metrics.maxTileOutlierRate <= C.maxTileOutlierRate &&
    metrics.meanTileSsim >= C.minMeanTileSsim &&
    metrics.minTileSsim >= C.minTileSsim;
  const penalty =
    metrics.globalTolRgb / C.maxGlobalTolRgb * 0.25 +
    metrics.maxTileTolRgb / C.maxTileTolRgb * 0.35 +
    metrics.maxTileChroma / C.maxTileChroma * 0.20 +
    metrics.maxTileOutlierRate / C.maxTileOutlierRate * 0.20;
  const score = Math.max(0, Math.min(1, 1 - penalty * 0.5)) * Math.max(0, metrics.meanTileSsim);
  return { strong, score: Number(score.toFixed(4)) };
}

export async function verifyStrongDuplicate(bytesA, bytesB) {
  const [a, b] = await Promise.all([extractRgb(bytesA), extractRgb(bytesB)]);
  if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) {
    const metrics = {
      aspectRatioDiff: 1, globalTolRgb: 255, meanTileSsim: 0, minTileSsim: 0,
      maxTileTolRgb: 255, maxTileChroma: 510, maxTileOutlierRate: 1,
    };
    return { strong: false, score: 0, metrics };
  }
  const rA = a.width / a.height;
  const rB = b.width / b.height;
  const aspectRatioDiff = Math.abs(rA - rB) / Math.max(rA, rB);
  if (aspectRatioDiff > STRONG_DUP_CONSTANTS.maxAspectRatioDiff) {
    const metrics = {
      aspectRatioDiff, globalTolRgb: 255, meanTileSsim: 0, minTileSsim: 0,
      maxTileTolRgb: 255, maxTileChroma: 510, maxTileOutlierRate: 1,
    };
    return { strong: false, score: 0, metrics };
  }
  const raw = compareRgb(a.rgb, b.rgb);
  const metrics = { aspectRatioDiff, ...raw };
  const { strong, score } = decideStrongDuplicate(metrics);
  return { strong, score, metrics };
}

verifyStrongDuplicate.compareRgb = compareRgb;
