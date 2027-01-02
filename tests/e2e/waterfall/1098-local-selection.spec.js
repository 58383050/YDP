import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { startServer } from '../../helpers/server-contract.mjs';
import { PNG_2PX } from '../fixtures/waterfall-env.js';

const md5Hex = (bytes) => crypto.createHash('md5').update(bytes).digest('hex');

test('1098 local selection displays a verified on-disk cover with no errors before similarity has a round', async ({ page }, testInfo) => {
  const cleanups = [];
  const t = { after: (fn) => cleanups.push(fn) };
  try {
    const server = await startServer(t, {
      prefix: 'r275-local-sel-',
      async prepare({ libraryRoot }) {
        const folder = path.join(libraryRoot, 'sample');
        await fs.mkdir(folder, { recursive: true });
        await fs.writeFile(path.join(folder, '123 sample.png'), PNG_2PX);
      },
    });
    const { baseUrl, request } = server;
    // 等待启动期图库核验完成，避免 startup.library_verify 并发重扫把下面手动置为 owned=0 的本地文件覆写回 owned=1。
    await expect.poll(() => server.stdout, { timeout: 15000 }).toContain('library startup scan completed');
    expect((await request('POST', '/api/library/rescan')).status).toBe(200);
    const db = server.openDb();
    const artistId = db.prepare(`SELECT artist_id FROM artist_folder WHERE rel_path = 'sample'`).get().artist_id;
    const empty = await request('GET', `/api/waterfall?artistId=${artistId}`);
    expect(empty.body.items).toEqual([]);
    const now = Date.now();
    const contentKey = md5Hex(PNG_2PX);
    const workId = Number(db.prepare(`INSERT INTO work (created_at) VALUES (?)`).run(now).lastInsertRowid);
    db.prepare(`INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, 'Y', '123', 'available')`).run(workId);
    db.prepare(
      `INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at)
       VALUES (?, 'Y', '123', '2x2', ?, NULL, NULL, ?)`,
    ).run(workId, contentKey, now);
    const roundId = Number(
      db.prepare(`INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('local-verified', 'incremental', 'open', ?)`)
        .run(now).lastInsertRowid,
    );
    db.prepare(
      `INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at)
       VALUES (?, 'Y', ?, ?, 'released', ?)`,
    ).run(roundId, workId, artistId, now);
    // A locally available file with no acquired-state fact stays visible in lenient mode.
    // The initial scan marked its imported original owned; the test fixture models local cover reuse independently.
    db.prepare(
      `INSERT INTO local_file (artist_id, rel_path, present, owned, content_key)
       VALUES (?, 'sample/123 sample.png', 1, 0, ?)
       ON CONFLICT(artist_id, rel_path) DO UPDATE SET present = 1, owned = 0, content_key = excluded.content_key`,
    ).run(artistId, contentKey);
    db.prepare(`DELETE FROM artist_selection WHERE artist_id = ?`).run(artistId);
    db.close();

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
    for (const fn of cleanups.reverse()) await fn();
  }
});
