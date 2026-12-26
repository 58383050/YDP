// 本地命名纯函数（方案 §2.5 / §11「改本地目录名/图片名规则只动 naming.js」）。
// 落地依据（seq 566/592/565/593）：
//   - 592：界面显示来源原名，本地目录名做非法字符替换，替换表可核、映射可追溯。
//   - 566：文件名含旧名/旧别名→标准名；无画师名→追加；旋转记录随改名同步。
//   - 565/593：冲突命名保留原始编号、页码与格式；不覆盖、不丢图。
// 真实数据约定（用户 2026-11-04 授权的 D:\1an 只读样本）：
//   目录名＝画师名；图片名＝「<作品编号>[ p<页码>] <画师名>.<格式>」；
//   旋转记录＝同名「.rot」边车文件；「_name_history.md」等非图片文件不参与。
// [选择] notes[3](6)：非法字符取最小可用替换集，不自行扩充完整替换表。

// Windows 目录/文件名非法字符的最小替换集；键唯一出处，映射可核。
import { firstPartyOrigin } from '../platform/firstparty.js';

export const ILLEGAL_CHAR_MAP = Object.freeze({
  '<': '_', '>': '_', ':': '_', '"': '_', '/': '_',
  '|': '_', '?': '_', '*': '_', '\\': '_',
});

// 1030（G02 用户 2026-11-25 裁定）：Y 站正式下载名带「yande.re」主机前缀，
// 与旧格式「<yid> <画师名>」并存；既有旧图库样本继续按旧文法识别。
// Y 文法权威：yande.re <yid> <tags...>.<ext>，<rest> 是空格分隔的标签表，画师名是标签之一；
// 下载构造（download/naming.js）与解析/改名（本文件）共用同一文法，不各持一套语义。
const YANDERE_PREFIX = /^yande\.re (\d+)(?: (.*))?\.([A-Za-z0-9]+)$/;
const YANDERE_ID_DEDUPE = /^yande\.re (\d+)(?:--dup-\d+|-\d+)?\.([A-Za-z0-9]+)$/;
const IMAGE_NAME = /^([A-Za-z]?_?\d+)(?: p(\d+))?(?: (.+))?\.([A-Za-z0-9]+)$/;
// 1030：去重占用标记与合法标签末尾 -N 必须词法互斥。
// P/D 旧格式的画师段仍按 -N 去重；Y 新格式用 --dup-N 标记，并从标签表剥离该标记。
const DEDUPE_SUFFIX = /-(\d+)$/;
const Y_DEDUPE_MARK = /--dup-(\d+)$/;

// Y 站正式文件名的唯一构造处；下载命名、改名与解析均调用本处文法。
export function buildYandereFileName({ work, tags = [], ext, prefix = 'yande.re', requiredTag = null }) {
  let stem = prefix + ' ' + work;
  const suffix = '.' + String(ext).toLowerCase();
  const required = requiredTag == null ? null : toFolderName(requiredTag).localName.replace(/\s+/g, '_');
  const ordered = [...new Set([
    ...tags.map(tag => toFolderName(tag).localName.replace(/\s+/g, '_')),
    ...(required == null ? [] : [required]),
  ])].sort((left, right) => left < right ? -1 : left > right ? 1 : 0);
  if (required == null) {
    for (const label of ordered) {
      if (Buffer.byteLength(stem + ' ' + label + suffix) > 240) break;
      stem += ' ' + label;
    }
    return stem + suffix;
  }
  const selected = [];
  for (const label of ordered) {
    if (label === required) continue;
    if (Buffer.byteLength(stem + ' ' + [...selected, label, required].sort((left, right) => left < right ? -1 : left > right ? 1 : 0).join(' ') + suffix) > 240) break;
    selected.push(label);
  }
  if (Buffer.byteLength(stem + ' ' + required + suffix) > 240) return stem + suffix;
  const finalLabels = [...selected, required].sort((left, right) => left < right ? -1 : left > right ? 1 : 0);
  stem += ' ' + finalLabels.join(' ');
  return stem + suffix;
}

function sitePrefixOf(source) {
  return { Y: 'yande.re', D: 'danbooru', G: 'gelbooru', R34: 'rule34', S: 'sakugabooru' }[source] ?? null;
}

// 图片文件识别的唯一出处：用于把「看起来是图片但无法可靠归属」的文件（573）
// 与元数据文件（如 _name_history.md）区分开。
export { isImageFileName } from '../image/file-name.js';

// 592：来源原名 → 本地目录名。返回替换明细，使「原名与本地名映射」可追溯；
// 调用方展示时取 sourceName，文件系统取 localName，二者不混用。
export function toFolderName(sourceName) {
  const name = String(sourceName);
  const replacements = [];
  let localName = '';
  const trailing = name.search(/[. ]+$/);
  for (let i = 0; i < name.length; i += 1) {
    const ch = name[i];
    const mapped = name.charCodeAt(i) < 32 || (trailing >= 0 && i >= trailing) ? '_' : ILLEGAL_CHAR_MAP[ch];
    if (mapped === undefined) {
      localName += ch;
    } else {
      replacements.push({ from: ch, to: mapped, at: i });
      localName += mapped;
    }
  }
  if (/^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i.test(localName)) {
    localName = '_' + localName;
    replacements.unshift({ from: '', to: '_', at: 0 });
  }
  return { sourceName: name, localName, replacements };
}

export function isRotationSidecar(fileName) {
  return fileName.endsWith('.rot');
}

// 来源站点身份的唯一解析出口（下载命名约定同一映射，读面与扫描写入方共用，不各判一套）：
// P 带页号（p0…）、Y/D 单图无页；D_ 前缀在此归一，调用方只见平台 sourcePid。
// 解析结果可直接复用（扫描先解析文件名再判画师名），同一输入不二次解析。
export function identityOf(parsed) {
  if (!parsed) return null;
  if (parsed.source) return { source: parsed.source, sourcePid: parsed.work.slice(parsed.source.length + 1), pageIndex: null };
  if (parsed.host === 'yande.re') {
    return { source: 'Y', sourcePid: parsed.work, pageIndex: null };
  }
  if (parsed.work.startsWith('D_')) {
    return { source: 'D', sourcePid: parsed.work.slice(2), pageIndex: parsed.page };
  }
  return {
    source: parsed.page === null ? 'Y' : 'P',
    sourcePid: parsed.work,
    pageIndex: parsed.page,
  };
}

export function parseFileIdentity(fileName) {
  return identityOf(parseImageName(fileName));
}

export function parseFileWork(fileName) {
  const identity = parseFileIdentity(fileName);
  return identity && /^[1-9][0-9]*$/.test(identity.sourcePid) ? identity : null;
}

export function rotationSidecarOf(fileName) {
  return `${fileName}.rot`;
}

// 解析图片名；无法可靠解析返回 null（573 归属不确定分支）。
// 旋转记录边车不是图片，返回 null，由调用方按「随图片改名」单独处理。
export function parseImageName(fileName, knownArtists) {
  if (isRotationSidecar(fileName)) return null;
  const pixiv = /^(\d+)_p(\d+)(?:-\d+)?\.([a-z0-9]+)$/i.exec(fileName);
  if (pixiv) return { work: pixiv[1], page: Number(pixiv[2]), artist: null, ext: pixiv[3], gallery: true };
  const booru = /^(yandere|danbooru|gelbooru|rule34|sakugabooru)_(\d+)_.+\.([a-z0-9]+)$/i.exec(fileName);
  if (booru) {
    const source = { yandere: 'Y', danbooru: 'D', gelbooru: 'G', rule34: 'R34', sakugabooru: 'S' }[booru[1].toLowerCase()];
    return { source, work: `${source}_${booru[2]}`, page: null, artist: null, ext: booru[3], gallery: true };
  }
  const y = YANDERE_PREFIX.exec(fileName);
  if (y) {
    const [, work, rest, ext] = y;
    // <rest> 是标签表（空格分隔）；Y 的占用标记是独立词法 --dup-N，
    // 合法标签末尾 -N 保持原义，不从标签文本剥离。
    const tags = rest == null || rest === '' ? [] : rest.split(' ');
    if (tags.length !== 0) tags[tags.length - 1] = tags[tags.length - 1].replace(Y_DEDUPE_MARK, '');
    return {
      host: 'yande.re',
      work,
      page: null,
      artist: null,
      tags,
      ext,
      stem: fileName.slice(0, -(ext.length + 1)),
    };
  }
  const yid = YANDERE_ID_DEDUPE.exec(fileName);
  if (yid) {
    const [, work, ext] = yid;
    return {
      host: 'yande.re',
      work,
      page: null,
      artist: null,
      tags: [],
      ext,
      stem: fileName.slice(0, -(ext.length + 1)),
    };
  }
  const named = /^(yande\.re|danbooru|gelbooru|rule34|sakugabooru) (\d+)(?: .*)?\.([a-z0-9]+)$/i.exec(fileName);
  if (named) {
    const source = { 'yande.re': 'Y', danbooru: 'D', gelbooru: 'G', rule34: 'R34', sakugabooru: 'S' }[named[1].toLowerCase()];
    return { source, work: `${source}_${named[2]}`, page: null, artist: null, ext: named[3], gallery: true };
  }
  const firstNew = /^([a-z]+) ([\w.~-]+) p(\d+) (.+)\.([A-Za-z0-9]+)$/.exec(fileName);
  if (firstNew && firstPartyOrigin(firstNew[1].toUpperCase())) {
    const [, site, basePid, page, artist, ext] = firstNew;
    const source = site.toUpperCase();
    return {
      source,
      site,
      work: `${source}_${basePid}!${Number(page) + 1}`,
      basePid,
      page: Number(page),
      artist: artistNameOf(artist, knownArtists),
      ext,
      stem: fileName.slice(0, -(ext.length + 1)),
    };
  }
  const first = /^([A-Z]+)_([\w.~-]+!\d+) (.+)\.([A-Za-z0-9]+)$/.exec(fileName);
  if (first && firstPartyOrigin(first[1])) {
    const [, source, pid, artist, ext] = first;
    return { source, work: `${source}_${pid}`, page: null, artist: artistNameOf(artist, knownArtists),
      ext, stem: fileName.slice(0, -(ext.length + 1)) };
  }
  const short = /^([A-Z0-9]+)_(\d+) (.+)\.([A-Za-z0-9]+)$/.exec(fileName);
  if (short && ['D', 'G', 'R34', 'S'].includes(short[1])) {
    return { source: short[1], work: `${short[1]}_${short[2]}`, page: null, artist: short[3], ext: short[4], stem: fileName.slice(0, -(short[4].length + 1)) };
  }
  const m = IMAGE_NAME.exec(fileName);
  if (!m) return null;
  const [, work, page, artist, ext] = m;
  return {
    work,
    page: page === undefined ? null : Number(page),
    artist: artist == null ? null : artistNameOf(artist, knownArtists),
    ext,
    stem: fileName.slice(0, -(ext.length + 1)),
  };
}

function artistNameOf(artist, knownArtists) {
  // 同一 -N 既能属于画师名，也能由去重生成。先认完整已知名称，再按同一上下文解释去重名。
  if (!knownArtists || knownArtists.has(artist)) return artist;
  const base = artist.replace(DEDUPE_SUFFIX, '');
  return knownArtists.has(base) ? base : artist;
}

// 同名冲突时以「原名 + -N」构造唯一名（N 递增），不覆盖既有文件。
// 编号、页码、格式都在原名里，因而一并保留。
export function dedupeName(name, taken) {
  if (!taken.has(name)) return name;
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  if (/^yande\.re \d+(?: .+)?$/.test(stem)) {
    let n = 1;
    while (taken.has(`${stem}--dup-${n}${ext}`)) n += 1;
    return `${stem}--dup-${n}${ext}`;
  }
  let n = 1;
  while (taken.has(`${stem}-${n}${ext}`)) n += 1;
  return `${stem}-${n}${ext}`;
}

// 566：文件名中的画师名替换/追加。返回新文件名；返回 null 表示「其他文件不动」。
// standardName 为来源标准名；本地文件名取其合法本地名（与 592 同一映射）。
export function replaceArtistName(fileName, { oldNames = [], standardName, tagFactsForSource = () => null }) {
  const { localName } = toFolderName(standardName);
  const olds = new Set(oldNames.flatMap(name => [String(name), toFolderName(name).localName]));
  olds.add(String(standardName));
  olds.add(localName);
  const parsed = parseImageName(fileName, olds);
  if (!parsed) return null;

  if (parsed.gallery) {
    const prefix = sitePrefixOf(parsed.source);
    if (!prefix) return null;
    const sourcePid = parsed.work.slice(parsed.source.length + 1);
    const facts = prefix && tagFactsForSource(parsed.source, sourcePid);
    if (!facts) return null;
    const tags = [...new Set(facts.tags ?? [])]
      .filter((tag) => facts.types?.[tag] !== 'general')
      .map((tag) => toFolderName(tag).localName)
      .filter(Boolean);
    tags.push(localName);
    return buildYandereFileName({
      work: sourcePid,
      tags: [...new Set(tags)].sort((left, right) => left < right ? -1 : left > right ? 1 : 0),
      ext: parsed.ext,
      prefix,
    });
  }
  if (parsed.host === 'yande.re') {
    // Y 文法：画师名是标签之一；合法标签即使带 -N 也不能按去重后缀猜身份。
    // 旧名只存在于目录、标签表未带旧名时，按目录身份把标准名补进标签表首位。
    const tags = parsed.tags ?? [];
    const localFileName = localName.replace(/\s+/g, '_');
    if (tags.includes(localFileName)) {
      const canonical = buildYandereFileName({
        work: parsed.work,
        tags: [...new Set(tags)].sort((left, right) => left < right ? -1 : left > right ? 1 : 0),
        ext: parsed.ext,
      });
      return canonical === fileName ? null : canonical;
    }

    const names = [...olds].sort((left, right) => right.length - left.length);
    for (const [index] of tags.entries()) {
      const match = names.find(name => tags.slice(index, index + name.split(' ').length).join(' ') === name);
      if (!match) continue;
      if (match === localName) return null;
      tags.splice(index, match.split(' ').length, localName);
      const next = buildYandereFileName({ work: parsed.work, tags: [...tags].sort((left, right) => left < right ? -1 : left > right ? 1 : 0), ext: parsed.ext });
      return next === fileName ? null : next;
    }
    if (tags.length && oldNames.length) return null;
    const next = buildYandereFileName({ work: parsed.work, tags: [localName, ...tags].sort((left, right) => left < right ? -1 : left > right ? 1 : 0), ext: parsed.ext });
    return next;
  }

  const head = parsed.site
    ? `${parsed.site} ${parsed.basePid} p${parsed.page}`
    : `${parsed.work}${parsed.page !== null ? ` p${parsed.page}` : ''}`;
  if (parsed.artist === null) {
    return `${parsed.stem} ${localName}.${parsed.ext}`;
  }
  if (!olds.has(parsed.artist)) {
    return null;
  }
  if (parsed.artist === localName) return null;
  return `${head} ${localName}.${parsed.ext}`;
}

// 记录内相对路径的唯一拼接处：空段表示「画师目录顶层」，不产生双斜杠。
// 只拼接、不做规范化——盘上名字原样写入记录，两者始终对应。
export function rel(...parts) {
  return parts.filter((part) => part !== '').join('/');
}
