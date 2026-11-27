// B05 M2 seq 41 旧翻译行为运行复现（判据：仅使用授权冻结原件 + 其登记数据源）。
// 从冻结原件逐字节抽取 translateTags（L288—302）与 translateDanbooruTags（L303—321），
// 在 Node 沙箱内以桩替身（document/sessionStorage/fetch/setTagText）运行，记录：
// 触发条件（locale）、真实标签输入、映射可用性、缓存行为、异常提示（fetch 失败不炸、保持原文）。
import fs from 'node:fs';

const FROZEN = 'd:/program files/tools/codeg-YDP/sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js';
const DATA = 'd:/program files/tools/codeg-YDP/src/server/tag-cn.json';
const src = fs.readFileSync(FROZEN, 'utf8');

// 逐字抽取两个函数体（起止以冻结原件行内容定位，不做任何改写）
function extract(name) {
  const start = src.indexOf(`async function ${name}() {`);
  if (start === -1) throw new Error(`${name} not found`);
  let depth = 0, i = src.indexOf('{', start);
  for (let j = i; j < src.length; j += 1) {
    if (src[j] === '{') depth += 1;
    if (src[j] === '}') { depth -= 1; if (depth === 0) return src.slice(start, j + 1); }
  }
  throw new Error(`${name} unbalanced`);
}
const translateTags = extract('translateTags');
const translateDanbooruTags = extract('translateDanbooruTags');

// 沙箱桩：记录 setTagText 调用并按原函数传入的 textFn/displayFn 对模拟元素求值
function makeSandbox({ cookie, fetchImpl }) {
  const calls = [];
  const storage = new Map();
  const sandboxWindow = {};
  const document = { cookie };
  const sessionStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
  };
  const setTagText = (selector, textEn, display) => {
    // 模拟元素：真实标签输入（原站下划线形态 innerHTML / 文本形态 innerText）
    const el = { innerHTML: 'hakurei_reimu', innerText: 'hakurei_reimu' };
    const en2 = textEn ? textEn(el) : el.innerHTML;
    const out = display ? display(en2, sandboxWindow.__tagsCN?.[en2]) : `${en2} [${sandboxWindow.__tagsCN?.[en2]}]`;
    calls.push({ selector, en2, mapped: sandboxWindow.__tagsCN?.[en2] ?? null, out });
  };
  const fn = new Function('document', 'sessionStorage', 'window', 'fetch', 'setTagText', 'URL', 'navigator', 'location',
    `${translateTags}\n${translateDanbooruTags}\nreturn { translateTags, translateDanbooruTags };`);
  return { api: fn(document, sessionStorage, sandboxWindow, fetchImpl, setTagText, URL, { language: 'zh-CN' }, { href: 'https://yande.re/post?tags=hakurei_reimu' }), calls, storage, window: sandboxWindow };
}

const mapData = fs.readFileSync(DATA, 'utf8');
const realTags = ['touhou', 'hakurei_reimu', 'no_bra']; // 真实标签输入（原站下划线形态）
const line = (t) => console.log(`  - ${t} => ${JSON.stringify(mapData ? JSON.parse(mapData)[t.replace(/_/g, ' ')] ?? JSON.parse(mapData)[t] : null)}`);
const out = [];

// A. 触发：locale ≠ zh_CN → 直接返回，不取数
{
  const sb = makeSandbox({ cookie: 'locale=en', fetchImpl: async () => { throw new Error('should not fetch'); } });
  await sb.api.translateTags();
  out.push(['A 触发（locale=en）', `不取数：window.__tagsCN=${JSON.stringify(sb.window.__tagsCN ?? null)}，setTagText 调用 ${sb.calls.length} 次`]);
}
// B. 触发：locale=zh_CN → 取数 + 全站映射装入 window.__tagsCN；真实标签映射可用性
{
  const sb = makeSandbox({ cookie: 'locale=zh_CN', fetchImpl: async () => ({ json: async () => JSON.parse(mapData) }) });
  await sb.api.translateTags();
  out.push(['B 触发（locale=zh_CN）', `fetch 1 次，__tagsCN 键数=${Object.keys(sb.window.__tagsCN ?? {}).length}`]);
  console.log('B 真实标签映射可用性（数据键形=下划线，先原文键、再空格键，两形各试）：');
  for (const t of realTags) {
    const m = JSON.parse(mapData);
    console.log(`  - ${t} => 原形=${JSON.stringify(m[t] ?? null)} 空格形=${JSON.stringify(m[t.replace(/_/g, ' ')] ?? null)}`);
  }
  console.log('  L9210 详情页 tagText 形态（`${tag} [ ${tagCN} ]`）：');
  for (const t of realTags) {
    const m = JSON.parse(mapData);
    const tagCN = m[t.replace(/_/g, ' ')] ?? m[t];
    console.log(`  - ${t} => ${tagCN ? `${t} [ ${tagCN} ]` : t}`);
  }
}
// C. 缓存：translateDanbooruTags 首次取数写 sessionStorage，第二次读缓存不再取数
{
  let fetchCount = 0;
  const sb = makeSandbox({
    cookie: 'locale=zh_CN',
    fetchImpl: async () => { fetchCount += 1; return { text: async () => mapData }; },
  });
  await sb.api.translateDanbooruTags();
  const cached = sb.storage.get('__YM_TAGS_CN_CACHE');
  await sb.api.translateDanbooruTags();
  out.push(['C 缓存', `第一次 fetch=${fetchCount === 1}，sessionStorage.__YM_TAGS_CN_CACHE=${cached == null ? 'null' : `${cached.length} B`}，第二次后 fetch 仍=${fetchCount}（读缓存不取数）`]);
}
// D. 异常：fetch 拒绝 → catch 吞掉、不炸、保持原文（无映射、无 tagText 注入）
{
  const sb = makeSandbox({ cookie: 'locale=zh_CN', fetchImpl: async () => { throw new Error('network down'); } });
  let threw = false;
  try { await sb.api.translateTags(); } catch { threw = true; }
  await sb.api.translateDanbooruTags();
  out.push(['D 异常', `translateTags 抛出=${threw}（原文 catch 吞掉），__tagsCN=${JSON.stringify(sb.window.__tagsCN ?? null)}（无映射 → 元素保持原文，无异常提示注入）`]);
}
console.log('\n=== 复现结论 ===');
for (const [k, v] of out) console.log(`${k}: ${v}`);
