// R-16：封面下载状态角标的文案与状态种类（颜色在卡片样式按 data-status 取 tokens）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';

test('R-16 成功/失败/过程中三组角标', () => {
  assert.deepEqual(statusBadge({ downloadState: 'downloaded' }), { label: '✔ 已保存', kind: 'downloaded' });
  assert.deepEqual(statusBadge({ taskState: 'failed' }), { label: '✘ 下载失败', kind: 'failed' });
  assert.deepEqual(statusBadge({ taskState: 'waiting' }), { label: '等待自动重试…', kind: 'waiting' });
  assert.deepEqual(statusBadge({ taskState: 'pending' }), { label: '排队中…', kind: 'queued' });
  assert.deepEqual(statusBadge({ taskState: 'running' }), { label: '下载中…', kind: 'running' });
});

test('R-16 在办任务优先于本地旧状态；已删仍如实显示', () => {
  assert.deepEqual(
    statusBadge({ downloadState: 'downloaded', taskState: 'running' }),
    { label: '下载中…', kind: 'running' },
  );
  assert.deepEqual(statusBadge({ downloadState: 'deleted' }), { label: '图片已删除', kind: 'deleted' });
  assert.equal(statusBadge({ downloadState: 'not_downloaded' }), null);
});
