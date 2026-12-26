import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, expect } from '@playwright/test';
import { startMainServer } from '../fixtures/main-server.js';

const NOW = 1_700_000_000_000;

function seedErrorHistory(dbPath) {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    const artistId = Number(
      db.prepare(`INSERT INTO artist (status) VALUES ('confirmed')`).run().lastInsertRowid,
    );
    db.prepare(
      `INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, 'current', 'manual', 0)`,
    ).run(artistId, '阶段五错误画师');

    const queueId = Number(
      db.prepare(
        `INSERT INTO rescan_queue (artist_id, status, created_at, updated_at) VALUES (?, 'queued', ?, ?)`,
      ).run(artistId, NOW, NOW).lastInsertRowid,
    );

    const insertFailure = (batchId, startedAt, taskAt, failAt) => {
      const roundId = Number(
        db.prepare(
          `INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES (?, 'full-rescan', 'open', ?)`,
        ).run(batchId, startedAt).lastInsertRowid,
      );
      const taskId = Number(
        db.prepare(
          `INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, fail_count, created_at, updated_at)
           VALUES (?, ?, 1, 'full_history', 'queued', 0, ?, ?)`,
        ).run(roundId, artistId, taskAt, taskAt).lastInsertRowid,
      );
      db.prepare(
        `INSERT OR IGNORE INTO rescan_execution_round (rescan_id, round_id) VALUES (?, ?)`,
      ).run(queueId, roundId);
      db.prepare(
        `INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, 'failure', ?)`,
      ).run(taskId, failAt, JSON.stringify({
        reason: 'timeout', type: 'fetch', source: null, chainId: `task-${taskId}-chain-1`,
      }));
      db.prepare(
        `UPDATE crawl_task SET status = 'failed_retryable', fail_count = 1, updated_at = ? WHERE id = ?`,
      ).run(failAt, taskId);
      return { roundId, taskId };
    };

    const first = insertFailure('phase5-error-history-1', NOW, NOW, NOW + 500);
    const second = insertFailure('phase5-error-history-2', NOW + 1_000, NOW + 1_500, NOW + 2_000);

    return {
      artistId,
      firstRoundId: first.roundId,
      firstTaskId: first.taskId,
      secondTaskId: second.taskId,
    };
  } finally {
    db.close();
  }
}

async function startErrorEnv() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-phase5-err-'));
  const server = await startMainServer(root);
  const ids = seedErrorHistory(path.join(root, 'r275.db'));
  return {
    baseUrl: server.baseUrl,
    ids,
    async close() {
      await server.close();
      fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    },
  };
}

test('1054/F-05 主行显示当前错误与合计次数，旧失败不出现在主行入口', async ({ page }) => {
  const env = await startErrorEnv();
  try {
    const { ids } = env;
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();

    const row = page.getByTestId(`artist-row-a${ids.artistId}`);
    const status = row.getByTestId('row-status');
    await expect(row).toBeVisible();
    await expect(status).toContainText('全量重扫失败');
    await expect(status).toContainText('2 次');
    await expect(row.getByTestId(`row-status-${ids.secondTaskId}`)).toHaveAttribute('data-state', 'failed');
    await expect(row.getByTestId(`row-status-${ids.firstTaskId}`)).toHaveCount(0);
  } finally {
    await page.close();
    await env.close();
  }
});

test('1054/F-05 任务详情路由已下线时点击当前错误按钮保留原地并如实提示不可用', async ({ page }) => {
  const env = await startErrorEnv();
  try {
    const { ids } = env;
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();

    const row = page.getByTestId(`artist-row-a${ids.artistId}`);
    const beforeUrl = page.url();
    await row.getByTestId(`row-status-${ids.secondTaskId}`).click();
    await expect(page).toHaveURL(beforeUrl);
    await expect(row.getByTestId('row-status-notice')).toHaveText('该报错已更新或暂不可处理');
  } finally {
    await page.close();
    await env.close();
  }
});

test('1054/B04 通知卡合并同一错误并显示合计次数', async ({ page }) => {
  const env = await startErrorEnv();
  try {
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('notification-handle')).toBeVisible();
    await page.getByTestId('notification-handle').evaluate((button) => button.click());

    const card = page.locator('[data-code="B04"]');
    await expect(card).toBeVisible();
    await expect(card.getByTestId('notification-detail')).toContainText('2 次');
  } finally {
    await page.close();
    await env.close();
  }
});
