// 1030：正式下载文件名逐站核实，不套统一模板。
// 目录名唯一走既有 library/naming.js#toFolderName（592 的真实图库约定），本文件不另立目录规则。
// P 原件只定义源 URL 的 PID/页（冻结件 L6368—6369）；本地名「原件未定义」→
// [选择] <pid> p<n> <画师名>.<ext>，替代方案省略页段会在多页作品相撞。
// Y 原件的下载名为「hostname id tags」（冻结件 L2357、L8401、L9791）；
// 2026-11-25 用户裁定本地正式名 = yande.re <yid> <tags...>.<ext>，tags 按标签表保留。
// D 原件只给 domain/id/尺寸名基（冻结件 L5779—L5782、L6355—L6356）；
// 真实图库样本保留 D_ 前缀（tests/unit/library/naming.test.js:75）→
// [选择] D_<id> <画师名>.<ext>，替代方案裸 id 会与 Y 同号相撞。
import {
  buildYandereFileName, dedupeName, toFolderName,
} from '../library/naming.js';

// 用户 2026-11-25 裁定：Y 站正式下载名 = yande.re <yid> <tags...>.<ext>（无标签不留尾随空格）。
// [选择] 自定义 Booru 实例（G-CAND-94）：原件未给该站命名；沿用 Y 的「站点 编号 标签」形态，
// 取实例主机（含端口）＋编号＋画师名，跨站同号不相撞。替代方案＝裸编号（与 P/Y/D 相撞）。
export function downloadFileName({ source, host = null, sourcePid, pageIndex, artistName, tags = [], ext }) {
  const artist = toFolderName(String(artistName)).localName;
  const pid = String(sourcePid);
  const extension = String(ext).toLowerCase();
  if (source === 'p') return `${pid} p${pageIndex} ${artist}.${extension}`;
  if (source === 'y') return buildYandereFileName({ work: pid, tags, ext: extension });
  if (source === 'd') return `D_${pid} ${artist}.${extension}`;
  if (host) return `${toFolderName(host).localName} ${pid} ${artist}.${extension}`;
  return null;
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
