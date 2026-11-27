// B05 单一表示机检（方案 §10.1：.vue 结构断言沿 review-feedback.test.js 先例以
// fs.readFileSync 读文本核「单一表示」，不挂载组件）。M2 段守两条硬规则：
//   ① 视觉常量唯一出处＝tokens.json 的 waterfall.*（§6.3 组件零字面色值）；
//   ② 卡片间距唯一权威＝tokens.waterfall.cardGapPx（P12：L64 --gap:24 不得再现于代码面）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const WF_DIR = path.resolve(import.meta.dirname, '../../../src/web/waterfall');
const wfFiles = fs.readdirSync(WF_DIR).filter((n) => n.endsWith('.vue') || n.endsWith('.js'));

// 注释不参与扫描：注释记录原件取值/禁止值属文档，不是可执行取值来源。
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

test('M2 视觉常量单一表示：组件零字面色值，一律 tokens.waterfall.*', () => {
  const offenders = [];
  for (const name of wfFiles) {
    const text = stripComments(fs.readFileSync(path.join(WF_DIR, name), 'utf8'));
    // 十六进制色值与 rgb()/rgba() 字面量（代码面出现即第二取值来源）
    const hex = text.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    const rgb = text.match(/\brgba?\(/g) ?? [];
    if (hex.length + rgb.length > 0) offenders.push(`${name}: ${[...hex, ...rgb].join(', ')}`);
  }
  assert.deepEqual(offenders, []);
});

test('M2 卡片间距唯一权威：cardGapPx 唯一定义于 tokens，组件经变量消费', () => {
  assert.equal(tokens.waterfall.cardGapPx, 8); // seq 1065 约 8px（P12；L64 24px 不采纳）
  // 全 M2 代码面不得再出现 24px 间距或第二处 8px 间距常量（L64 --gap:24 守卫）
  for (const name of wfFiles) {
    const text = stripComments(fs.readFileSync(path.join(WF_DIR, name), 'utf8'));
    assert.ok(!/--gap:\s*24/.test(text), `${name} 出现 L64 24px 间距（P12 不采纳值）`);
    assert.ok(!/gapPx\s*=\s*8\b/.test(text), `${name} 出现第二处 8px 间距常量`);
  }
  // tokens.json 是唯一 8px 出处：waterfall 组恰一处 cardGapPx
  const tokensText = fs.readFileSync(
    path.resolve(import.meta.dirname, '../../../src/web/shell/tokens.json'),
    'utf8',
  );
  assert.equal(tokensText.match(/cardGapPx/g).length, 1);
});
