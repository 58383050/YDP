// 804：展示无本地文件作品及可确定的历史；只有用户勾选后下载，支持全选；面板拆分外壳与两子组件及 API 接线。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('804 补回面板入口、外壳编排与双子组件职责拆分（缺图清单 + 待确认审核）', () => {
  const filter = read('src/web/waterfall/ViewFilterControl.vue');
  assert.match(filter, /data-testid="filter-restore"/);
  assert.match(filter, /setRestorePanelOpen\(true\)/);
  const app = read('src/web/App.vue');
  assert.match(app, /<RestorePanel v-if="restorePanelOpen"/);
  assert.match(app, /isRestorePanelOpen/);

  const shell = read('src/web/restore/RestorePanel.vue');
  assert.match(shell, /<RestoreMissingList/);
  assert.match(shell, /<RestorePendingReview/);

  const missing = read('src/web/restore/RestoreMissingList.vue');
  const grid = read('src/web/restore/RestoreGrid.vue');
  const card = read('src/web/restore/RestoreCard.vue');
  // 503：清单主视图＝缩略图卡片网格；逐项展示在卡片，筛选与勾选操作仍在清单组件。
  assert.match(missing, /<RestoreGrid /);
  assert.match(grid, /<RestoreCard/);
  assert.match(grid, /data-testid="restore-missing-list"/);
  for (const id of ['restore-missing-item', 'restore-item-history', 'restore-item-source']) {
    assert.match(card, new RegExp(`data-testid="${id}"`), id);
  }
  assert.match(card, /item\.recorded/);
  for (const id of [
    'restore-selected-count',
    'restore-select-visible',
    'restore-deselect-visible',
    'restore-clear-all',
    'restore-download',
  ]) {
    assert.match(missing, new RegExp(`data-testid="${id}"`), id);
  }
  assert.match(missing, /summaryOf\(this\.selected, this\.visible\)/);
  assert.match(missing, /requestRestoreDownload\(downloadBody\(/);
  assert.equal(/window\.confirm|[^a-zA-Z]confirm\(/.test(missing + grid + card), false, '809 直接下载无二次确认');

  const review = read('src/web/restore/RestorePendingReview.vue');
  for (const id of [
    'restore-pending-list',
    'restore-pending-preview',
    'restore-pending-confirm',
    'restore-pending-discard',
    'restore-pending-retry',
  ]) {
    assert.match(review, new RegExp(`data-testid="${id}"`), id);
  }
  assert.match(review, /fetchPendingContent/);
  assert.match(review, /act\(confirmPending, p\)/);
  assert.match(review, /act\(discardPending, p\)/);
  assert.match(review, /act\(retryPending, p\)/);
});

test('804 前端请求封装：端点与方法与服务端路由一致（含 content 预览读取与 retry 空载荷）', async (t) => {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, method: init?.method ?? 'GET', body: init?.body });
    return {
      ok: true,
      headers: { get: () => (url.endsWith('/content') ? 'text/plain; charset=utf-8' : 'application/json') },
      json: async () => ({}),
      text: async () => '<html>blocked</html>',
    };
  };
  t.after(() => {
    globalThis.fetch = original;
  });
  const api = await import('../../../src/web/restore/restore-api.js');
  await api.fetchMissing();
  await api.fetchPending();
  await api.requestRestoreDownload({ items: [{ workId: 1, pageKey: 'p0' }] });
  await api.confirmPending(7);
  await api.discardPending(7);
  await api.retryPending(7);
  const content = await api.fetchPendingContent(7);
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url}`),
    [
      'GET /api/restore/missing',
      'GET /api/restore/pending',
      'POST /api/restore/download',
      'POST /api/restore/pending/7/confirm',
      'POST /api/restore/pending/7/discard',
      'POST /api/restore/pending/7/retry',
      'GET /api/restore/pending/7/content',
    ],
  );
  assert.equal(calls[5].body, '{}');
  assert.deepEqual(content, { kind: 'text', text: '<html>blocked</html>' });
});
