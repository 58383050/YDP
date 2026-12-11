// HTML 文档模型：把响应正文还原成「用户看到的文档」——字符引用、标签词法、元素可见性与
// 文本边界只在这里实现一次。身份判定（这个文档是不是该账号主页）不在此模块，见 page-identity.js。
// 纯函数：输入字符串，输出元素记录；不触库、不发请求、无模块级可变状态。

// 命名引用按 HTML 标准的精确名字查表（区分大小写）：`&QUOT;` 是引号，`&QuOt;` 不是任何引用，
// 浏览器原样渲染成字面文本。按小写折叠会把 HTML 不识别的混合写法解成引号，使 P 站
// `meta-preload-data` 从无效 JSON 变成有效结构证据（审核 r12 反例）。
// 不带分号的历史写法（legacy）只对标准允许的那部分名字成立（`&nbsp`、`&quot`、`&amp` 等）；
// `&NonBreakingSpace;`、`&ThinSpace;` 一类必须带分号。表在模块初始化时写入，之后只读。
// 渲染成空白的名字按标准收全：ASCII 的 `Tab`/`NewLine` 与各种空格名（`ThickSpace` 是两个
// 码点的组合）。少一项就让同一句可见告示因源码写法不同而得到不同的判定（审核 r13 反例）。
const NAMED_REFERENCES = new Map([
  ['quot', { char: '"', legacy: true }],
  ['QUOT', { char: '"', legacy: true }],
  ['apos', { char: "'", legacy: false }],
  ['lt', { char: '<', legacy: true }],
  ['LT', { char: '<', legacy: true }],
  ['gt', { char: '>', legacy: true }],
  ['GT', { char: '>', legacy: true }],
  ['amp', { char: '&', legacy: true }],
  ['AMP', { char: '&', legacy: true }],
  ['Tab', { char: '\t', legacy: false }],
  ['NewLine', { char: '\n', legacy: false }],
  ['nbsp', { char: '\u00a0', legacy: true }],
  ['NonBreakingSpace', { char: '\u00a0', legacy: false }],
  ['ensp', { char: '\u2002', legacy: false }],
  ['emsp', { char: '\u2003', legacy: false }],
  ['emsp13', { char: '\u2004', legacy: false }],
  ['emsp14', { char: '\u2005', legacy: false }],
  ['numsp', { char: '\u2007', legacy: false }],
  ['puncsp', { char: '\u2008', legacy: false }],
  ['thinsp', { char: '\u2009', legacy: false }],
  ['ThinSpace', { char: '\u2009', legacy: false }],
  ['hairsp', { char: '\u200a', legacy: false }],
  ['VeryThinSpace', { char: '\u200a', legacy: false }],
  ['MediumSpace', { char: '\u205f', legacy: false }],
  ['ThickSpace', { char: '\u205f\u200a', legacy: false }],
]);

// 最长匹配：带分号时精确名字命中即成立；缺分号时只有历史写法成立。更短的前缀仍是合法
// 引用时继续成立（HTML 的 `&notin` 取 `&not`）；不认识的引用原样保留。
// 属性值里的历史写法还有一条标准例外：后接字母数字或 `=` 时不解码（`&quotuser` 在属性里
// 是字面文本）——属性值按同一词法解码，但属性规则只对属性成立，由调用方声明。
function namedReference(name, semicolon, inAttribute, nextChar) {
  for (let end = name.length; end > 0; end -= 1) {
    const entry = NAMED_REFERENCES.get(name.slice(0, end));
    if (entry === undefined) continue;
    if (end === name.length && semicolon === ';') return { char: entry.char, length: end + 1 };
    if (!entry.legacy) continue;
    const after = end < name.length ? name[end] : nextChar;
    if (inAttribute && /[A-Za-z0-9=]/.test(after ?? '')) continue;
    return { char: entry.char, length: end };
  }
  return null;
}

export function decodeEntities(text, { inAttribute = false } = {}) {
  return String(text).replace(/&(?:#(\d+);?|#[xX]([0-9a-fA-F]+);?|([A-Za-z][A-Za-z0-9]*)(;?))/g, (token, dec, hex, name, semicolon, offset, whole) => {
    if (dec !== undefined || hex !== undefined) {
      const code = dec === undefined ? parseInt(hex, 16) : Number(dec);
      const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
      return valid ? String.fromCodePoint(code) : token;
    }
    const match = namedReference(name, semicolon, inAttribute, whole[offset + token.length]);
    return match === null ? token : match.char + token.slice(1 + match.length);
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

// noscript 在启用脚本的解析里是原始文本且不渲染：`<head>` 内的 noscript 永不渲染，`<body>` 内的
// 同样不渲染（实测启用 JavaScript 的 Edge：`document.body.innerText` 不含两处 noscript 文本，
// 审核 r21）。探活按启用脚本的浏览器建模，其内容因此不进入正文证据。
const RAW_TEXT_ELEMENTS = new Set(['script', 'style', 'title', 'textarea', 'noscript']);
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
// 外层属性引号内的 `<tag ...>` 永不成为元素起点。collectText 为真时，同一遍扫描另收
// 正文文本（见 visibleText）——正文与元素文本共用这一处可见性与文本边界判定。
function scanDocument(html, wanted, collectText) {
  const names = new Set(wanted);
  const found = new Map([...names].map((name) => [name, []]));
  const open = [];
  const len = html.length;
  let i = 0;
  let bodyText = '';

  const hiddenNow = () => open.length > 0 && open[open.length - 1].hidden;
  const chromeNow = () => open.length > 0 && open[open.length - 1].chrome;
  // 隐藏元素内的文本不并入任何记录：可见祖先不能借隐藏后代的文本自报身份。
  const appendText = (text) => {
    if (text === '' || hiddenNow()) return;
    if (collectText) bodyText += text;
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
  return { found, bodyText };
}

export function documentElements(html, wanted) {
  return scanDocument(html, wanted, false).found;
}

// 用户可见文本：浏览器标签页标题＋正文渲染文本。正文按 HTML 的隐式 body 规则——省略
// `<body>` 标签时其后的内容仍渲染成正文（审核 r20 缺口 1）；标题内容不重复计入正文，
// 不可见元素、脚本、样式、noscript、模板、注释与外来内容的文本由同一遍词法排除。
export function visibleText(html) {
  const { found, bodyText } = scanDocument(html, ['title'], true);
  return `${decodeEntities(found.get('title')[0]?.text ?? '')}\n${decodeEntities(bodyText)}`;
}
