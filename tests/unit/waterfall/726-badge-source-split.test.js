// B06 M1 整改 r2-K2（R4-2 输出归属）：下载徽标与来源展示是两个独立输出面。
// 徽标只读服务端 downloadState（跨站同内容共享结果已在 repository.js 合成同一值）；
// 来源展示与外链只读服务端 displaySource＋sources，前端不重判有效性。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';
import { displaySourceRow, sourceIdDisplay } from '../../../src/web/waterfall/source-display.js';
import { tagHref, postPageHref, sourceWorkHref } from '../../../src/web/waterfall/external-links.js';

// 服务端出料形状：displaySource 已按 P>Y>D 与行有效性选好；downloadState 已合成共享结果。
const card = {
  displaySource: 'Y',
  displayRowIndex: 0,
  downloadState: 'downloaded',
  sources: [{
    source: 'Y',
    sourcePid: '123',
    status: 'available',
    siteOrigin: 'https://yande.re',
    originUrl: 'https://www.pixiv.net/artworks/7',
  }],
};

test('726 徽标只读服务端 downloadState：跨站同内容共享结果直接呈现', () => {
  assert.deepEqual(statusBadge(card), { label: '✔ 已保存', kind: 'downloaded' });
  assert.deepEqual(statusBadge({ ...card, downloadState: 'deleted' }), { label: '图片已删除', kind: 'deleted' });
  assert.equal(statusBadge({ ...card, downloadState: 'not_downloaded' }), null);
});

test('726 移走徽标输入：来源展示与三类外链仍各自可构造', () => {
  // 状态事实缺席＝徽标输出失效；来源行与外链不消费该事实，输出不变。
  const withoutBadgeFact = { ...card, downloadState: undefined };
  assert.equal(statusBadge(withoutBadgeFact), null);
  assert.equal(sourceIdDisplay(withoutBadgeFact), 'Y');
  assert.equal(tagHref(withoutBadgeFact, 'blue sky'), 'https://yande.re/post?tags=blue%20sky');
  assert.equal(postPageHref(withoutBadgeFact), 'https://yande.re/post/show/123');
  assert.equal(sourceWorkHref(withoutBadgeFact), 'https://www.pixiv.net/artworks/7');
});

test('726 来源展示只取服务端 displaySource 行：前端不重判行有效性', () => {
  assert.equal(displaySourceRow(card).sourcePid, '123');
  assert.equal(displaySourceRow({ ...card, displayRowIndex: null }), null);
  assert.equal(sourceIdDisplay({ ...card, displayRowIndex: null }), null);
});

test('668 站点角标只展示简称，保留 R34 站点名内的数字', () => {
  for (const [source, label] of Object.entries({
    Y: 'Y', P: 'P', D: 'D', G: 'G', R34: 'R34', TWITTER: 'X', BLUESKY: 'BS', ARTSTATION: 'AS',
    BILIBILI: 'B站', WEIBO: 'WB', NEWGROUNDS: 'NG', LOFTER: 'LOF', TUMBLR: 'T',
    MISSKEY: 'MK', SKEB: 'Skeb', PAWOO: 'PW', DEVIANTART: 'DA',
  })) {
    assert.equal(sourceIdDisplay({ displayRowIndex: 0, sources: [{ source, sourcePid: '123456' }] }), label);
  }
});
