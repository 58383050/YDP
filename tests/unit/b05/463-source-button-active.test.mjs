// 463（G-CAND-484）：正常来源主页按钮按住期间，背景在悬停背景上再深一档；
// 松开恢复，不产生布局位移或自动确认。明暗两态各自取同一 token 组。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '../../..');
const source = fs.readFileSync(path.join(ROOT, 'src/web/artist-panel/SourceButtons.vue'), 'utf8');

function rule(selector) {
  const at = source.indexOf(`${selector} {`);
  assert.notEqual(at, -1, `缺少规则 ${selector}`);
  return source.slice(at, source.indexOf('}', at));
}

function luminance(hex) {
  const value = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('463 active 只改背景，不改尺寸/位置/边框', () => {
  const active = rule('.account-button--normal:active');
  assert.match(active, /background: var\(--sb-active-bg\)/);
  for (const property of ['width', 'height', 'margin', 'padding', 'border', 'box-shadow', 'transform']) {
    assert.doesNotMatch(active, new RegExp(`(^|\\s)${property}\\s*:`), `active 不得改 ${property}`);
  }
});

test('463 明暗两态按下背景都比悬停更深一档', () => {
  const ab = tokens.accountButtons;
  for (const mode of ['light', 'dark']) {
    const hover = ab.hover[mode];
    const pressed = ab.active[mode];
    assert.notEqual(pressed, hover, `${mode} 按下与悬停可区分`);
    assert.ok(luminance(pressed) < luminance(hover), `${mode} 按下背景更深（不得变亮）`);
  }
  // 组件实际取值的唯一接线：深色取 AB.active.dark，亮色取 AB.active.light。
  const cssVars = source.slice(source.indexOf('cssVars()'), source.indexOf('labels()'));
  assert.match(cssVars, /'--sb-active-bg': this\.dark \? AB\.active\.dark : AB\.active\.light/);
  assert.match(cssVars, /'--sb-hover-bg': this\.dark \? AB\.hover\.dark : AB\.hover\.light/);
});
