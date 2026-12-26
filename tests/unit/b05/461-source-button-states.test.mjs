// 461（G-CAND-482）：正常来源主页按钮的悬停只做背景反馈；
// 不打开主页、不改变尺寸/位置/边框。按下与无持续选中分别见 463/464 用例。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '../../..');
const source = fs.readFileSync(path.join(ROOT, 'src/web/artist-panel/SourceButtons.vue'), 'utf8');
const template = source.slice(0, source.indexOf('</template>'));

function rule(selector) {
  const at = source.indexOf(`${selector} {`);
  assert.notEqual(at, -1, `缺少规则 ${selector}`);
  return source.slice(at, source.indexOf('}', at));
}

test('461 正常按钮 hover 只改背景：不打开主页、不改尺寸/位置/边框', () => {
  const hover = rule('.account-button--normal:hover');
  assert.match(hover, /background: var\(--sb-hover-bg\)/);
  for (const property of ['width', 'height', 'margin', 'padding', 'border', 'box-shadow', 'transform']) {
    assert.doesNotMatch(hover, new RegExp(`(^|\\s)${property}\\s*:`), `hover 不得改 ${property}`);
  }
  assert.match(template, /@mouseenter="onAccountEnter\(item\)"/);
  assert.match(source, /onAccountEnter\(item\)\s*\{/);
  assert.match(template, /@mouseleave="hoverId = null"/);
  assert.doesNotMatch(template, /@mouseenter="[^"]*(open|click|toggle)/, 'hover 不得触发业务动作');
  const hoverBg = tokens.accountButtons.hover;
  assert.notEqual(hoverBg.light, tokens.accountButtons.light.background, 'hover 与常态背景可区分');
  assert.notEqual(hoverBg.dark, tokens.accountButtons.dark.background, '深色 hover 与常态背景可区分');
});
