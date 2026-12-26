import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export function seedCrawlDownloadAndPrefs(db, root, artistId) {
  const now = 1700000000000;
  const roundId = Number(
    db.prepare(
      "INSERT INTO crawl_round (batch_id, kind, status, started_at, ended_at) VALUES ('snapshot-batch', 'incremental', 'closed', ?, ?)",
    ).run(now, now).lastInsertRowid,
  );
  const taskId = Number(
    db.prepare(
      "INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, created_at, updated_at) VALUES (?, ?, 1, 'incremental', 'done', ?, ?)",
    ).run(roundId, artistId, now, now).lastInsertRowid,
  );
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(now).lastInsertRowid);
  db.prepare(
    "INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at, released_at) VALUES (?, 'Y', ?, ?, 'released', ?, ?)",
  ).run(roundId, workId, artistId, now, now);
  db.prepare(
    "INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, 'released', ?)",
  ).run(taskId, now, JSON.stringify({ workId }));

  const targetRelPath = 'artist/download.png';
  const bytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC',
    'base64',
  );
  const file = path.join(root, targetRelPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);

  db.prepare(
    `INSERT INTO download_task
      (artist_id, work_id, page_index, url, ext, target_rel_path, status, attempts, run_epoch, file_size, created_at, updated_at, completed_at)
     VALUES (?, ?, 0, 'https://example.invalid/download.png', 'png', ?, 'completed', 1, 1, ?, ?, ?, ?)`,
  ).run(artistId, workId, targetRelPath, bytes.length, now, now, now);
  db.prepare(
    'INSERT INTO local_file (artist_id, rel_path, present, owned) VALUES (?, ?, 1, 1)',
  ).run(artistId, targetRelPath);

  const setPref = db.prepare(
    'INSERT INTO ui_pref (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  );
  setPref.run('waterfall_strict', 'strict');
  setPref.run('waterfall_columns', '3');
  setPref.run('task_split_ratio', '0.8');
  setPref.run('waterfall_theme', 'dark');
  assert.equal(fs.existsSync(file), true);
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
