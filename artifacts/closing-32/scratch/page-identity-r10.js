// 946⑤：真实 Pixiv 主页缺少夹具身份响应头时，先核验主页正文的正常结构证据，
// 再经平台画师查询 API 确认同一 UID。本模块只把观测映射为身份证据，不写库；
// 出网仍经注入的唯一出网函数。
import { pixivUserVerdict } from '../platform/pixiv-user-verdict.js';

const NO_STRUCTURE = Object.freeze({ urlConfirmed: false, reason: 'not_normal_homepage' });
const UNRESOLVED = Object.freeze({ urlConfirmed: false, reason: 'uid_not_confirmable' });

// 命名引用只登记会改变正文词边界的几个，数字引用按码点解码。`&nbsp;` 等空白引用必须还原成
// 空白：渲染后是 `Access denied`，不因源码写成 `Access&nbsp;denied` 就失去词边界。
const ENTITIES = {
  '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>', '&amp;': '&',
  '&nbsp;': '\u00a0', '&ensp;': '\u2002', '&emsp;': '\u2003', '&thinsp;': '\u2009',
};

function decodeEntities(text) {
  return String(text).replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-z][a-z0-9]*));/g, (token, dec, hex, name) => {
    if (dec === undefined && hex === undefined) return ENTITIES[`&${name.toLowerCase()};`] ?? token;
    const code = dec === undefined ? parseInt(hex, 16) : Number(dec);
    const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
    return valid ? String.fromCodePoint(code) : token;
  });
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
// `/>` 与 `>` 是不同写法：自闭合标记只对外来内容（svg/math）成立，由调用方决定如何用。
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
    if (html[i] === '>') return { name: name.toLowerCase(), attrs, end: i + 1, selfClosing: false };
    if (html[i] === '/') {
      if (html[i + 1] === '>') return { name: name.toLowerCase(), attrs, end: i + 2, selfClosing: true };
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
// 返回原始文本的结束位置与其后第一个字符的位置（无结束标签时两者都是文末）。
function rawTextEnd(html, from, name) {
  const len = html.length;
  let i = from;
  while (i < len) {
    const lt = html.indexOf('</', i);
    if (lt === -1) return { textEnd: len, after: len };
    const nameStart = lt + 2;
    const candidate = html.slice(nameStart, nameStart + name.length).toLowerCase();
    const after = html[nameStart + name.length];
    if (candidate === name && (isHtmlWhitespace(after) || after === '/' || after === '>')) {
      const tag = readTag(html, lt, true);
      return tag === null ? { textEnd: len, after: len } : { textEnd: lt, after: tag.end };
    }
    i = lt + 2;
  }
  return { textEnd: len, after: len };
}

// 文档记号（唯一 HTML 扫描点）：文本与标签边界。注释、声明、`</` 与 `<` 后非字母的
// 跳过规则只在这里实现一次；元素栈扫描（documentElements）与惰性/外来内容配平
// （foreignEnd）消费同一份记号，调整词法不会漏改另一处。
function nextToken(html, from) {
  const lt = html.indexOf('<', from);
  if (lt === -1) return { kind: 'text', text: html.slice(from), end: html.length };
  const text = html.slice(from, lt);
  if (html.startsWith('<!--', lt)) {
    const end = html.indexOf('-->', lt + 4);
    return { kind: 'comment', text, end: end === -1 ? html.length : end + 3 };
  }
  if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) {
    const end = html.indexOf('>', lt + 2);
    return { kind: 'declaration', text, end: end === -1 ? html.length : end + 1 };
  }
  if (html[lt + 1] === '/') {
    if (!isAsciiAlpha(html[lt + 2] ?? '')) {
      const end = html.indexOf('>', lt + 2);
      return { kind: 'bogus', text, end: end === -1 ? html.length : end + 1 };
    }
    const tag = readTag(html, lt, true);
    return tag === null ? { kind: 'bogus', text, end: html.length } : { kind: 'endTag', text, tag, end: tag.end };
  }
  if (!isAsciiAlpha(html[lt + 1] ?? '')) return { kind: 'bogus', text, end: lt + 1 };
  const tag = readTag(html, lt, false);
  return tag === null ? { kind: 'bogus', text, end: html.length } : { kind: 'startTag', text, tag, end: tag.end };
}

const RAW_TEXT_ELEMENTS = new Set(['script', 'style', 'title', 'textarea']);
// 外来内容（svg/math）里的同名标签不是 HTML 元素，`<svg/>` 是空元素；
// template 内容不渲染，但其自闭合写法在 HTML 里被忽略，按同名开标签配平。
const FOREIGN_ELEMENTS = new Set(['svg', 'math']);
const LAZY_ELEMENTS = new Set(['template']);
const SKIPPED_ELEMENTS = new Set([...FOREIGN_ELEMENTS, ...LAZY_ELEMENTS]);
const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);
// 文本边界（HTML 渲染事实）：块级元素自成一行，`br` 断行。收集正文时在开/闭标签处
// 断开，等价于用户看到的换行——`<h1>db-3</h1><p>Access denied</p>` 是两块内容，
// 不是 `db-3Access denied`。行内元素不断行，`<span>db-</span><span>3</span>` 仍是同一标识。
const TEXT_BOUNDARY_ELEMENTS = new Set([
  'address', 'article', 'aside', 'blockquote', 'body', 'br', 'caption', 'dd', 'details',
  'dialog', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr', 'html', 'li', 'main',
  'nav', 'ol', 'p', 'pre', 'section', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead',
  'tr', 'ul',
]);

// 惰性/外来内容的结束位置：同名开标签配平（自闭合的 svg/math 不产生内容），
// 注释、声明、原始文本与属性引号区间不参与配平。找不到结束标签即到文末（fail-closed）。
function foreignEnd(html, from, name) {
  const len = html.length;
  const selfClosingVoids = FOREIGN_ELEMENTS.has(name);
  let depth = 1;
  let i = from;
  while (i < len) {
    const token = nextToken(html, i);
    i = token.end;
    if (token.kind === 'endTag') {
      if (token.tag.name === name) {
        depth -= 1;
        if (depth === 0) return token.end;
      }
      continue;
    }
    if (token.kind !== 'startTag') continue;
    if (token.tag.name === name) {
      if (!(selfClosingVoids && token.tag.selfClosing)) depth += 1;
      continue;
    }
    if (RAW_TEXT_ELEMENTS.has(token.tag.name) || SKIPPED_ELEMENTS.has(token.tag.name)) {
      i = contentEnd(html, token.tag);
    }
  }
  return len;
}

// 元素内容之后的位置。两个调用点都只对「原始文本元素」或「应跳过的元素」调用
// （title 的 RCDATA 在调用点单独处理），因此这里只有三种情形：原始文本整段越过、
// 外来内容自闭合（空元素）只越过标签、其余惰性与外来内容按同名标签配平。
function contentEnd(html, tag) {
  if (RAW_TEXT_ELEMENTS.has(tag.name)) return rawTextEnd(html, tag.end, tag.name).after;
  if (tag.selfClosing && FOREIGN_ELEMENTS.has(tag.name)) return tag.end;
  return foreignEnd(html, tag.end, tag.name);
}

// 不可见判定（只据标记本身，不猜外部样式表）：hidden 是布尔属性，出现即不渲染；
// 内联 style 的 display:none / visibility:hidden 同样不渲染。
const HIDDEN_STYLE = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\b/;

function isHiddenElement(attrs) {
  return attrs.has('hidden') || HIDDEN_STYLE.test(String(attrs.get('style') ?? '').toLowerCase());
}

// 站点布局（banner/nav/footer）在每个页面都渲染，错误页同样保留；其中回显的账号名只说明
// 站点/会话属于谁，不证明正文就是该账号的资料页，故不算资料页自报身份。
// HTML 的 banner/contentinfo 只在不属于分段内容时成立：`article`/`aside`/`main`/`nav`/
// `section` 内的 header、footer 是内容区自己的标题与页脚，是资料页正文的一部分。
const CHROME_ELEMENTS = new Set(['header', 'nav', 'footer']);
const SECTIONING_ELEMENTS = new Set(['article', 'aside', 'main', 'nav', 'section']);

function isChromeElement(name, open) {
  if (!CHROME_ELEMENTS.has(name)) return false;
  if (name === 'nav') return true;
  return !open.some((frame) => SECTIONING_ELEMENTS.has(frame.name));
}

// 文档级词法（唯一 HTML 解析点）：按真实元素顺序越过注释、声明、结束标签、原始文本与
// 惰性/外来内容，收集 wanted 中真实元素的属性表与文本内容，并记录它是否可见
//（自身或任一打开中的祖先带 hidden/内联隐藏样式）与是否属于站点布局。
// 外层属性引号内的 `<tag ...>` 永不成为元素起点。
function documentElements(html, wanted) {
  const names = new Set(wanted);
  const found = new Map([...names].map((name) => [name, []]));
  const open = [];
  const len = html.length;
  let i = 0;

  const hiddenNow = () => open.length > 0 && open[open.length - 1].hidden;
  const chromeNow = () => open.length > 0 && open[open.length - 1].chrome;
  // 隐藏元素内的文本不并入任何记录：可见祖先不能借隐藏后代的文本自报身份。
  const appendText = (text) => {
    if (text === '' || hiddenNow()) return;
    for (const frame of open) if (frame.record !== null) frame.record.text += text;
  };
  const collect = (name, attrs, hidden, chrome) => {
    if (!names.has(name)) return null;
    const entry = { attrs, text: '', hidden, chrome };
    found.get(name).push(entry);
    return entry;
  };
  const closeTo = (name) => {
    for (let k = open.length - 1; k >= 0; k -= 1) {
      if (open[k].name === name) {
        open.length = k;
        return;
      }
    }
  };

  while (i < len) {
    const token = nextToken(html, i);
    i = token.end;
    appendText(token.text);
    if (token.kind === 'endTag') {
      if (TEXT_BOUNDARY_ELEMENTS.has(token.tag.name)) appendText('\n');
      closeTo(token.tag.name);
      continue;
    }
    if (token.kind !== 'startTag') continue;
    const tag = token.tag;
    // 不可见元素不渲染，也不产生换行：`<br hidden>` 只是换行机会（空元素不入栈，祖先隐藏也
    // 拦不住它自己的 hidden），不得把可见账号名切成 `db-\n3`。
    const hidden = hiddenNow() || isHiddenElement(tag.attrs);
    if (!hidden && TEXT_BOUNDARY_ELEMENTS.has(tag.name)) appendText('\n');
    // 文档标题是 RCDATA：整段文本就是标题，不进入内部。
    if (tag.name === 'title') {
      const raw = rawTextEnd(html, tag.end, 'title');
      const entry = collect('title', tag.attrs, hiddenNow(), chromeNow());
      if (entry !== null) entry.text = html.slice(tag.end, raw.textEnd);
      i = raw.after;
      continue;
    }
    if (RAW_TEXT_ELEMENTS.has(tag.name) || SKIPPED_ELEMENTS.has(tag.name)) {
      i = contentEnd(html, tag);
      continue;
    }
    if (VOID_ELEMENTS.has(tag.name)) {
      collect(tag.name, tag.attrs, hidden, chromeNow());
      continue;
    }
    const chrome = chromeNow() || isChromeElement(tag.name, open);
    open.push({ name: tag.name, hidden, chrome, record: collect(tag.name, tag.attrs, hidden, chrome) });
  }
  return found;
}

function preloadData(html) {
  for (const { attrs } of documentElements(html, ['meta']).get('meta')) {
    if (attrs.get('name') === 'preload-data') return attrs.get('content') ?? null;
  }
  return null;
}

// 真实 Pixiv 主页的 meta-preload-data 有两种 user 形态：按 UID 索引的
// {"user":{"<uid>":{"userId":"<uid>"}}} 与扁平 {"user":{"id":"<uid>"}}。
// 命中目标 UID 才算正常画师主页结构；错误页、登录表单、注释内标签、空/占位 HTML 都不算。
function hasProfileStructure(obs, uid) {
  // 注释、原始文本与属性引号区间都由 documentElements 的文档级词法统一排除。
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

// G-CAND-155/163：保存主页为唯一身份锚点时，命中同一 URL 只解决「是不是同一地址」；
// 200 还必须是正常账号主页——错误、维护、拦截页同样返回 200，并复用站点布局。
// 正常资料页的证据：① 文档标题与首个可见一级标题都以此账号名开头，且该一级标题不在站点
// 布局里（站点 banner/contentinfo 只在不属于分段内容时成立，见 isChromeElement）；
// ② 页面可见文本没有自报失败或维护状态。单处提及（维护页回显的标题句、注释里的旧标题）、
// 不可见标题（hidden/隐藏样式，含祖先与后代文本）与另一账号的标识前缀都不构成证据。
// 正文文本按块级边界分行（见 TEXT_BOUNDARY_ELEMENTS），不把相邻块拼成一个词。
const IDENTITY_CONTINUATION = /[A-Za-z0-9_.-]/;

// 页面级失败/维护声明：错误、维护、拦截页在 200 下会明说。分两族：
// ① 本身只可能是错误页的文案（access denied、just a moment…、加载失败、维护短语），在可见
//    正文任何位置出现都算；
// ② `unavailable` 族只在描述当前文档时算：主语是当前文档（this page / the service / our site），
//    或无主语的独立告示（`Temporarily unavailable. Please try again later.`）。账号主人的接稿状态
//    （`I am currently unavailable for commissions`、`My commission page is temporarily
//    unavailable while I update prices`）是资料内容，不是页面自报失败。脚本、样式、模板与隐藏
//    元素的文本已由词法排除；字符引用在判定前按渲染结果解码。
const FAILURE_NOTICE = new RegExp(
  '\\b(?:'
    + [
      'access\\s+denied',
      'just\\s+a\\s+moment',
      'checking\\s+your\\s+browser',
      'internal\\s+server\\s+error',
      'bad\\s+gateway',
      'under\\s+maintenance',
      'scheduled\\s+maintenance',
      'maintenance\\s+in\\s+progress',
      'could\\s+not\\s+be\\s+loaded',
      'failed\\s+to\\s+load',
      'cannot\\s+be\\s+loaded',
    ].join('|')
    + ')\\b',
  'i',
);

// `unavailable` 族只在子句起点成立：`I am currently unavailable` 的主语是人，
// `my commission page is temporarily unavailable` 的主语是账号主人的另一个页面。
const CLAUSE_EDGE = '(?:^|[.!?;:|\\-\\u2013\\u2014\\n(])\\s*';
const DOCUMENT_SUBJECT = '(?:service|site|website|page|server|profile|content|account)';
const PAGE_UNAVAILABLE = new RegExp(
  CLAUSE_EDGE
    + '(?:'
    // 当前文档作主语：限定词与名词必须相邻（`my commission page` 不算），中间只容相对从句。
    + `(?:(?:the|this|our|its)\\s+)?${DOCUMENT_SUBJECT}\\b[^.!?\\n]{0,32}?(?:(?:is|was)\\s+)?(?:temporarily\\s+|currently\\s+)?unavailable`
    // 无主语告示；后面接目的/原因补语（`for commissions`、`while I update prices`）时是账号主人
    // 对自己服务的陈述，不是当前文档的状态。
    + '|(?:temporarily|currently)\\s+unavailable(?!\\s+(?:for|to|with|at|on|in|from|until|due|while|as|because|since|during|by|after|before)\\b)'
    + ')',
  'i',
);

function namesAccount(text, uid) {
  const value = text.trim();
  if (!value.startsWith(uid)) return false;
  return !IDENTITY_CONTINUATION.test(value[uid.length] ?? '');
}

// G-CAND-163：登录表单是登录页的页面结构信号，不能当作主页恢复证据（不依赖平台专有模板）。
function hasPasswordInput(inputs) {
  return inputs.some(({ attrs }) => String(attrs.get('type') ?? '').toLowerCase() === 'password');
}

export function isNormalHomepage(obs, accountUid) {
  const elements = documentElements(String(obs?.body ?? ''), ['body', 'title', 'h1', 'input']);
  const body = elements.get('body')[0];
  if (body === undefined) return false;
  if (hasPasswordInput(elements.get('input'))) return false;
  const uid = String(accountUid);
  const title = decodeEntities(elements.get('title')[0]?.text ?? '');
  const text = `${title}\n${decodeEntities(body.text)}`;
  if (FAILURE_NOTICE.test(text) || PAGE_UNAVAILABLE.test(text)) return false;
  const heading = elements.get('h1').find((element) => !element.hidden && !element.chrome);
  return namesAccount(title, uid) && namesAccount(decodeEntities(heading?.text ?? ''), uid);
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
