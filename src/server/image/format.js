// 全仓图像格式能力唯一权威（seq 77/80/695/720/798）：
// 统一承载魔数与 ISO-BMFF 嗅探（JPEG/PNG/WebP/GIF/AVIF/JXL/ZIP）、静态与动画分类（含 APNG/动画 JXL）、
// 运行期 sharp 解码器能力探测及统一解码探测（缓冲与流式文件共用同一块/箱结构读取抽象）。
import fs from 'node:fs';
import sharp from 'sharp';
import { decodeJxlToPng } from './jxl-decoder.js';

export const UNDECODABLE = 'download_undecodable';
export const NOT_IMAGE = 'download_not_image';
export const ANIMATABLE_EXCLUDED = 'animatable_excluded';

export const DECODER_UNAVAILABLE = 'decoder_unavailable';

const ANIMATED_TAGS = new Set([
  'animated',
  'animated_png',
  'animated_gif',
  'animated_webp',
  'apng',
  'ugoira',
]);
const ANIMATED_EXTS = new Set(['gif', 'zip', 'mp4', 'webm', 'mov', 'avi', 'mkv', 'm4v', 'swf', 'ogv']);
const STATIC_EXTS = new Set(['jpg', 'jpeg', 'jpe', 'jfif', 'bmp']);

function normalizedExtOf({ fileExt, url } = {}) {
  if (typeof fileExt === 'string' && fileExt.trim() !== '') {
    return fileExt.trim().replace(/^\./, '').toLowerCase();
  }
  if (typeof url === 'string' && url !== '') {
    const pathname = URL.parse(url)?.pathname ?? url.split(/[?#]/, 1)[0];
    const match = /\.([a-z0-9]+)$/i.exec(pathname);
    if (match) return match[1].toLowerCase();
  }
  return '';
}

// 抓取接口元数据动静判定唯一权威：优先消费 illustType、动图标签与原图扩展名。
export function classifyImageMetadata({ url, fileExt, tags, illustType } = {}) {
  if (illustType != null) {
    if (Number(illustType) === 2 || String(illustType).toLowerCase() === 'ugoira') return 'animated';
  }
  const tagList = Array.isArray(tags)
    ? tags
    : (typeof tags === 'string' ? tags.split(/\s+/) : []);
  for (const raw of tagList) {
    if (typeof raw === 'string' && ANIMATED_TAGS.has(raw.trim().toLowerCase())) return 'animated';
  }
  const ext = normalizedExtOf({ fileExt, url });
  if (ANIMATED_EXTS.has(ext)) return 'animated';
  if (STATIC_EXTS.has(ext)) return 'static';
  if (ext === 'png') return 'png';
  return 'unknown';
}

const SHARP_KEY_BY_MIME = Object.freeze({
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'heif',
  'image/jxl': 'jxl',
});

function ascii(bytes, start, length) {
  let out = '';
  for (let i = start; i < start + length && i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function readUInt32BE(bytes, offset) {
  return (
    ((bytes[offset] << 24) >>> 0) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]
  ) >>> 0;
}

function bMatch(bytes, start, ...vals) {
  if (start + vals.length > bytes.length) return false;
  for (let i = 0; i < vals.length; i += 1) {
    if (bytes[start + i] !== vals[i]) return false;
  }
  return true;
}

// 统一只读字节源：内存 Uint8Array 与磁盘文件共用同一结构解析，文件源以 4 KiB 窗按偏移跳读，避免全文件入内存或 64 KiB 截断。
function bufferSource(bytes) {
  const b = bytes ?? new Uint8Array();
  return {
    length: b.length,
    byteAt: (offset) => b[offset],
    read: (offset, count) => {
      if (offset >= b.length || count <= 0) return new Uint8Array();
      return b.subarray(offset, Math.min(offset + count, b.length));
    },
  };
}

function withFileSource(filePath, fn) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const length = fs.fstatSync(fd).size;
    const win = Buffer.allocUnsafe(4096);
    let winStart = 0;
    let winLen = 0;
    const byteAt = (offset) => {
      if (offset < 0 || offset >= length) return undefined;
      if (offset < winStart || offset >= winStart + winLen) {
        winStart = offset;
        winLen = fs.readSync(fd, win, 0, Math.min(win.length, length - offset), offset);
      }
      return winLen > 0 ? win[offset - winStart] : undefined;
    };
    const read = (offset, count) => {
      if (offset < 0 || offset >= length || count <= 0) return Buffer.alloc(0);
      const want = Math.min(count, length - offset);
      if (offset >= winStart && offset + want <= winStart + winLen) {
        return win.subarray(offset - winStart, offset - winStart + want);
      }
      const out = Buffer.allocUnsafe(want);
      const got = fs.readSync(fd, out, 0, want, offset);
      return out.subarray(0, got);
    };
    return fn({ length, byteAt, read });
  } finally {
    fs.closeSync(fd);
  }
}

function isJxlContainer(head) {
  return (
    head.length >= 12 &&
    bMatch(head, 0, 0x00, 0x00, 0x00, 0x0c) &&
    ascii(head, 4, 4) === 'JXL ' &&
    bMatch(head, 8, 0x0d, 0x0a, 0x87, 0x0a)
  );
}

function isoBmffBoxHeader(src, offset) {
  if (offset + 8 > src.length) return null;
  const hdr8 = src.read(offset, 8);
  if (hdr8.length < 8) return null;
  const size32 = readUInt32BE(hdr8, 0);
  const type = ascii(hdr8, 4, 4);
  if (size32 === 1) {
    if (offset + 16 > src.length) return null;
    const ext = src.read(offset + 8, 8);
    if (ext.length < 8) return null;
    const size = readUInt32BE(ext, 0) * 4294967296 + readUInt32BE(ext, 4);
    return size >= 16 ? { type, hdr: 16, size } : null;
  }
  const size = size32 === 0 ? src.length - offset : size32;
  return size >= 8 ? { type, hdr: 8, size } : null;
}

function isoBmffFtypBrands(src) {
  const first = isoBmffBoxHeader(src, 0);
  if (!first || first.type !== 'ftyp' || first.size < 16) return [];
  const box = src.read(0, Math.min(first.size, 256));
  const brands = [];
  if (box.length >= 12) brands.push(ascii(box, 8, 4));
  for (let i = 16; i + 4 <= box.length; i += 4) {
    brands.push(ascii(box, i, 4));
  }
  return brands;
}

function isoBmffHasBox(src, targetType) {
  let offset = 0;
  while (offset + 8 <= src.length) {
    const box = isoBmffBoxHeader(src, offset);
    if (!box) break;
    if (box.type === targetType) return true;
    offset += box.size;
  }
  return false;
}

function sniffSource(src) {
  const head = src.read(0, 12);
  if (head.length >= 8 && bMatch(head, 0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (head.length >= 3 && bMatch(head, 0, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (head.length >= 6 && (ascii(head, 0, 6) === 'GIF87a' || ascii(head, 0, 6) === 'GIF89a')) return 'image/gif';
  if (head.length >= 12 && ascii(head, 0, 4) === 'RIFF' && ascii(head, 8, 4) === 'WEBP') return 'image/webp';
  if ((head.length >= 2 && head[0] === 0xff && head[1] === 0x0a) || isJxlContainer(head)) return 'image/jxl';
  const brands = isoBmffFtypBrands(src);
  if (brands.includes('jxl ')) return 'image/jxl';
  if (brands.includes('avif') || brands.includes('avis')) return 'image/avif';
  if (head.length >= 4 && bMatch(head, 0, 0x50, 0x4b, 0x03, 0x04)) return 'application/zip';
  return 'application/octet-stream';
}

// 按内容字节嗅探图像族（不信任扩展名与 HTTP 声明头）。
export function sniffContentType(bytes) {
  return sniffSource(bufferSource(bytes));
}

function skipSubBlocks(src, start) {
  let i = start;
  while (i < src.length) {
    const size = src.byteAt(i);
    if (size === 0) return i + 1;
    i += size + 1;
  }
  return i;
}

// GIF 图像描述符计数（0x2C 块）：>1 即动态 GIF（静态 GIF 仅 1 个描述符）。
function gifFrameCount(src) {
  let i = 13;
  if (src.length < i) return 0;
  const flags = src.byteAt(10);
  if (flags & 0x80) i += 3 * 2 ** ((flags & 0x07) + 1);
  let frames = 0;
  while (i < src.length) {
    const block = src.byteAt(i);
    if (block === 0x3b) break;
    if (block === 0x21) {
      i = skipSubBlocks(src, i + 2);
      continue;
    }
    if (block === 0x2c) {
      frames += 1;
      if (frames > 1) return frames;
      if (i + 10 > src.length) break;
      const localFlags = src.byteAt(i + 9);
      i += 10;
      if (localFlags & 0x80) i += 3 * 2 ** ((localFlags & 0x07) + 1);
      i = skipSubBlocks(src, i + 1);
      continue;
    }
    break;
  }
  return frames;
}

// APNG 在 IDAT 前声明 acTL。完整解码还须逐块跳到完整的空 IEND，不能以解码器统计成功代替。
function pngIsAnimated(src, full) {
  let offset = 8;
  while (offset + 12 <= src.length) {
    const hdr = src.read(offset, 8);
    if (hdr.length < 8) break;
    const len = readUInt32BE(hdr, 0);
    const type = ascii(hdr, 4, 4);
    if (type === 'acTL') return true;
    if (!full && type === 'IDAT') return false;
    if (type === 'IEND' && len === 0) return false;
    const next = offset + 12 + len;
    if (len > 0x7fffffff || next > src.length) break;
    offset = next;
  }
  if (full) throw undecodable('download_integrity_rejected');
  return false;
}

// WebP 动画判定：RIFF 载荷内出现 ANIM／ANMF 块即动态。
function webpIsAnimated(src) {
  let i = 12;
  while (i + 8 <= src.length) {
    const hdr = src.read(i, 8);
    if (hdr.length < 8) break;
    const id = ascii(hdr, 0, 4);
    if (id === 'ANIM' || id === 'ANMF') return true;
    const size = hdr[4] | (hdr[5] << 8) | (hdr[6] << 16) | (hdr[7] << 24);
    i += 8 + size + (size % 2);
  }
  return false;
}

// AVIF 动画判定：ISO-BMFF ftyp 含序列品牌 avis 或存在轨道容器 moov。
function avifIsAnimated(src) {
  return isoBmffFtypBrands(src).includes('avis') || isoBmffHasBox(src, 'moov');
}

// JXL 码流头提取：支持裸码流（FF 0A）与 ISO-BMFF 容器（jxlc / jxlp，只需读入头部 64 B 即可解析动画位）。
function jxlCodestreamHeader(src) {
  const head = src.read(0, 66);
  if (head.length >= 2 && head[0] === 0xff && head[1] === 0x0a) return head.subarray(2);
  let offset = 0;
  const parts = [];
  let total = 0;
  while (offset + 8 <= src.length) {
    const box = isoBmffBoxHeader(src, offset);
    if (!box) break;
    const dataStart = offset + box.hdr;
    const boxEnd = Math.min(offset + box.size, src.length);
    if (box.type === 'jxlc') {
      const payload = src.read(dataStart, Math.min(66, boxEnd - dataStart));
      return payload.length >= 2 && payload[0] === 0xff && payload[1] === 0x0a ? payload.subarray(2) : null;
    }
    if (box.type === 'jxlp' && dataStart + 4 < boxEnd) {
      const take = Math.min(66 - total, boxEnd - (dataStart + 4));
      const chunk = src.read(dataStart + 4, take);
      parts.push(chunk);
      total += chunk.length;
      if (total >= 66) break;
    }
    offset += box.size;
  }
  if (parts.length === 0) return null;
  const combined = Buffer.concat(parts);
  return combined.length >= 2 && combined[0] === 0xff && combined[1] === 0x0a ? combined.subarray(2) : null;
}

// JXL 动画判定（ISO/IEC 18181-1 SizeHeader + ImageMetadata）：LSB-first 读取 have_animation 位。
function jxlIsAnimated(src) {
  const cs = jxlCodestreamHeader(src);
  if (!cs) return false;
  let bitPos = 0;
  const readBits = (n) => {
    let val = 0;
    for (let i = 0; i < n; i += 1) {
      const byteIdx = bitPos >> 3;
      if (byteIdx >= cs.length) throw new Error('jxl_eof');
      const bit = (cs[byteIdx] >> (bitPos & 7)) & 1;
      val |= bit << i;
      bitPos += 1;
    }
    return val;
  };
  const readU32 = (lens) => readBits(lens[readBits(2)]);
  const skipSizeHeader = (lens) => {
    const div8 = readBits(1);
    if (div8) readBits(5);
    else readU32(lens);
    const ratio = readBits(3);
    if (ratio === 0) {
      if (div8) readBits(5);
      else readU32(lens);
    }
  };
  try {
    skipSizeHeader([9, 13, 18, 30]);
    if (readBits(1)) return false; // all_default
    if (!readBits(1)) return false; // extra_fields
    readBits(3); // orientation - 1
    if (readBits(1)) skipSizeHeader([9, 13, 18, 30]); // have_intrinsics
    if (readBits(1)) skipSizeHeader([6, 8, 10, 12]); // have_preview
    return readBits(1) === 1; // have_animation
  } catch {
    return false;
  }
}

// 动图判定消费已嗅探出的类型，不再重复嗅探同一字节源。
function animatableOf(src, sniffed, full = false) {
  if (sniffed === 'application/zip') return true;
  if (sniffed === 'image/gif') return gifFrameCount(src) > 1;
  if (sniffed === 'image/png') return pngIsAnimated(src, full);
  if (sniffed === 'image/webp') return webpIsAnimated(src);
  if (sniffed === 'image/avif') return avifIsAnimated(src);
  if (sniffed === 'image/jxl') return jxlIsAnimated(src);
  return false;
}

function isAnimatableSource(src) {
  return animatableOf(src, sniffSource(src));
}

// 动画作品排除唯一权威（695/77/80）：ugoira(.zip)、多帧 GIF、APNG、ANIM/ANMF WebP、avis/moov AVIF、动画 JXL。
export function isAnimatable({ bytes } = {}) {
  return isAnimatableSource(bufferSource(bytes));
}

function isDecoderSupported(contentType) {
  const key = SHARP_KEY_BY_MIME[contentType];
  return Boolean(key && sharp.format[key]?.input?.buffer);
}

function undecodable(message) {
  return Object.assign(new Error(message), { code: UNDECODABLE });
}

function animatableError() {
  return Object.assign(new Error(ANIMATABLE_EXCLUDED), { code: ANIMATABLE_EXCLUDED });
}

function decoderUnavailable(contentType) {
  return Object.assign(new Error(`${DECODER_UNAVAILABLE}_${contentType}`), {
    code: DECODER_UNAVAILABLE,
    contentType,
  });
}

async function jxlAsPng(bytes) {
  try {
    return await decodeJxlToPng(bytes);
  } catch (error) {
    // 能力缺失与坏字节是两种契约：缺解码器仍报 decoder_unavailable；
    // 解码器存在但输入无效（截断/损坏）归入不可解码，不得包装成成功。
    if (error?.code === DECODER_UNAVAILABLE) throw decoderUnavailable('image/jxl');
    throw undecodable(UNDECODABLE);
  }
}

// 图像准入的唯一分类：动图排除 → 非图拒绝 → 解码器能力（JXL 允许经运行期适配解码）。
// 缓冲与文件入口共用本函数，只差传入的字节源；同一字节源只嗅探一次，能力也只查一次，
// 结果同时携带类型与运行期解码路径，调用方不再按类型重查。
function classifyImageSource(src, full) {
  const contentType = sniffSource(src);
  if (animatableOf(src, contentType, full)) throw animatableError();
  if (contentType === 'application/octet-stream') throw undecodable(NOT_IMAGE);
  const supported = isDecoderSupported(contentType);
  // 运行期解码器缺口只可能来自静态 JXL（sharp 未编入 libjxl）。
  const runtimeDecode = contentType === 'image/jxl' && !supported;
  if (!supported && !runtimeDecode) throw decoderUnavailable(contentType);
  return { contentType, runtimeDecode };
}

// 交给 sharp 前的唯一准备入口：分类与运行期解码转换只在这里做一次。
async function prepareInput(buf, full) {
  const { contentType, runtimeDecode } = classifyImageSource(bufferSource(buf), full);
  const input = runtimeDecode ? await jxlAsPng(buf) : buf;
  return { input, contentType };
}

// 解码结果的元数据形状：JXL 经运行期转换后 sharp 看到的是 PNG，对外仍报 jxl。
function metaOf(contentType, meta) {
  return contentType === 'image/jxl' ? { ...meta, format: 'jxl' } : meta;
}

// 统一完整性探测与错误映射（内存与流式文件共用，避免行为分叉）。
async function probeSharpImage(image, contentType, full, raster = false) {
  let meta;
  try {
    meta = await image.metadata();
  } catch {
    throw undecodable(NOT_IMAGE);
  }
  if (meta.pages != null && meta.pages > 1) throw animatableError();
  if (full) {
    try {
      if (meta.width * meta.height <= 1024 * 1024) await image.raw().toBuffer();
      else await image.stats();
    } catch {
      throw undecodable('download_integrity_rejected');
    }
  }
  const result = { contentType, format: meta.format, width: meta.width, height: meta.height };
  if (raster && meta.space === 'srgb' && meta.channels === 3 && meta.depth === 'uchar'
      && !meta.hasProfile && !(meta.orientation > 1)) {
    result.codec = { jpeg: 1, png: 2, webp: 3 }[meta.format];
  }
  return result;
}

// 统一静态图像解码（内存字节）：一次得到可交给 sharp 的字节与元数据。
// 封面、相似度等需要“解码 + 元数据”的消费方只调用本函数，避免同一输入重复转换。
export async function decodeImage(bytes, { full = false, raster = false } = {}) {
  const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array();
  const { input, contentType } = await prepareInput(buf, full);
  const meta = await probeSharpImage(sharp(input, { sequentialRead: true, animated: true }), contentType, full, raster);
  return { input, meta: metaOf(contentType, meta) };
}

// 统一静态图像解码探测（内存字节）。
export async function decodeProbe(bytes, options) {
  return (await decodeImage(bytes, options)).meta;
}

// PNG/APNG 前缀扫描：按规范 acTL 必须位于首个 IDAT 之前；未在前缀内到达 IDAT 则返回 unknown。
function classifyPartialPng(src) {
  let offset = 8;
  let sawIhdr = false;
  while (offset + 8 <= src.length) {
    const hdr = src.read(offset, 8);
    if (hdr.length < 8) break;
    const len = readUInt32BE(hdr, 0);
    const type = ascii(hdr, 4, 4);
    if (len > 0x7fffffff) return 'unknown';
    if (type === 'IHDR') {
      if (len !== 13 || offset + 12 + len > src.length) return 'unknown';
      sawIhdr = true;
    } else if (type === 'acTL') {
      return 'animated';
    } else if (type === 'IDAT') {
      return sawIhdr ? 'static' : 'unknown';
    } else if (type === 'IEND' && len === 0) {
      return sawIhdr ? 'static' : 'unknown';
    }
    const next = offset + 12 + len;
    if (next > src.length) return 'unknown';
    offset = next;
  }
  return 'unknown';
}

// Incomplete input only proves what its bytes already establish.
export async function classifyPartialImage(bytes) {
  const source = bufferSource(bytes);
  const sniffed = sniffSource(source);
  if (sniffed === 'image/png') return classifyPartialPng(source);
  if (animatableOf(source, sniffed)) return 'animated';
  // The decoder must see a valid JPEG frame header. Other formats can carry
  // animation evidence beyond the bytes observed so far.
  if (sniffed !== 'image/jpeg') return 'unknown';
  try {
    await decodeProbe(bytes);
    return 'static';
  } catch (error) {
    return error.code === ANIMATABLE_EXCLUDED ? 'animated' : 'unknown';
  }
}

// 统一静态图像解码探测（按文件偏移直读完整块/箱结构分类后流式送 sharp，避免 64 KiB 截断与句柄占用）。
// 同一文件只打开、只分类一次：分类结果同时决定 JXL 是否整读适配与是否流式送 sharp。
export async function decodeFileProbe(filePath) {
  const { contentType, runtimeDecode } = withFileSource(filePath, src => classifyImageSource(src, true));
  // 静态 JXL 且 sharp 无 libjxl：整读后只做转换，不重走分类。
  if (runtimeDecode) {
    const png = await jxlAsPng(fs.readFileSync(filePath));
    const meta = await probeSharpImage(sharp(png, { sequentialRead: true, animated: true }), contentType, true);
    return metaOf(contentType, meta);
  }
  const image = sharp({ sequentialRead: true, animated: true });
  const source = fs.createReadStream(filePath);
  const closed = new Promise(resolve => source.once('close', resolve));
  const readFailed = new Promise((_, reject) => source.once('error', reject));
  source.pipe(image);
  try {
    return await Promise.race([
      probeSharpImage(image, contentType, true),
      readFailed,
    ]);
  } finally {
    source.destroy();
    image.destroy?.();
    // 调用方可在探测结束后立即改名或移除临时文件。
    await closed;
  }
}
