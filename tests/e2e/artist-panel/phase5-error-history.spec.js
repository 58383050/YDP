import { test, expect } from '@playwright/test';
import { startM3Env } from '../fixtures/m3-env.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createArtistCrawlRead } from '../../../src/server/crawl/artist-panel-read.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createTaskServices } from '../../../src/server/crawl/task-routes.js';
import { createNotificationWiring } from '../../../src/server/wiring/notification-domain.js';

const NOW = 1_700_000_000_000;

function seedErrorHistory(env) {
  const { db, identityRepo } = env;
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setCurrentName(artistId, '阶段五错误画师', 'manual');

  const repository = createCrawlRepository(db);
  createRescanQueue({ repository, clock: () => NOW }).submit(artistId);
  const queueRow = repository.listRescanByStatus(['queued'])[0];
  let clockNow = NOW + 500;
  const scheduler = createScheduler({
    repository,
    isSelected: () => true,
    clock: () => clockNow,
  });

  const firstRound = repository.createRound({
    batchId: 'phase5-error-history-1',
    kind: 'full-rescan',
    startedAt: NOW,
  });
  const firstTask = repository.createTask({
    roundId: firstRound.id,
    artistId,
    tier: 1,
    scope: 'full_history',
    now: NOW,
  });
  repository.recordRescanExecution(queueRow.id, firstRound.id);
  scheduler.failRetryable(firstTask, 'timeout', 'fetch');

  clockNow = NOW + 2_000;
  const secondRound = repository.createRound({
    batchId: 'phase5-error-history-2',
    kind: 'full-rescan',
    startedAt: NOW + 1_000,
  });
  const secondTask = repository.createTask({
    roundId: secondRound.id,
    artistId,
    tier: 1,
    scope: 'full_history',
    now: NOW + 1_500,
  });
  repository.recordRescanExecution(queueRow.id, secondRound.id);
  scheduler.failRetryable(secondTask, 'timeout', 'fetch');

  return {
    artistId,
    firstRoundId: firstRound.id,
    firstTaskId: firstTask.id,
    secondTaskId: secondTask.id,
  };
}

async function startErrorEnv() {
  return startM3Env({
    panelDeps: ({ db }) => ({
      readCrawl: () => createArtistCrawlRead(db),
    }),
    extraRoutes: ({ db, dir, identityRepo, review }) => {
      const crawlRepo = createCrawlRepository(db);
      const taskRoutes = createTaskServices({
        db,
        repository: crawlRepo,
        listVersions: createVersions(db).listByWork,
        artistName: (id) => identityRepo.currentName(id),
        clock: () => Date.now(),
      });
      const notificationRoutes = createNotificationWiring({
        db,
        repo: identityRepo,
        review,
        crawlRepo,
        download: {
          restore: { pending: { list: () => [] } },
          panel: () => ({ running: [] }),
        },
        dpyRepository: { listUnresolvedTargets: () => [] },
        platformRepo: { listAccounts: () => [] },
        dataDir: dir,
        faultNotices: () => [],
        publish: () => {},
        clock: () => Date.now(),
      });
      return [...taskRoutes, ...notificationRoutes];
    },
  });
}

test('1054/F-05 主行显示当前错误与合计次数，旧失败不出现在主行入口', async ({ page }) => {
  const env = await startErrorEnv();
  try {
    const ids = seedErrorHistory(env);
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

test('1054/F-05 当前错误进入最新任务，旧失败保留在任务历史详情', async ({ page }) => {
  const env = await startErrorEnv();
  try {
    const ids = seedErrorHistory(env);
    await page.goto(env.baseUrl);
    await page.getByTestId('panel-toggle').click();

    const row = page.getByTestId(`artist-row-a${ids.artistId}`);
    await row.getByTestId(`row-status-${ids.secondTaskId}`).click();
    await expect(page).toHaveURL(new RegExp(`#/dashboard/task/${ids.secondTaskId}$`));
    await expect(page.getByTestId('task-detail-id')).toContainText(`#${ids.secondTaskId}`);

    await page.getByTestId('task-group-head-history').click();
    await expect(page.getByTestId('task-history')).toBeVisible();
    await page.getByTestId(`task-history-head-${ids.firstRoundId}`).click();
    await expect(page.getByTestId(`task-history-detail-${ids.firstRoundId}`)).toContainText(`任务 #${ids.firstTaskId}`);
  } finally {
    await page.close();
    await env.close();
  }
});

test('1054/B04 通知卡合合同一错误并指向最新任务', async ({ page }) => {
  const env = await startErrorEnv();
  try {
    const ids = seedErrorHistory(env);
    await page.goto(env.baseUrl);
    await expect(page.getByTestId('notification-handle')).toBeVisible();
    await page.getByTestId('notification-handle').evaluate((button) => button.click());

    const card = page.locator('[data-code="B04"]');
    await expect(card).toBeVisible();
    await expect(card.getByTestId('notification-detail')).toContainText('2 次');
    await card.getByTestId('notification-main').click();
    await expect(page).toHaveURL(new RegExp(`#/dashboard/task/${ids.secondTaskId}$`));
  } finally {
    await page.close();
    await env.close();
  }
});
