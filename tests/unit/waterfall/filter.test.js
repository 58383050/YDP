// B05 M1 单元：筛选谓词（seq 4/641/645；判据＝§7 验法、G-CAND-04、GM-017、GM-026）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBlacklist,
  applyDownloadFilter,
  excludeDownloaded,
  onlyUndownloaded,
} from '../../../src/server/waterfall/filter.js';

const card = (tags, owned = null, present = null) => ({ tags, owned, present });

test('4 黑名单只隐藏不删数据', () => {
  // 命中隐藏、未命中保留（G-CAND-04）；输入数组不被修改——不删数据、不停抓取、不改准入。
  const cards = [card(['東方', 'scenery']), card(['touhou']), card(['landscape'])];
  const frozen = JSON.stringify(cards);
  const kept = applyBlacklist(cards, ['東方']);
  assert.deepEqual(kept.map((c) => c.tags), [['touhou'], ['landscape']]);
  assert.equal(JSON.stringify(cards), frozen); // 原序列原样（只隐藏）
  // 名单大小写不敏感（冻结原件 L8038 handleBlacklist 同口径：词小写后与标签全等比对）
  assert.deepEqual(applyBlacklist(cards, ['SCENERY']).length, 2);
  // 用户不配置时不默认屏蔽（GM-082）：空名单全保留（未配置偏好由 parseBlacklistPref 归一为 []）
  assert.deepEqual(applyBlacklist(cards, []).length, 3);
  assert.deepEqual(applyBlacklist(cards, []), cards);
  // 不擅自加成人过滤：名单外的任何标签不因语义被过滤（只有显式名单词命中）
  assert.deepEqual(applyBlacklist(cards, ['r18']).length, 3);
});

test('653 R-18 宽松排除已删除文件', () => {
  const deleted = { ...card([], 1, 0), workId: 'deleted' };
  const unseen = { ...card([]), workId: 'unseen' };
  const kept = applyDownloadFilter([deleted, unseen], { strict: 'lenient' });
  assert.deepEqual(kept, [unseen]);
});

test('641 两谓词互不等价', () => {
  // GM-017：「排除已下载」与「只看未下载」是两个独立谓词，各自语义分别断言；
  // 下载状态排除不等同 DPY 历史边界（谓词输入只有 local_file 事实，无 DPY 输入）。
  const neverOwned = card([], null, null); // 从未取得
  const ownedPresent = card([], 1, 1); // 已取得且在盘
  const ownedDeleted = card([], 1, 0); // 已取得但本地已删除
  // 谓词一「排除已下载」（保留条件）：已取得且在盘 → 隐藏；已删除 → 仍显示（GM-026）
  assert.equal(excludeDownloaded(neverOwned), true);
  assert.equal(excludeDownloaded(ownedPresent), false);
  assert.equal(excludeDownloaded(ownedDeleted), true);
  // 谓词二「只看未下载」（保留条件）：只保留从未取得的卡
  assert.equal(onlyUndownloaded(neverOwned), true);
  assert.equal(onlyUndownloaded(ownedPresent), false);
  assert.equal(onlyUndownloaded(ownedDeleted), false);
  // 互不等价：对「已取得但文件已删」的卡结论相反
  assert.notEqual(excludeDownloaded(ownedDeleted), onlyUndownloaded(ownedDeleted));
});
