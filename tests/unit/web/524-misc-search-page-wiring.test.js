// B09 整改 r2b：页面装配的三条事实由模板原文与模型输出共同钉住——
// ① 分组 key 用来源限定 rowKey（同 ID 不同来源不塌缩）；② 展开状态按 rowKey 记；
// ③ 新元素样式只取冻结原件同类值（不自造透明度/间距）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resultZones } from '../../../src/web/misc-search/result-model.js';

const DIR = path.resolve(import.meta.dirname, '../../../src/web/misc-search');
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');

function group(sourceId, imageId) {
  return {
    key: `${sourceId}|dup`,
    artist: { id: 'dup', name: '同名' },
    images: [{
      imageId,
      ordinal: imageId,
      relPath: `p/${imageId}.png`,
      sha256: `h-${imageId}`,
      status: 'verified',
      verifiedSourceId: sourceId,
      verifiedArtist: { id: 'dup', name: '同名' },
      originalUrl: `post/${imageId}`,
      failureReason: null,
      attempts: [],
      notQueried: [],
    }],
    viewArtist: { state: 'unregistered', platform: null, accountUid: null, artist: { id: 'dup', name: '同名' } },
  };
}

test('524 页面分组 key 与展开状态都用来源限定 rowKey：同 ID 两来源互不影响', () => {
  const zones = resultZones({ groups: [group('yande', 1), group('saucenao', 2)], counts: { verified: 2 } });
  assert.equal(zones.groups.length, 2);
  assert.equal(new Set(zones.groups.map((entry) => entry.rowKey)).size, 2);

  const panel = read('MiscGroupPanel.vue');
  assert.match(panel, /:key="group\.rowKey"/, '渲染 key 用来源限定标识');
  assert.match(panel, /:data-group-key="group\.rowKey"/, '行上带来源限定标识');
  assert.match(panel, /openKeys\.includes\(group\.rowKey\)/, '展开状态按 rowKey 判定');
  assert.match(panel, /\$emit\('toggle', group\.rowKey\)/, '切换按 rowKey 上抛');

  const page = read('MiscSearchPage.vue');
  assert.doesNotMatch(page, /group\.stableId/, '页面不再把来源限定标识降为裸 ID');
  assert.match(page, /openKeys: \[\]/);
});

test('524 新元素样式只取原件同类值：不出现自造透明度与间距组合', () => {
  const files = ['MiscSearchPage.vue', 'MiscGroupPanel.vue', 'MiscUndecidedZone.vue', 'MiscImageDetail.vue',
    'MiscImageRow.vue', 'MiscThumb.vue', 'MiscCandidateList.vue'];
  const banned = /opacity:\s*(0?\.45|0?\.75|0?\.7)\b|gap:\s*2px\s+12px/;
  for (const name of files) {
    const text = read(name);
    const style = text.slice(text.indexOf('<style'));
    assert.doesNotMatch(style, banned, `${name} 不得自造原件没有的透明度/间距值`);
    assert.doesNotMatch(style, /https?:\/\//, `${name} 样式不得引用外链资源`);
  }
});

test('524 新元素每个间距/圆角/透明度取值都能在冻结原件样式里找到同值', () => {
  const frozen = fs.readFileSync(
    path.resolve(import.meta.dirname, '../../../sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js'),
    'utf8',
  ).split(/\r?\n/).slice(62, 66).join('');
  // 原件 63/64/66 行实际出现的间距、圆角、透明度刻度（逐字；0/2px 见
  // `.posts-image-wh{padding:0 8px}` 与 `.posts-image-type{padding:2px 4px}`）。
  const allowed = new Set(['0', '2px', '4px', '8px', '0.8']);
  const files = ['MiscSearchPage.vue', 'MiscGroupPanel.vue', 'MiscUndecidedZone.vue', 'MiscImageDetail.vue',
    'MiscImageRow.vue', 'MiscThumb.vue', 'MiscCandidateList.vue'];
  const DECL = /(?:^|\n)\s*(gap|row-gap|column-gap|border-radius|opacity|padding|padding-top)\s*:\s*([^;]+);/g;
  const offenders = [];
  for (const name of files) {
    const text = read(name);
    const style = text.slice(text.indexOf('<style'));
    for (const match of style.matchAll(DECL)) {
      const value = match[2].replace(/\/\*[\s\S]*$/, '').trim();
      if (value.startsWith('var(') || value === 'inherit') continue;
      const numbers = value.match(/\d+(?:\.\d+)?(?:px)?/g) ?? [];
      for (const number of numbers) {
        const literal = number.endsWith('px') ? number : number;
        if (allowed.has(literal)) continue;
        offenders.push(`${name} ${match[1]}:${literal}`);
      }
    }
  }
  assert.deepEqual(offenders, [], '取值不在原件刻度内（8px / 4px / opacity .8）');
  assert.match(frozen, /gap:8px/, '原件确实含 8px 间距刻度');
  assert.match(frozen, /border-radius:4px/, '原件确实含 4px 圆角刻度');
  assert.match(frozen, /opacity:\.8/, '原件确实含 .8 悬停透明度');
});

test('524 页面不再含 !action.enabled 死分支（r2a 移交项）', () => {
  const files = fs.readdirSync(DIR).filter((name) => name.endsWith('.vue') || name.endsWith('.js'));
  const offenders = files.filter((name) => read(name).includes('action.enabled'));
  assert.deepEqual(offenders, []);
});

test('524 图行与详情都渲染逐图缩略图，失败态可区分且地址只来自 thumbUrlOf', () => {
  const row = read('MiscImageRow.vue');
  const detail = read('MiscImageDetail.vue');
  const thumb = read('MiscThumb.vue');
  assert.match(row, /<MiscThumb :batch-id="batchId" :image-id="image\.imageId" \/>/, '分组展开/未核实区的图行带缩略图');
  assert.match(detail, /<MiscThumb :batch-id="batchId" :image-id="image\.imageId" \/>/, '详情带缩略图');
  assert.match(thumb, /@error="failed = true"/, '加载失败切到可区分状态');
  assert.match(thumb, /data-testid="misc-thumb-failed"/, '失败态有独立落点，不是空白');
  assert.doesNotMatch(thumb, /https?:\/\//, '缩略图不引用外链');
  assert.match(thumb, /thumbUrlOf\(this\.batchId, this\.imageId\)/, '地址只由 thumbUrlOf 构造');
});
