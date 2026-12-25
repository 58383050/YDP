import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, expect, shot } from '../fixtures/proof.js';
import { startMainServer } from '../fixtures/main-server.js';
import { listenFree } from '../../integration/_listen.js';

const PNG_2PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC',
  'base64',
);

const libraryRoot = (root) => path.join(root, 'library');
const dataDir = (root) => path.join(root, 'data');

function withDb(root, read) {
  const db = new DatabaseSync(path.join(dataDir(root), 'r275.db'));
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    return read(db);
  } finally {
    db.close();
  }
}

function persistentSnapshot(db, libRoot) {
  const rows = (table) => db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map((row) => ({ ...row }));
  const fileNames = fs.readdirSync(libRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(libRoot, path.join(entry.parentPath, entry.name)))
    .sort();
  return {
    selection: rows('artist_selection'),
    review: { items: rows('review_item'), decisions: rows('review_decision') },
    crawl: {
      rounds: rows('crawl_round'),
      tasks: rows('crawl_task'),
      events: rows('crawl_task_event'),
      works: rows('crawl_work'),
      stats: rows('crawl_round_stat'),
      rescans: rows('rescan_queue'),
      participation: rows('crawl_participation'),
    },
    download: {
      tasks: rows('download_task'),
      deferred: rows('download_deferred'),
      records: rows('local_file'),
      files: fileNames.map((name) => ({ name, bytes: fs.readFileSync(path.join(libRoot, name)) })),
    },
    prefs: rows('ui_pref'),
  };
}

const snapshot = (root) => withDb(root, (db) => persistentSnapshot(db, libraryRoot(root)));

function seed(root) {
  return withDb(root, (db) => {
    db.exec('DELETE FROM crawl_round');
    const createArtist = (name) => {
      const id = Number(db.prepare(`INSERT INTO artist (status) VALUES ('confirmed')`).run().lastInsertRowid);
      db.prepare(
        `INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, 'current', 'manual', 0)`,
      ).run(id, name);
      return id;
    };
    const normal = createArtist('Previous keyword');
    const exceptional = createArtist('Another artist');
    db.prepare(
      `INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence)
       VALUES (?, 'P', '12345', '', 'pending_archive', 'manual', '[]')`,
    ).run(exceptional);
    db.prepare(`INSERT INTO artist_selection (artist_id) VALUES (?)`).run(normal);

    const itemId = Number(
      db.prepare(
        `INSERT INTO review_item (kind, subject_key, evidence, status) VALUES ('source_conflict', 'resolved-before-restart', '[]', 'resolved')`,
      ).run().lastInsertRowid,
    );
    db.prepare(
      `INSERT INTO review_decision (item_id, verdict, payload) VALUES (?, 'confirm', '{}')`,
    ).run(itemId);

    const now = 1700000000000;
    const roundId = Number(
      db.prepare(
        `INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('snapshot-batch', 'incremental', 'closed', ?, ?)`,
      ).run(now, now).lastInsertRowid,
    );
    const taskId = Number(
      db.prepare(
        `INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, fail_count, created_at, updated_at)
         VALUES (?, ?, 1, 'incremental', 'done', 0, ?, ?)`,
      ).run(roundId, normal, now, now).lastInsertRowid,
    );
    const workId = Number(db.prepare(`INSERT INTO work (created_at) VALUES (?)`).run(now).lastInsertRowid);
    db.prepare(
      `INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at)
       VALUES (?, 'Y', ?, ?, 'released', ?)`,
    ).run(roundId, workId, normal, now);
    db.prepare(
      `INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, 'released', ?)`,
    ).run(taskId, now, JSON.stringify({ workId }));

    const targetRelPath = 'artist/download.png';
    const file = path.join(libraryRoot(root), targetRelPath);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, PNG_2PX);
    db.prepare(
      `INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)`,
    ).run(normal, targetRelPath);
    db.prepare(
      `INSERT INTO download_task
         (artist_id, work_id, page_index, url, ext, target_rel_path, status, attempts, run_epoch, file_size, created_at, updated_at, completed_at)
       VALUES (?, ?, 0, 'https://example.invalid/download.png', 'png', ?, 'completed', 1, 1, ?, ?, ?, ?)`,
    ).run(normal, workId, targetRelPath, PNG_2PX.length, now, now, now);
    db.prepare(
      `INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)`,
    ).run(normal, path.posix.dirname(targetRelPath));

    const setPref = db.prepare(
      `INSERT INTO ui_pref (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    );
    setPref.run('waterfall_strict', 'strict');
    setPref.run('waterfall_columns', '3');
    setPref.run('task_split_ratio', '0.8');
    setPref.run('waterfall_theme', 'dark');
    return { normal, exceptional };
  });
}

test('SUP-13 同源同库重启保留五类持久数据并清空搜索', async ({ page }, testInfo) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-sup13-app-'));
  let run;
  try {
    const serverOpts = (port) => ({ dataDir: dataDir(root), libraryRoot: libraryRoot(root), port });
    const init = await startMainServer(root, serverOpts());
    await init.close();
    const ids = seed(root);

    const reserve = http.createServer();
    const port = await listenFree(reserve);
    await new Promise((resolve) => reserve.close(resolve));
    const origin = `http://127.0.0.1:${port}`;
    const search = page.getByTestId('panel-search');
    const row = (id) => page.getByTestId(`artist-row-a${id}`);
    async function open() {
      await page.goto(origin);
      const panelResponse = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/artist-panel' && r.ok());
      await page.getByTestId('panel-toggle').click();
      await panelResponse;
      await expect(row(ids.normal)).toBeVisible();
      await expect(row(ids.exceptional)).toBeVisible();
    }

    run = await startMainServer(root, serverOpts(port));
    await open();
    await expect.poll(() => withDb(root, (db) => db.prepare(
      `SELECT * FROM crawl_round WHERE kind = 'incremental' AND status != 'closed' ORDER BY id DESC LIMIT 1`,
    ).get() ?? null)).toMatchObject({ kind: 'incremental' });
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
    await run.close();
    run = null;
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
    run = await startMainServer(root, serverOpts(port));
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
    await run.close();
    run = null;
    expect(snapshot(root)).toEqual(before);
  } finally {
    await run?.close();
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
