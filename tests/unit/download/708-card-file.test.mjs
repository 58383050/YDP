// 708 + 第三阶段裁决：本地文件是否属于某张卡片的唯一判定（fileBelongsToCard）。
// 版本行身份优先；无版本行时按文件名身份（站点 + PID + P 站页码）判定，不跨站、不跨页误认。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileBelongsToCard } from '../../../src/server/waterfall/card-file.js';

test('708 card-file 版本行 id 命中即属于本卡，不看文件名', () => {
  const file = { rel_path: '画师甲/D_999 画师甲.jpg', versionId: 42 };
  const sources = [{ id: 42, source: 'P', sourcePid: '1' }];
  assert.equal(fileBelongsToCard(file, sources, 0), true);
});

test('708 card-file 跨站同号不互相认领', () => {
  const yFile = { rel_path: '画师甲/yande.re 907 画师甲.jpg', versionId: null };
  const pFile = { rel_path: '画师甲/907_p0.jpg', versionId: null };
  const dFile = { rel_path: '画师甲/D_907 画师甲.jpg', versionId: null };
  assert.equal(fileBelongsToCard(yFile, [{ source: 'Y', sourcePid: '907' }], 0), true);
  assert.equal(fileBelongsToCard(pFile, [{ source: 'Y', sourcePid: '907' }], 0), false);
  assert.equal(fileBelongsToCard(yFile, [{ source: 'P', sourcePid: '907' }], 0), false);
  assert.equal(fileBelongsToCard(dFile, [{ source: 'P', sourcePid: '907' }], 0), false);
  assert.equal(fileBelongsToCard(dFile, [{ source: 'D', sourcePid: '907' }], 0), true);
});

test('708 card-file Pixiv 按页码边界认领，不把同作品其他页当作本卡', () => {
  const page0 = { rel_path: '画师甲/907 p0 画师甲.jpg', versionId: null };
  const page1 = { rel_path: '画师甲/907 p1 画师甲.jpg', versionId: null };
  const sources = [{ source: 'P', sourcePid: '907' }];
  assert.equal(fileBelongsToCard(page0, sources, 0), true);
  assert.equal(fileBelongsToCard(page0, sources, 1), false);
  assert.equal(fileBelongsToCard(page1, sources, 1), true);
  assert.equal(fileBelongsToCard(page1, sources, 0), false);
});

test('708 card-file 无版本行且文件名不可解析时不认领', () => {
  assert.equal(fileBelongsToCard({ rel_path: '画师甲/unknown.jpg', versionId: null }, [{ source: 'Y', sourcePid: '907' }], 0), false);
  assert.equal(fileBelongsToCard({ rel_path: '画师甲/yande.re 907 画师甲.jpg', versionId: 7 }, [{ id: 42, source: 'Y', sourcePid: '907' }], 0), true, '无 id 命中时仍按文件名身份判定');
});
