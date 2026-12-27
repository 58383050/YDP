import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { test, expect, shot } from '../fixtures/proof.js';
import { startMainServer } from '../fixtures/main-server.js';

async function initSchema(root) {
  const server = await startMainServer(root);
  await server.close();
}

function seedArtists(root, libraryRoot, extraNames = []) {
  const db = new DatabaseSync(path.join(root, 'r275.db'));
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    db.prepare(
      `INSERT INTO library_config (id, library_root, backup_dir) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET library_root = excluded.library_root, backup_dir = excluded.backup_dir`,
    ).run(libraryRoot, path.join(root, 'backup'));
    const rows = [
      { name: 'Artist 10', date: new Date('2026-11-10T00:00:00Z') },
      { name: 'Artist 2', date: new Date('2026-11-02T00:00:00Z') },
      { name: 'Local 1' },
      { name: '冰芒' },
      { name: 'カナ' },
      { name: 'あお' },
      { name: '46_coffee' },
      { name: '4_ink' },
      ...extraNames.map((name) => ({ name })),
    ];
    for (const [index, row] of rows.entries()) {
      const artistId = Number(
        db.prepare(`INSERT INTO artist (status) VALUES ('confirmed')`).run().lastInsertRowid,
      );
      db.prepare(
        `INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, 'current', 'manual', 0)`,
      ).run(artistId, row.name);
      if (row.date) {
        // 实际目录名与显示名不同，以图库的登记路径为准。
        const relPath = `folder-${index}`;
        const dir = path.join(libraryRoot, relPath);
        fs.mkdirSync(dir, { recursive: true });
        fs.utimesSync(dir, row.date, row.date);
        db.prepare(
          `INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)
           ON CONFLICT(artist_id) DO UPDATE SET rel_path = excluded.rel_path`,
        ).run(artistId, relPath);
      }
    }
    return Object.fromEntries(rows.map(({ name, date }) => [name, date?.getTime() ?? null]));
  } finally {
    db.close();
  }
}

test('654 文件名和同日期顺序使用 Windows 原生比较', async ({ page }, testInfo) => {
  test.skip(process.platform !== 'win32', 'Windows Shell 对照');
  const nativeNames = ['artist-2', 'artist2', 'artist_2', 'artist 2', 'artist10', 'artist02', 'artist002'];
  const expected = JSON.parse(execFileSync('python', ['-c', [
    'import ctypes, functools, json, sys',
    'compare = ctypes.WinDLL("shlwapi").StrCmpLogicalW',
    'compare.argtypes = [ctypes.c_wchar_p] * 2',
    'print(json.dumps(sorted(json.loads(sys.stdin.read()), key=functools.cmp_to_key(compare))))',
  ].join('\n')], { input: JSON.stringify(nativeNames), encoding: 'utf8' }));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-shell-sort-'));
  let server;
  try {
    await initSchema(root);
    seedArtists(root, path.join(root, 'library'), nativeNames);
    server = await startMainServer(root);
    await page.goto(server.baseUrl);
    const panelResponse = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/artist-panel' && r.ok());
    await page.getByTestId('panel-toggle').click();
    await panelResponse;
    const panel = page.getByTestId('artist-panel');
    const rows = panel.getByTestId(/^artist-name-a\d+$/).filter({ hasText: /^artist[-_ ]?0*(?:2|10)$/ });
    await expect(rows).toHaveText(expected);
    await shot(testInfo, page, 'windows-name-order');
    await panel.getByTestId('panel-sort').selectOption('date');
    await expect(rows).toHaveText(expected);
  } finally {
    await server?.close();
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test('669 R-20 同一输入框实时筛本地画师，右侧切换用户名与真实文件夹日期排序', async ({ page }, testInfo) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-panel-sort-'));
  const libraryRoot = path.join(root, 'library');
  let server;
  try {
    await initSchema(root);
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
    await expect(names).toHaveText(['4_ink', '46_coffee', 'Artist 2', 'Artist 10', 'Local 1', 'あお', 'カナ', '冰芒']);
    await shot(testInfo, page, 'username');

    await sort.selectOption('date');
    const byDate = ['Artist 10', 'Artist 2', '4_ink', '46_coffee', 'Local 1', 'あお', 'カナ', '冰芒'];
    await expect(names).toHaveText(byDate);
    await shot(testInfo, page, 'folder-date');

    await search.fill('aRtIsT');
    await expect(names).toHaveText(['Artist 10', 'Artist 2']);
    await shot(testInfo, page, 'live-filter');

    await search.clear();
    await expect(names).toHaveText(byDate);
    await expect(panel.getByRole('checkbox', { checked: true })).toHaveCount(0);
  } finally {
    await server?.close();
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
