import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { startApp } from '../../integration/settings/_app-process.mjs';
import { PNG_2PX } from '../fixtures/waterfall-env.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';

test('1098 local selection displays a verified on-disk cover with no errors before similarity has a round', async ({ page }, testInfo) => {
  let close;
  try {
    const { db, baseUrl, request } = await startApp({ after: (cleanup) => { close = cleanup; } }, {
      async prepare(libraryRoot) {
        const folder = path.join(libraryRoot, 'sample');
        await fs.mkdir(folder, { recursive: true });
        await fs.writeFile(path.join(folder, '123 sample.png'), PNG_2PX);
      },
    });
    expect((await request('POST', '/api/library/rescan')).status).toBe(200);
    const identity = createIdentityRepository(db);
    const library = createLibraryRepository(db);
    const artistId = library.findFolderByRelPath('sample').artist_id;
    const empty = await request('GET', `/api/waterfall?artistId=${artistId}`);
    expect(empty.body.items).toEqual([]);
    const now = Date.now();
    const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid;
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Y', '123', 'available')").run(workId);
    createVersions(db).insertVersion({
      workId, source: 'Y', sourcePid: '123', resolution: '2x2', contentKey: contentKeyOfBytes(PNG_2PX), now,
    });
    const crawl = createCrawlRepository(db);
    const round = crawl.createRound({ batchId: 'local-verified', kind: 'incremental', startedAt: now });
    crawl.recordWork({ roundId: round.id, source: 'Y', workId, artistId, releaseState: 'released', now });
    // A locally available file with no acquired-state fact stays visible in lenient mode.
    // The initial scan marked its imported original owned; the test fixture models local cover reuse independently.
    library.upsertFile({ artistId, relPath: 'sample/123 sample.png', contentKey: contentKeyOfBytes(PNG_2PX) });
    identity.setSelection(artistId, false);

    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(baseUrl);
    const panel = page.getByTestId('artist-panel');
    if (!await panel.isVisible()) await page.getByTestId('panel-toggle').click();
    const checkbox = panel.getByTestId(`artist-select-a${artistId}`);
    const latest = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/waterfall/similarity/round');
    await checkbox.check();
    expect((await latest).ok()).toBe(true);
    await expect(page.getByTestId('waterfall-card')).toHaveCount(1);
    await expect.poll(() => page.locator('img[data-testid="card-cover"]').evaluate((image) => image.naturalWidth)).toBe(2);
    expect(errors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('verified-local-cover.png') });
  } finally {
    await close?.();
  }
});
