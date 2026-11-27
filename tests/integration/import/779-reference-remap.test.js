import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mergeImport } from '../../../src/server/import/merge.js';
import { planImport } from '../../../src/server/import/plan.js';
import { createBackup } from '../../../src/server/backup/create.js';
import { migrated } from './_database.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';

test('restored work identities link metadata, published records and owned files to destination IDs', t => {
  const db = migrated(t);
  const source = migrated(t);
  const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-import-roundtrip-'));
  t.after(() => fs.rmSync(backupDir, { recursive: true, force: true }));
  db.exec("INSERT INTO work(id,created_at) VALUES (41,1); INSERT INTO artist(id,status) VALUES (51,'confirmed')");
  mergeImport(source, {
    artist: [{ id: 51, status: 'confirmed', source_names: '{}' }],
    work: [{ id: 41, created_at: 12 }, { id: 42, created_at: 13 }],
    work_source: [
      { id: 12, work_id: 41, source: 'Y', source_pid: '88' },
      { id: 13, work_id: 42, source: 'Y', source_pid: '89' },
    ],
    work_meta: [{ work_id: 41, tags_json: '["tag"]', meta_source: 'Y', updated_at: 1 }],
    work_version: [{ id: 35, work_id: 41, source: 'Y', source_pid: '88', created_at: 2 }],
    crawl_round: [{ id: 27, batch_id: 'original', kind: 'incremental', status: 'closed', started_at: 1, ended_at: 2 }],
    crawl_work: [{ id: 10, round_id: 27, work_id: 41, artist_id: 51, source: 'Y', release_state: 'released', settlement: 'settled', created_at: 2 }],
    local_file: [{ id: 63, artist_id: 51, rel_path: 'artist/picture.png', version_id: 35, owned: 1, present: 1 }],
    review_item: [{ id: 99, kind: 'unconfirmed', subject_key: '88', evidence: '[]' }],
    review_decision: [{ id: 100, item_id: 99, payload: '{"mainArtistId":51,"workId":41,"pid":88}', before: '{}' }],
    dpy_marker: [{ artist_id: 51, platform: 'Y', boundary_work_id: 41, updated_at: 10 }],
    similarity_round: [{ id: 19, artist_id: 51, related_round_id: 27, status: 'completed', created_at: 4 }],
    similarity_pair: [{
      artist_id: 51, round_id: 19, work_id: 41, page_key: null, peer_work_id: 42, peer_page_key: null,
      pair_result: 'match', pair_state: 'completed', pair_origin: 'new', created_at: 5,
    }],
  });
  const { file } = createBackup({ db: source, backupDir, kind: 'manual' });
  const { rows, preview } = planImport({ db, file });
  assert.deepEqual(preview.conflicts, []);
  mergeImport(db, rows);
  const row = db.prepare(`
    SELECT s.work_id, c.artist_id, m.tags_json, f.owned
    FROM work_source s JOIN work_meta m USING (work_id)
    JOIN crawl_work c USING (work_id)
    JOIN crawl_round r ON r.id = c.round_id
    JOIN work_version v ON v.work_id = s.work_id
    JOIN local_file f ON f.version_id = v.id AND f.artist_id = c.artist_id
    WHERE r.status = 'closed' AND c.release_state = 'released' AND c.settlement = 'settled'
  `).get();
  assert.ok(row);
  assert.notEqual(row.work_id, 41);
  assert.notEqual(row.artist_id, 51);
  assert.equal(row.tags_json, '["tag"]');
  assert.equal(row.owned, 1);
  assert.deepEqual({ ...db.prepare('SELECT artist_id, boundary_work_id FROM dpy_marker').get() },
    { artist_id: row.artist_id, boundary_work_id: row.work_id });
  const pair = db.prepare('SELECT artist_id, work_id, peer_work_id FROM similarity_pair').get();
  assert.equal(pair.artist_id, row.artist_id);
  assert.ok([pair.work_id, pair.peer_work_id].includes(row.work_id));
  assert.deepEqual(JSON.parse(db.prepare('SELECT payload FROM review_decision').get().payload),
    { mainArtistId: row.artist_id, workId: row.work_id, pid: 88 });
  const waterfall = createWaterfallDomain({
    db,
    identityRepo: createIdentityRepository(db),
    crawlRepo: createCrawlRepository(db),
    libraryRepo: createLibraryRepository(db),
    adapterRegistry: createAdapterRegistry(db),
    clock: Date.now,
  });
  assert.ok(waterfall.repository.cardsOf(row.artist_id).some(card => card.workId === row.work_id));
});
