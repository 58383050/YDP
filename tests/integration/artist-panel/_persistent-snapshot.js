import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';

export function seedCrawlDownloadAndPrefs(db, root, artistId) {
  const now = 1700000000000;
  const crawl = createCrawlRepository(db);
  const round = crawl.createRound({ batchId: 'snapshot-batch', kind: 'incremental', startedAt: now });
  const task = crawl.createTask({ roundId: round.id, artistId, tier: 1, scope: 'incremental', now });
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  crawl.recordWork({ roundId: round.id, source: 'Y', workId, artistId, releaseState: 'released', now });
  crawl.appendTaskEvent({ taskId: task.id, ts: now, kind: 'released', detail: { workId } });
  crawl.updateTask(task.id, { status: 'done', updatedAt: now });
  crawl.setRoundStatus(round.id, 'closed', { endedAt: now });

  const downloads = createDownloadRepository(db);
  const targetRelPath = 'artist/download.png';
  const downloaded = downloads.createTask({
    artistId, workId, pageIndex: 0, url: 'https://example.invalid/download.png',
    ext: 'png', targetRelPath, runEpoch: 1, now,
  });
  const bytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC',
    'base64',
  );
  const file = path.join(root, targetRelPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
  createLibraryRepository(db).upsertFile({ artistId, relPath: targetRelPath, present: 1, owned: 1 });
  assert.equal(downloads.markRunning(downloaded.id, now), true);
  assert.equal(downloads.complete(downloaded.id, { fileSize: bytes.length, now }), true);

  const prefs = createUiPrefs(db);
  prefs.set('waterfall_strict', 'strict');
  prefs.set('waterfall_columns', '3');
  prefs.set('task_split_ratio', '0.8');
  prefs.set('waterfall_theme', 'dark');
}

export function persistentSnapshot(db, root) {
  // Compare every stored column, including facts omitted by API projections.
  const rows = (table) => db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map((row) => ({ ...row }));
  const fileNames = fs.readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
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
      files: fileNames.map((name) => ({ name, bytes: fs.readFileSync(path.join(root, name)) })),
    },
    prefs: rows('ui_pref'),
  };
}
