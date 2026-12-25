import { firstPartyOrigin } from '../platform/firstparty.js';
import {
  buildYandereFileName, dedupeName, toFolderName,
} from '../library/naming.js';

export function downloadFileName({ source, host = null, sourcePid, pageIndex, artistName, tags = [], tagTypes = {}, ext, galleryName }) {
  const artist = toFolderName(String(artistName)).localName;
  const pid = String(sourcePid);
  const extension = String(ext).toLowerCase();
  if (source === 'p') return `${pid} p${pageIndex ?? 0} ${artist}.${extension}`;
  if (firstPartyOrigin(source.toUpperCase())) {
    const bang = /^(.+)!(\d+)$/.exec(pid);
    const basePid = toFolderName(bang ? bang[1] : pid).localName;
    const page = bang ? Math.max(0, Number(bang[2]) - 1) : (pageIndex ?? 0);
    return `${source.toLowerCase()} ${basePid} p${page} ${artist}.${extension}`;
  }
  if (galleryName && !['y', 'd', 'g', 'r34', 's'].includes(source)) {
    return withExtension(toFolderName(galleryName.join(artist)).localName, extension);
  }
  const site = source === 'y' ? 'yande.re'
    : source === 'd' ? 'danbooru'
      : source === 'g' ? 'gelbooru'
        : source === 'r34' ? 'rule34'
          : source === 's' ? 'sakugabooru'
            : host ? toFolderName(host).localName : null;
  if (site == null) return null;
  const visible = [...new Set([...tags, artist]
    .filter(tag => tagTypes[tag] !== 'general')
    .map(tag => toFolderName(tag).localName))]
    .filter(Boolean)
    .sort((left, right) => left < right ? -1 : left > right ? 1 : 0);
  return buildYandereFileName({ work: pid, prefix: site, tags: visible, ext: extension, requiredTag: artist });
}

// 实例文件名的来源主机：URL 主机（含端口）是实例身份的既有事实，不另立映射表。
export function downloadHostOf(url) {
  try {
    return new URL(String(url)).host.toLowerCase();
  } catch {
    return null;
  }
}

// 1066：选定版本的真实扩展名回写目标路径，命名与准入读同一路径事实。
export function withExtension(relPath, ext) {
  const posix = String(relPath).replace(/\\/g, '/');
  const slash = posix.lastIndexOf('/');
  const dir = slash >= 0 ? posix.slice(0, slash + 1) : '';
  const base = posix.slice(slash + 1);
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  return `${dir}${stem}.${String(ext).toLowerCase()}`;
}

// 726/GM-207 + 565/593：一个目标路径只归属一个内容版本。正式命名已被别的版本占用时，
// 按既有「同名冲突 -N」约定另起一份（编号、页码、格式保留），不覆盖、不丢图。
export function withFreeName(relPath, taken) {
  const posix = String(relPath).replace(/\\/g, '/');
  const slash = posix.lastIndexOf('/');
  const dir = slash >= 0 ? posix.slice(0, slash + 1) : '';
  return `${dir}${dedupeName(posix.slice(slash + 1), taken)}`;
}

// 1066：扩展名的唯一解析口。真实扩展名以选中版本的 URL 末段为准；
// 解析不出即 null（调用方按不可准入处理，不猜格式）。
export function extensionOfUrl(url) {
  let name;
  try {
    name = new URL(String(url)).pathname.split('/').pop() ?? '';
  } catch {
    return null;
  }
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return null;
  return name.slice(dot + 1).toLowerCase();
}
