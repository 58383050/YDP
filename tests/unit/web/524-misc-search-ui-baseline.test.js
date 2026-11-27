// B09 整改 r3（F10）：杂图页视觉只取冻结原件 63/64/66 的同类值与悬停对象。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(import.meta.dirname, '../../../src/web/misc-search');
const FILES = ['MiscSearchPage.vue', 'MiscGroupPanel.vue', 'MiscUndecidedZone.vue', 'MiscPendingZone.vue',
  'MiscImageDetail.vue', 'MiscImageRow.vue', 'MiscThumb.vue', 'MiscCandidateList.vue'];
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');
const styleOf = (name) => read(name).slice(read(name).indexOf('<style'));

test('F10 死声明与不可追溯深色值不进入杂图页', () => {
  for (const name of FILES) {
    const style = styleOf(name);
    assert.doesNotMatch(style, /var\(--ms-gap\)|var\(--ms-radius\)|var\(--ms-surface\)/, `${name} 不消费死声明`);
    assert.doesNotMatch(style, /#252525/i, `${name} 不引用基线 63/64/66 之外的深色值`);
  }
  const page = read('MiscSearchPage.vue');
  assert.doesNotMatch(page, /--ms-gap|--ms-radius|--ms-surface/, '页面不再声明无人使用的变量');
});

test('F10 悬停只作用于原件的按钮档，不把整行/静态文字变暗', () => {
  const offenders = [];
  for (const name of FILES) {
    for (const rule of styleOf(name).matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const selector = rule[1].replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (!/opacity\s*:/.test(rule[2])) continue;
      if (selector.includes(':hover')) continue;
      offenders.push(`${name} {${selector}}`);
    }
  }
  assert.deepEqual(offenders, [], 'opacity 只能出现在原件已有的 :hover 按钮档');
  assert.doesNotMatch(read('MiscImageRow.vue'), /\.row:hover/, '整行不继承按钮悬停的变暗语义');
});
