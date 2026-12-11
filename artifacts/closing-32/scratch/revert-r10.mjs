// CLOSING-32 整改 r10 红态复现：把 r10 实现临时退回 r9 形态（只用于量红态，随后立刻还原）。
// 用法：node artifacts/closing-32/scratch/revert-r10.mjs <in> <out>
// 每处替换都断言命中，未命中即报错退出，避免静默产出半退版本。
import fs from 'node:fs';

const [, , src, dst] = process.argv;
if (!src || !dst) {
  console.error('用法: node revert-r10.mjs <in> <out>');
  process.exit(2);
}

let text = fs.readFileSync(src, 'utf8');

function swap(from, to) {
  if (!text.includes(from)) throw new Error(`未命中: ${from.slice(0, 60)}`);
  text = text.replace(from, to);
}

// 1) 字符引用解码退回固定表（不解码 &nbsp; 与数字引用）
swap(
  '// 命名引用只登记会改变正文词边界的几个，数字引用按码点解码。`&nbsp;` 等空白引用必须还原成\n'
    + "// 空白：渲染后是 `Access denied`，不因源码写成 `Access&nbsp;denied` 就失去词边界。\n"
    + 'const ENTITIES = {\n'
    + "  '&quot;': '\"', '&apos;': \"'\", '&lt;': '<', '&gt;': '>', '&amp;': '&',\n"
    + "  '&nbsp;': '\\u00a0', '&ensp;': '\\u2002', '&emsp;': '\\u2003', '&thinsp;': '\\u2009',\n"
    + '};\n\n'
    + 'function decodeEntities(text) {\n'
    + '  return String(text).replace(/&(?:#(\\d+)|#[xX]([0-9a-fA-F]+)|([a-z][a-z0-9]*));/g, (token, dec, hex, name) => {\n'
    + '    if (dec === undefined && hex === undefined) return ENTITIES[`&${name.toLowerCase()};`] ?? token;\n'
    + '    const code = dec === undefined ? parseInt(hex, 16) : Number(dec);\n'
    + '    const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);\n'
    + '    return valid ? String.fromCodePoint(code) : token;\n'
    + '  });\n'
    + '}',
  'const ENTITIES = {\n'
    + "  '&quot;': '\"', '&#34;': '\"', '&#x22;': '\"',\n"
    + "  '&apos;': \"'\", '&#39;': \"'\", '&#x27;': \"'\",\n"
    + "  '&lt;': '<', '&gt;': '>', '&amp;': '&',\n"
    + '};\n\n'
    + 'function decodeEntities(text) {\n'
    + '  return text.replace(/&(?:quot|#34|#x22|apos|#39|#x27|lt|gt|amp);/gi, (token) => ENTITIES[token.toLowerCase()] ?? token);\n'
    + '}',
);

// 2) 开标签断行退回「先断行、后判可见性」
swap(
  '    // 不可见元素不渲染，也不产生换行：`<br hidden>` 只是换行机会（空元素不入栈，祖先隐藏也\n'
    + '    // 拦不住它自己的 hidden），不得把可见账号名切成 `db-\\n3`。\n'
    + '    const hidden = hiddenNow() || isHiddenElement(tag.attrs);\n'
    + "    if (!hidden && TEXT_BOUNDARY_ELEMENTS.has(tag.name)) appendText('\\n');",
  "    if (TEXT_BOUNDARY_ELEMENTS.has(tag.name)) appendText('\\n');",
);

// 3) 空元素与普通元素分支还原为各自判可见性
swap(
  '    if (VOID_ELEMENTS.has(tag.name)) {\n'
    + '      collect(tag.name, tag.attrs, hidden, chromeNow());\n'
    + '      continue;\n'
    + '    }\n'
    + '    const chrome = chromeNow() || isChromeElement(tag.name, open);',
  '    if (VOID_ELEMENTS.has(tag.name)) {\n'
    + '      collect(tag.name, tag.attrs, hiddenNow(), chromeNow());\n'
    + '      continue;\n'
    + '    }\n'
    + '    const hidden = hiddenNow() || isHiddenElement(tag.attrs);\n'
    + '    const chrome = chromeNow() || isChromeElement(tag.name, open);',
);

// 4) 失败告示退回 r9 的单一正则（含裸 `page ... unavailable`，不解码字符引用）
const noticeStart = text.indexOf('// 页面级失败/维护声明');
const noticeEnd = text.indexOf('\n\nfunction namesAccount');
if (noticeStart === -1 || noticeEnd === -1) throw new Error('未命中失败告示段');
text = text.slice(0, noticeStart)
  + '// 页面级失败/维护声明：错误、维护、拦截页在 200 下会明说。只收页面级声明——主语是服务、\n'
  + '// 站点、页面或资料本身（`the service is temporarily unavailable`），或本身只可能是错误页的\n'
  + '// 文案（access denied、just a moment…）。\n'
  + "const PAGE_SUBJECT = '(?:service|site|website|page|server|profile|content|account)';\n"
  + 'const FAILURE_NOTICE = new RegExp(\n'
  + "  '\\\\b(?:'\n"
  + '    + [\n'
  + "      'access\\\\s+denied',\n"
  + "      'just\\\\s+a\\\\s+moment',\n"
  + "      'checking\\\\s+your\\\\s+browser',\n"
  + "      'internal\\\\s+server\\\\s+error',\n"
  + "      'bad\\\\s+gateway',\n"
  + "      'under\\\\s+maintenance',\n"
  + "      'scheduled\\\\s+maintenance',\n"
  + "      'maintenance\\\\s+in\\\\s+progress',\n"
  + "      'could\\\\s+not\\\\s+be\\\\s+loaded',\n"
  + "      'failed\\\\s+to\\\\s+load',\n"
  + "      'cannot\\\\s+be\\\\s+loaded',\n"
  + '      `${PAGE_SUBJECT}\\\\s+(?:is\\\\s+)?(?:temporarily\\\\s+|currently\\\\s+)?unavailable`,\n'
  + "    ].join('|')\n"
  + "    + ')\\\\b',\n"
  + "  'i',\n"
  + ');'
  + text.slice(noticeEnd);

// 5) 判定入口退回「只测 FAILURE_NOTICE、不解码正文」
swap(
  '  const text = `${title}\\n${decodeEntities(body.text)}`;\n'
    + '  if (FAILURE_NOTICE.test(text) || PAGE_UNAVAILABLE.test(text)) return false;',
  '  if (FAILURE_NOTICE.test(`${title} ${body.text}`)) return false;',
);

fs.writeFileSync(dst, text);
console.log(`OK reverted -> ${dst} (${text.length} chars)`);
