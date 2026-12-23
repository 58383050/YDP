// External-link facts from Y/D artist records and their wiki pages.
// Only absolute http(s) URLs count; relative, mailto and malformed hrefs are not identity evidence.
// A link is the `href` attribute of a real `<a>` start tag: comments, raw-text elements,
// escaped markup and other attributes' values never supply one.
const SPACE = /[\t\n\f\r ]/;
const TAG_NAME_END = /[\t\n\f\r \/>]/;
const ATTR_NAME_END = /[\t\n\f\r \/>=]/;
const RAW_TEXT = new Set([
  'script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes', 'plaintext',
]);
const MALFORMED_PERCENT = /%(?![0-9A-Fa-f]{2})/;

function decodeEntities(value) {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'");
}

function skipSpace(html, i) {
  while (i < html.length && SPACE.test(html[i])) i += 1;
  return i;
}

function readName(html, i, endRe) {
  const start = i;
  while (i < html.length && !endRe.test(html[i])) i += 1;
  return { name: html.slice(start, i).toLowerCase(), end: i };
}

// Reads one start tag (HTML Standard §13.2.5 tag-name, before-attribute-name and
// attribute-value states) and returns its name, its first `href` value, and the index
// just past `>`.
function readStartTag(html, at) {
  let i = at + 1;
  const tag = readName(html, i, TAG_NAME_END);
  i = tag.end;
  let href = null;
  let closed = false;
  while (i < html.length) {
    i = skipSpace(html, i);
    if (i >= html.length) break;
    if (html[i] === '>') { i += 1; closed = true; break; }
    if (html[i] === '/') { i += 1; continue; }
    const attr = readName(html, i, ATTR_NAME_END);
    if (attr.end === i) { i += 1; continue; }
    i = skipSpace(html, attr.end);
    let value = '';
    if (html[i] === '=') {
      i = skipSpace(html, i + 1);
      const quote = html[i];
      if (quote === '"' || quote === "'") {
        const close = html.indexOf(quote, i + 1);
        value = html.slice(i + 1, close < 0 ? html.length : close);
        i = close < 0 ? html.length : close + 1;
      } else {
        const start = i;
        while (i < html.length && !SPACE.test(html[i]) && html[i] !== '>') i += 1;
        value = html.slice(start, i);
      }
    }
    if (attr.name === 'href' && href === null) href = value;
  }
  // EOF inside a start tag emits no token in HTML parsing; its href is not evidence.
  return { name: tag.name, href: closed ? href : null, next: i, closed };
}

function addHref(links, value) {
  const raw = decodeEntities(value).trim();
  if (!/^https?:\/\//i.test(raw) || MALFORMED_PERCENT.test(raw)) return;
  try {
    const url = new URL(raw);
    if (url.username || url.password) return;
    links.add(url.href);
  } catch {
    // A malformed href is not evidence.
  }
}

export function externalLinksOfHtml(html) {
  if (typeof html !== 'string' || html === '') return [];
  const links = new Set();
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) break;
    if (html.startsWith('<!--', lt)) {
      const close = html.indexOf('-->', lt + 4);
      i = close < 0 ? html.length : close + 3;
      continue;
    }
    if (html.startsWith('<![CDATA[', lt)) {
      const close = html.indexOf(']]>', lt + 9);
      i = close < 0 ? html.length : close + 3;
      continue;
    }
    const next = html[lt + 1] ?? '';
    if (next === '!' || next === '?') {
      const close = html.indexOf('>', lt + 2);
      i = close < 0 ? html.length : close + 1;
      continue;
    }
    if (next === '/') {
      const close = html.indexOf('>', lt + 2);
      i = close < 0 ? html.length : close + 1;
      continue;
    }
    if (!/[A-Za-z]/.test(next)) { i = lt + 1; continue; }
    const tag = readStartTag(html, lt);
    i = tag.next;
    if (tag.closed && tag.name === 'a' && tag.href !== null) addHref(links, tag.href);
    if (RAW_TEXT.has(tag.name)) {
      if (tag.name === 'plaintext') break;
      const close = new RegExp(`</${tag.name}[\\t\\n\\f\\r />]`, 'i').exec(html.slice(i));
      i = close ? i + close.index : html.length;
    }
  }
  return [...links];
}

// Moebooru rows expose urls as objects; Danbooru also has url_string for the same facts.
export function recordUrlsOf(raw) {
  const values = typeof raw === 'string' ? raw.split(/,\s*(?=https?:\/\/)|\s+/i) : raw;
  if (!Array.isArray(values)) return [];
  return values.map(item => typeof item === 'string' ? item : item?.url)
    .filter(value => typeof value === 'string').map(value => value.trim()).filter(value => {
      if (!/^https?:\/\//i.test(value) || MALFORMED_PERCENT.test(value)) return false;
      const url = URL.parse(value);
      return url && !url.username && !url.password;
    });
}

function inactiveStringUrlsOf(raw) {
  if (typeof raw !== 'string') return [];
  const tokens = raw.split(/,\s*(?=-?https?:\/\/)|\s+/i).filter(token => /^-\s*https?:\/\//i.test(token));
  return recordUrlsOf(tokens.map(token => token.replace(/^-\s*/, '')));
}

export function artistRecordUrls(row) {
  const entries = Array.isArray(row.urls) ? row.urls : recordUrlsOf(row.urls);
  const inactive = new Set([
    ...recordUrlsOf(entries.filter(entry => entry?.is_active === false)),
    ...inactiveStringUrlsOf(row.url_string),
  ]);
  const urls = new Set([...recordUrlsOf(entries), ...recordUrlsOf(row.url_string)]);
  return { urls: [...urls].filter(url => !inactive.has(url)), ...(inactive.size && { inactiveUrls: [...inactive] }) };
}
