// CLOSING-32 整改 r9 红态复现：把 r9 实现临时退回 r8 形态（只用于量红态，随后立刻还原）。
// 用法：node artifacts/closing-32/scratch/revert-r8.mjs <in> <out>
// 每处替换都断言命中，未命中即报错退出，避免静默产出半退版本。
import fs from 'node:fs';

const [, , src, dst] = process.argv;
if (!src || !dst) {
  console.error('用法: node revert-r8.mjs <in> <out>');
  process.exit(2);
}

let text = fs.readFileSync(src, 'utf8');

function cut(from, to, replacement) {
  const start = text.indexOf(from);
  if (start === -1) throw new Error(`未命中起点: ${from.slice(0, 40)}`);
  const end = text.indexOf(to, start);
  if (end === -1) throw new Error(`未命中终点: ${to.slice(0, 40)}`);
  text = text.slice(0, start) + replacement + text.slice(end + to.length);
}

// 1) 删除文本边界集合
cut('// 文本边界（HTML 渲染事实）', '  \'tr\', \'ul\',\n]);\n', '');

// 2) 删除块级断行（闭标签）
cut("      if (TEXT_BOUNDARY_ELEMENTS.has(token.tag.name)) appendText('\\n');\n", "\n      closeTo(token.tag.name);", '\n      closeTo(token.tag.name);');

// 3) 删除块级断行（开标签）
cut("    const tag = token.tag;\n", "if (TEXT_BOUNDARY_ELEMENTS.has(tag.name)) appendText('\\n');\n", '    const tag = token.tag;\n');

// 4) 布局判定退回「所有 header/nav/footer 后代都是布局」
cut('// 站点布局（banner/nav/footer）', '}\n\n// 文档级词法',
  '// 站点布局（banner/nav/footer）在每个页面都渲染，错误页同样保留；其中回显的账号名只说明\n'
  + '// 站点/会话属于谁，不证明正文就是该账号的资料页，故不算资料页自报身份。\n'
  + "const CHROME_ELEMENTS = new Set(['header', 'nav', 'footer']);\n\n// 文档级词法");

// 5) 使用点还原
if (!text.includes('isChromeElement(tag.name, open)')) throw new Error('未命中 isChromeElement 使用点');
text = text.replace('isChromeElement(tag.name, open)', 'CHROME_ELEMENTS.has(tag.name)');

// 6) 失败声明退回 r8 词表
cut('// 页面级失败/维护声明', "\n\nfunction namesAccount", '\n'
  + '// 页面级失败/维护声明：错误、维护、拦截页在 200 下会明说。只收页面级声明，不收会出现在\n'
  + '// 正常页面字段名里的通用词（如单独的 error）；脚本、样式、模板与隐藏元素的文本已由词法排除。\n'
  + 'const FAILURE_NOTICE = /\\b(?:service\\s+unavailable|temporarily\\s+unavailable|currently\\s+unavailable|under\\s+maintenance|scheduled\\s+maintenance|maintenance\\s+in\\s+progress|could\\s+not\\s+be\\s+loaded|failed\\s+to\\s+load|cannot\\s+be\\s+loaded|internal\\s+server\\s+error|bad\\s+gateway|access\\s+denied|just\\s+a\\s+moment|checking\\s+your\\s+browser)\\b/i;'
  + '\n\nfunction namesAccount');

fs.writeFileSync(dst, text);
console.log(`OK reverted -> ${dst} (${text.length} chars)`);
