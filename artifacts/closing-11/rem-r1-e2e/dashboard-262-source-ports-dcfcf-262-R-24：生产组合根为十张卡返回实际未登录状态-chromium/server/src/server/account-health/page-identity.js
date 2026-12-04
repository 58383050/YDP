// 946⑤：真实 Pixiv 主页缺少夹具身份响应头时，先核验主页正文的正常结构证据，
// 再经平台画师查询 API 确认同一 UID。本模块只把观测映射为身份证据，不写库；
// 出网仍经注入的唯一出网函数。
import { pixivUserVerdict } from '../platform/pixiv-user-verdict.js';

const NO_STRUCTURE = Object.freeze({ urlConfirmed: false, reason: 'not_normal_homepage' });
const UNRESOLVED = Object.freeze({ urlConfirmed: false, reason: 'uid_not_confirmable' });

const ENTITIES = {
  '&quot;': '"', '&#34;': '"', '&#x22;': '"',
  '&apos;': "'", '&#39;': "'", '&#x27;': "'",
  '&lt;': '<', '&gt;': '>', '&amp;': '&',
};

function decodeEntities(text) {
  return text.replace(/&(?:quot|#34|#x22|apos|#39|#x27|lt|gt|amp);/gi, (token) => ENTITIES[token.toLowerCase()] ?? token);
}

// WHATWG HTML 的空白只有 ASCII：TAB/LF/FF/CR/SPACE。U+00A0 等 Unicode 空白
// 在标签名、属性名、无引号属性值与原始文本结束标签处都是普通字符。
const ASCII_WHITESPACE = new Set(['\t', '\n', '\f', '\r', ' ']);

function isHtmlWhitespace(ch) {
  return ASCII_WHITESPACE.has(ch);
}

function isAsciiAlpha(ch) {
  return (ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z');
}

// 单一权威的标签词法（HTML5 tag/attribute states）：从 `<` 起读取标签名与属性键值对。
// 双引号/单引号值整段消费，无引号值止于 ASCII 空白或 `>`；同名属性保留首个。
function readTag(html, lt, isEnd) {
  const len = html.length;
  let i = isEnd ? lt + 2 : lt + 1;
  let name = '';
  while (i < len) {
    const ch = html[i];
    if (isHtmlWhitespace(ch) || ch === '/' || ch === '>') break;
    name += ch;
    i += 1;
  }
  const attrs = new Map();
  while (i < len) {
    while (i < len && isHtmlWhitespace(html[i])) i += 1;
    if (i >= len) return null;
    if (html[i] === '>') return { name: name.toLowerCase(), attrs, end: i + 1 };
    if (html[i] === '/') {
      if (html[i + 1] === '>') return { name: name.toLowerCase(), attrs, end: i + 2 };
      i += 1;
      continue;
    }
    let attrName = '';
    while (i < len) {
      const ch = html[i];
      if (isHtmlWhitespace(ch) || ch === '/' || ch === '=' || ch === '>') break;
      attrName += ch;
      i += 1;
    }
    while (i < len && isHtmlWhitespace(html[i])) i += 1;
    let value = '';
    if (html[i] === '=') {
      i += 1;
      while (i < len && isHtmlWhitespace(html[i])) i += 1;
      const quote = html[i];
      if (quote === '"' || quote === "'") {
        i += 1;
        const start = i;
        while (i < len && html[i] !== quote) i += 1;
        value = html.slice(start, i);
        if (i < len) i += 1;
      } else {
        const start = i;
        while (i < len && !isHtmlWhitespace(html[i]) && html[i] !== '>') i += 1;
        value = html.slice(start, i);
      }
    }
    const key = attrName.toLowerCase();
    if (key !== '' && !attrs.has(key)) attrs.set(key, value);
  }
  return null;
}

// RCDATA/RAWTEXT/Script 结束标签：`</name` 之后只接受 ASCII 空白、`/` 或 `>`；
// `</textarea-note>`、`</textarea\u00a0>`、`</script2>` 都留在原始文本内。
function skipRawText(html, from, name) {
  const len = html.length;
  let i = from;
  while (i < len) {
    const lt = html.indexOf('</', i);
    if (lt === -1) return len;
    const nameStart = lt + 2;
    const candidate = html.slice(nameStart, nameStart + name.length).toLowerCase();
    const after = html[nameStart + name.length];
    if (candidate === name && (isHtmlWhitespace(after) || after === '/' || after === '>')) {
      const tag = readTag(html, lt, true);
      return tag === null ? len : tag.end;
    }
    i = lt + 2;
  }
  return len;
}

const RAW_TEXT_ELEMENTS = new Set(['script', 'style', 'title', 'textarea']);

// 文档级词法：按真实元素顺序越过注释、声明、结束标签与原始文本，只收集数据状态下
// 标签名精确为 `meta` 的真实元素属性表。外层属性引号内的 `<meta ...>` 永不成为元素起点。
function metaAttributes(html) {
  const found = [];
  const len = html.length;
  let i = 0;
  while (i < len) {
    const lt = html.indexOf('<', i);
    if (lt === -1) break;
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }
    if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) {
      const end = html.indexOf('>', lt + 2);
      i = end === -1 ? len : end + 1;
      continue;
    }
    if (html[lt + 1] === '/') {
      if (!isAsciiAlpha(html[lt + 2] ?? '')) {
        const end = html.indexOf('>', lt + 2);
        i = end === -1 ? len : end + 1;
        continue;
      }
      const tag = readTag(html, lt, true);
      i = tag === null ? len : tag.end;
      continue;
    }
    if (!isAsciiAlpha(html[lt + 1] ?? '')) {
      i = lt + 1;
      continue;
    }
    const tag = readTag(html, lt, false);
    if (tag === null) break;
    i = tag.end;
    if (tag.name === 'meta') found.push(tag.attrs);
    else if (RAW_TEXT_ELEMENTS.has(tag.name)) i = skipRawText(html, i, tag.name);
  }
  return found;
}

function preloadData(html) {
  for (const attrs of metaAttributes(html)) {
    if (attrs.get('name') === 'preload-data') return attrs.get('content') ?? null;
  }
  return null;
}

// 真实 Pixiv 主页的 meta-preload-data 有两种 user 形态：按 UID 索引的
// {"user":{"<uid>":{"userId":"<uid>"}}} 与扁平 {"user":{"id":"<uid>"}}。
// 命中目标 UID 才算正常画师主页结构；错误页、登录表单、注释内标签、空/占位 HTML 都不算。
function hasProfileStructure(obs, uid) {
  // 注释、原始文本与属性引号区间都由 metaAttributes 的文档级词法统一排除。
  const content = preloadData(String(obs.body ?? ''));
  if (content === null) return false;
  let data;
  try {
    data = JSON.parse(decodeEntities(content));
  } catch {
    return false;
  }
  const user = data?.user;
  if (user === null || typeof user !== 'object') return false;
  if (Object.prototype.hasOwnProperty.call(user, uid)) {
    return String(user[uid]?.userId ?? user[uid]?.id ?? '') === String(uid);
  }
  return String(user.id ?? user.userId ?? '') === String(uid);
}

// 返回 urlConfirmed=false 表示不能凭页面结构确认身份，交给原三态分类器保持 uncertain。
// 平台与 UID 已由上层核实；本模块不重复解析。
export async function confirmHomepageIdentity(obs, { origin, uid }, fetchGet) {
  const id = String(uid);
  if (!hasProfileStructure(obs, id)) return NO_STRUCTURE;
  let res;
  try {
    res = await fetchGet(`${origin}/ajax/user/${encodeURIComponent(id)}?full=1`);
  } catch {
    return UNRESOLVED;
  }
  if (!res?.ok || res.status !== 200 || res.errorKind || res.wrongEndpoint) return UNRESOLVED;
  if (res.headers?.requiresLogin || res.headers?.cfMitigated === 'challenge') return UNRESOLVED;
  let body;
  try {
    body = typeof res.body === 'string' ? JSON.parse(res.body) : res.body;
  } catch {
    return UNRESOLVED;
  }
  const verdict = pixivUserVerdict({
    uid: id,
    status: res.status,
    error: body?.error,
    message: body?.message,
    userId: body?.body?.userId,
    body: body?.body,
    headers: res.headers,
  });
  return verdict.verdict === 'present' ? { urlConfirmed: true } : UNRESOLVED;
}
