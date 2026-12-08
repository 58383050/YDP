// 静态 JXL 测试夹具（80）：编码与解码用同一可执行程序，文档支持的 R275_JXL_DECODER 显式路径
// 在 PATH 受限时同样可用。生产只导出准入与转换（jxl-decoder.js），夹具由测试自行生成。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

export function jxlEncoderAvailable(command) {
  const probe = spawnSync(command, ['-hide_banner', '-encoders'], { encoding: 'utf8' });
  return probe.status === 0 && /libjxl/.test(probe.stdout ?? '');
}

export async function makeNoise(width, height, format, seed = 3) {
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (seed * 29 + i * 71) % 251;
  const img = sharp(raw, { raw: { width, height, channels: 3 } });
  if (format === 'jpeg') return img.jpeg({ quality: 85 }).toBuffer();
  if (format === 'png') return img.png().toBuffer();
  if (format === 'webp') return img.webp({ quality: 85 }).toBuffer();
  return img.avif({ quality: 55 }).toBuffer();
}

export async function makeRealJxl(t, width, height, seed = 5, command = 'ffmpeg') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jxl-80-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const pngPath = path.join(dir, 'source.png');
  const jxlPath = path.join(dir, 'source.jxl');
  await sharp(await makeNoise(width, height, 'png', seed)).toFile(pngPath);
  const encoded = spawnSync(command, [
    '-v', 'error', '-y', '-i', pngPath, '-frames:v', '1', '-c:v', 'libjxl', jxlPath,
  ], { encoding: 'utf8' });
  assert.equal(encoded.status, 0, encoded.stderr);
  return fs.readFileSync(jxlPath);
}

export async function makeGradientJxl(t, width, height, command = 'ffmpeg') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jxl-grad-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const pngPath = path.join(dir, 'gradient.png');
  const jxlPath = path.join(dir, 'gradient.jxl');
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 3;
      raw[at] = Math.floor((x * 255) / width);
      raw[at + 1] = Math.floor((y * 255) / height);
      raw[at + 2] = Math.floor(((x + y) * 255) / (width + height));
    }
  }
  await sharp(raw, { raw: { width, height, channels: 3 } }).png().toFile(pngPath);
  const encoded = spawnSync(command, [
    '-v', 'error', '-y', '-i', pngPath, '-frames:v', '1', '-c:v', 'libjxl', jxlPath,
  ], { encoding: 'utf8' });
  assert.equal(encoded.status, 0, encoded.stderr);
  return fs.readFileSync(jxlPath);
}
