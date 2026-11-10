// seq 493（G-CAND-514 §3）Y/P 来源链接与作者 UID 的唯一实现单元测试（src/server/attribution/source-links.js）。
// URL 模板出处＝冻结原件（yande.re/danbooru booru 注册表 postView、pixiv 6370 行），本测试锁定拼装口径。
// 读面派生（review.js listView）：来源条目携 href、事项携 authorUid 字段；export/import 台账不携带。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceHref, authorUidField } from '../../../src/server/attribution/source-links.js';

test('493 sourceHref：y/p/d 三键按冻结原件模板拼真实作品页', () => {
  assert.equal(sourceHref({ type: 'source', platform: 'y', sourceWorkId: '70001' }), 'https://yande.re/post/show/70001');
  assert.equal(sourceHref({ type: 'source', platform: 'p', sourceWorkId: '82001' }), 'https://pixiv.net/artworks/82001');
  assert.equal(sourceHref({ type: 'source', platform: 'd', sourceWorkId: '93001' }), 'https://danbooru.donmai.us/posts/93001');
});

test('493 sourceHref：平台不在册、缺 sourceWorkId → undefined（不可用，不拼假链接）', () => {
  // 类型判定＝调用方契约已保证（review.js listView 仅在 e.type==='source' 分支调用，B09：
  // 不重复检查上层已保证的不变量）——本断言只携 platform/sourceWorkId 即须成立（旧版在函数内
  // 重复判 type 会在这里返回 undefined，成为可失败的修前红断言）。
  assert.equal(sourceHref({ platform: 'y', sourceWorkId: '70001' }), 'https://yande.re/post/show/70001');
  assert.equal(sourceHref({ platform: 'q', sourceWorkId: 'zz' }), undefined);
  assert.equal(sourceHref({ platform: 'y' }), undefined);
  assert.equal(sourceHref({ platform: 'y', sourceWorkId: '' }), undefined);
});

test('493 authorUidField：取记录自身 coop 证据的 authorUid（逐条字段）', () => {
  assert.deepEqual(authorUidField({ evidence: [{ type: 'coop', authorUid: 'u-1' }] }), { present: true, value: 'u-1' });
  assert.deepEqual(
    authorUidField({ evidence: [{ type: 'source', platform: 'y', sourceWorkId: '1' }, { type: 'coop', authorUid: 'u-2' }] }),
    { present: true, value: 'u-2' },
  );
});

test('493 authorUidField：coop 缺 UID → present+null（不可用）；无 coop → 字段位不存在', () => {
  assert.deepEqual(authorUidField({ evidence: [{ type: 'coop' }] }), { present: true, value: null });
  assert.deepEqual(authorUidField({ evidence: [{ type: 'source', platform: 'y', sourceWorkId: '1' }] }), { present: false, value: null });
  assert.deepEqual(authorUidField({ evidence: [] }), { present: false, value: null });
});
