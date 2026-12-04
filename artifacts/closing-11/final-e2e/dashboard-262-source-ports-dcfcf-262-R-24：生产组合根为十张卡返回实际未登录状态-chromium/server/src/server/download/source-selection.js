// 1066（DL-01）：32MiB 只触发同尺寸小版本优先，不是下载上限。
// 站点自带版本取自冻结原件 jpegUrl/jpegWidth/jpegHeight/jpegFileSize（L6310—L6347）、
// sample 尺寸与体积（L6322—L6338）；扩展名取 site file_ext 优先（L6319—L6320）。
import { extensionOfUrl } from './naming.js';

const STATIC_THRESHOLD_BYTES = 33554432;

const NOT_ORIGINAL_STATIC = new Set(['sample', 'thumbnail', 'thumb', 'preview']);

// 体积证据的唯一解析口：缺失／不可解析一律 null，绝不折算成 0
// （1066：`Number(null)`、`Number('')`、`Number(NaN)` 都是 0，会把无证据的小版判成「更小」）。
function byteSizeOf(value) {
  if (value == null || value === '') return null;
  const size = Number(value);
  return Number.isFinite(size) && size > 0 ? size : null;
}

function sameSizeSmaller(original, options) {
  if (original.width == null || original.height == null) return null;
  const originalBytes = byteSizeOf(original.size);
  if (originalBytes === null) return null;
  let best = null;
  for (const option of options) {
    if (option === original) continue;
    if (option.type === 'original' || NOT_ORIGINAL_STATIC.has(option.type)) continue;
    if (Number(option.width) !== Number(original.width)) continue;
    if (Number(option.height) !== Number(original.height)) continue;
    const size = byteSizeOf(option.size);
    if (size === null || size >= originalBytes) continue;
    if (best == null || size < best.size) best = { ...option, size };
  }
  return best;
}

export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) {
  const options = (Array.isArray(candidates) ? candidates : []).filter(
    (option) => option && typeof option.url === 'string' && option.url !== '',
  );
  const original =
    options.find((option) => option.type === 'original') ??
    { type: 'original', url, size: originalSize, width: null, height: null };
  // 1066-0106：尺寸未知（缺失/null/不可解析）不得按 0 当小文件走 30 s 全缓冲；
  // 无真实依据时一律走安全流式（P 站无同尺寸小版，Y/D 缺 file_size 同此路径）。
  const originalBytes = byteSizeOf(original.size);
  if (originalBytes === null) {
    return { url: original.url, ext: ext ?? extensionOfUrl(original.url), lossy: false, stream: true };
  }
  if (originalBytes <= STATIC_THRESHOLD_BYTES) {
    return { url: original.url, ext: ext ?? extensionOfUrl(original.url), lossy: false, stream: false };
  }
  const smaller = sameSizeSmaller(original, options);
  if (smaller) {
    // 同尺寸小版的承诺只到「与原件同宽高」：把该承诺随任务落库，完成校验与实得字节对账。
    // 1066/DL-01：同时带出原件来源、原件路径与原件体积——体积是实得字节上限，来源是证伪后的回落目标。
    // 替代版实得字节不小于原件即不合格；不合格且原件可取时重新排队转走原件流式路径。
    return {
      url: smaller.url,
      ext: extensionOfUrl(smaller.url) ?? ext,
      lossy: true,
      stream: false,
      expectedWidth: Number(original.width),
      expectedHeight: Number(original.height),
      originalSize: originalBytes,
    };
  }
  return { url: original.url, ext: ext ?? extensionOfUrl(original.url), lossy: false, stream: true };
}
