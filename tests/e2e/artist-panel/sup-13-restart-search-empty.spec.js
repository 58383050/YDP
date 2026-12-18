import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { test, expect, shot } from '../fixtures/proof.js';
import { listenFree } from '../../integration/_listen.js';
import { migrate, openDatabase } from '../../../src/server/db.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { persistentSnapshot, seedCrawlDownloadAndPrefs } from '../../integration/artist-panel/_persistent-snapshot.js';

function withDb(root, read) {
  const db = openDatabase(path.join(root, 'data', 'r275.db'));
  try {
    return read(db);
  } finally {
    db.close();
  }
}

const libraryRoot = (root) => path.join(root, 'library');
const snapshot = (root) => withDb(root, (db) => persistentSnapshot(db, libraryRoot(root)));

async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill();
  await exited;
}

function start(root, port) {
  const child = spawn(process.execPath, ['src/server/main.js'], {
    cwd: root,
    env: {
      ...process.env,
      R275_DATA_DIR: path.join(root, 'data'),
      R275_LIBRARY_ROOT: libraryRoot(root),
      R275_PLATFORM_BASE_URL: 'http://127.0.0.1:9',
      R275_PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  return { child, output: () => output };
}

function seed(root) {
  return withDb(root, (db) => {
    migrate(db);
    const repo = createIdentityRepository(db);
    const normal = repo.createArtist({ status: 'confirmed' });
    const exceptional = repo.createArtist({ status: 'confirmed' });
    repo.setCurrentName(normal, 'Previous keyword', 'manual');
    repo.setCurrentName(exceptional, 'Another artist', 'manual');
    const { account } = writeBinding(repo, {
      artistId: exceptional, platform: 'P', accountUid: '12345', origin: 'manual',
    });
    repo.updateAccount(account.id, { status: 'pending_archive' });
    // 历史轮与下载均已完成。异常筛选所需账号不参加抓取，启动只登记并续用空增量轮。
    repo.removeFetchScope(exceptional);
    repo.setSelection(normal, true);
    const review = createAttributionRepository(db);
    const item = review.createItem({ kind: 'source_conflict', subjectKey: 'resolved-before-restart' });
    review.addDecision({ itemId: item.id, verdict: 'confirm' });
    review.setItemStatus(item.id, 'resolved');
    seedCrawlDownloadAndPrefs(db, libraryRoot(root), normal);
    // The downloaded file already belongs to this artist before the startup scan.
    const library = createLibraryRepository(db);
    const [downloaded] = library.listFiles(normal);
    library.upsertFolder({ artistId: normal, relPath: path.posix.dirname(downloaded.rel_path) });
    return { normal, exceptional };
  });
}

test('SUP-13 同源同库重启保留五类持久数据并清空搜索', async ({ page }, testInfo) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-sup13-app-'));
  let run;
  try {
    fs.cpSync('src/server', path.join(root, 'src/server'), { recursive: true });
    fs.cpSync('src/shared', path.join(root, 'src/shared'), { recursive: true });
    fs.writeFileSync(path.join(root, 'package.json'), '{"type":"module"}');
    fs.symlinkSync(path.resolve('node_modules'), path.join(root, 'node_modules'), 'junction');
    fs.cpSync(process.env.R275_E2E_WEB_ROOT ?? 'dist/web', path.join(root, 'dist/web'), { recursive: true });
    const ids = seed(root);
    const reserve = http.createServer();
    const port = await listenFree(reserve);
    await new Promise((resolve) => reserve.close(resolve));
    const origin = `http://127.0.0.1:${port}`;
    const search = page.getByTestId('panel-search');
    const row = (id) => page.getByTestId(`artist-row-a${id}`);
    async function open() {
      await expect.poll(() => run.output(), { message: 'server startup' }).toContain(origin);
      await page.goto(origin);
      await page.getByTestId('panel-toggle').click();
      await expect(row(ids.normal)).toBeVisible();
      await expect(row(ids.exceptional)).toBeVisible();
    }

    run = start(root, port);
    await open();
    await expect.poll(() => withDb(root, (db) => createCrawlRepository(db).findResumableIncrementalRound()))
      .toMatchObject({ kind: 'incremental' });
    await search.fill('Previous keyword');
    await search.press('Enter');
    await expect(row(ids.exceptional)).toHaveCount(0);
    await shot(testInfo, page, 'applied-before-restart');
    await page.getByTestId('exception-entry').click();
    await expect(page.getByTestId('exception-bar')).toBeVisible();
    await page.getByTestId('exception-exit').click();
    await expect(search).toHaveValue('Previous keyword');
    await expect(row(ids.exceptional)).toHaveCount(0);
    await page.getByTestId('exception-entry').click();
    await expect(page.getByTestId('exception-bar')).toBeVisible();
    await stop(run.child);
    const before = snapshot(root);
    expect(before.selection).toHaveLength(1);
    expect(before.review.items).toHaveLength(1);
    expect(before.review.decisions).toHaveLength(1);
    expect(before.crawl.rounds).toHaveLength(2);
    expect(before.crawl.tasks).toHaveLength(1);
    expect(before.download.tasks).toHaveLength(1);
    expect(before.download.files).toHaveLength(1);
    expect(before.prefs).toEqual(expect.arrayContaining([
      { key: 'task_split_ratio', value: '0.8' },
      { key: 'waterfall_theme', value: 'dark' },
    ]));

    const searched = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname === '/api/artist-panel' && url.searchParams.has('q')) searched.push(url.searchParams.get('q'));
    });
    // D003：保留原标签页，先让新进程的通知快照到达，再退出异常筛选。
    const snapshotRead = page.waitForResponse(r => r.url() === origin + '/api/notifications' && r.ok());
    run = start(root, port);
    await snapshotRead;
    await page.getByTestId('exception-exit').click();
    await expect(search).toHaveValue('');
    await expect(row(ids.exceptional)).toBeVisible();
    await expect(row(ids.normal)).toBeVisible();
    await open();
    await expect(search).toHaveValue('');
    await expect(page.getByTestId('exception-bar')).toHaveCount(0);
    await page.getByTestId('exception-entry').click();
    await expect(page.getByTestId('exception-bar')).toBeVisible();
    await page.getByTestId('exception-exit').click();
    await expect(search).toHaveValue('');
    await expect(row(ids.normal)).toBeVisible();
    await expect(row(ids.exceptional)).toBeVisible();
    expect(searched).toEqual([]);
    await shot(testInfo, page, 'empty-after-restart');
    await stop(run.child);
    expect(snapshot(root)).toEqual(before);
  } finally {
    if (run) await stop(run.child);
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
