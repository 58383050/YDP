import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { test, expect, shot } from '../fixtures/proof.js';
import { startMainServer } from '../fixtures/main-server.js';

function seedArtists(root, libraryRoot) {
  const db = openDatabase(path.join(root, 'r275.db'));
  try {
    migrate(db);
    const identity = createIdentityRepository(db);
    const library = createLibraryRepository(db);
    library.ensureConfig(libraryRoot, path.join(root, 'backup'));
    const rows = [
      { name: 'Artist 10', date: new Date('2026-11-10T00:00:00Z') },
      { name: 'Artist 2', date: new Date('2026-11-02T00:00:00Z') },
      { name: 'Local 1' },
    ];
    for (const [index, row] of rows.entries()) {
      const artistId = identity.createArtist({ status: 'confirmed' });
      identity.setCurrentName(artistId, row.name, 'manual');
      if (row.date) {
        // 实际目录名与显示名不同，以图库的登记路径为准。
        const relPath = `folder-${index}`;
        const dir = path.join(libraryRoot, relPath);
        fs.mkdirSync(dir, { recursive: true });
        fs.utimesSync(dir, row.date, row.date);
        library.upsertFolder({ artistId, relPath });
      }
    }
    return Object.fromEntries(rows.map(({ name, date }) => [name, date?.getTime() ?? null]));
  } finally {
    db.close();
  }
}

test('669 R-20 同一输入框实时筛本地画师，右侧切换用户名与真实文件夹日期排序', async ({ page }, testInfo) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-panel-sort-'));
  const libraryRoot = path.join(root, 'library');
  let server;
  try {
    const expectedDates = seedArtists(root, libraryRoot);
    server = await startMainServer(root);
    await page.goto(server.baseUrl);
    const panelResponse = page.waitForResponse(`${server.baseUrl}/api/artist-panel`);
    await page.getByTestId('panel-toggle').click();
    const { artists } = await (await panelResponse).json();
    expect(Object.fromEntries(artists.map(({ name, folderModifiedAt }) => [name, folderModifiedAt]))).toEqual(expectedDates);
    const panel = page.getByTestId('artist-panel');
    const search = panel.getByRole('searchbox');
    const sort = panel.getByRole('combobox', { name: '排序方式' });
    const names = panel.getByTestId(/^artist-name-a\d+$/);
    await expect(search).toHaveCount(1);
    expect((await search.boundingBox()).x).toBeLessThan((await sort.boundingBox()).x);
    await expect(sort.locator('option')).toHaveText(['用户名', '文件夹修改日期']);
    await expect(names).toHaveText(['Artist 2', 'Artist 10', 'Local 1']);
    await shot(testInfo, page, 'username');

    await sort.selectOption('date');
    await expect(names).toHaveText(['Artist 10', 'Artist 2', 'Local 1']);
    await shot(testInfo, page, 'folder-date');

    await search.fill('aRtIsT');
    await expect(names).toHaveText(['Artist 10', 'Artist 2']);
    await shot(testInfo, page, 'live-filter');

    await search.clear();
    await expect(names).toHaveText(['Artist 10', 'Artist 2', 'Local 1']);
    await expect(panel.getByRole('checkbox', { checked: true })).toHaveCount(0);
  } finally {
    await server?.close();
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
