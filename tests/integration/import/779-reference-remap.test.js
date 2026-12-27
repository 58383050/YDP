import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { startServer } from '../../helpers/server-contract.mjs';
import { exportDbToBackup, runImportViaHttp } from './_backup-import.js';
import { migrated } from './_database.js';

test('restored work identities link metadata, published records and owned files to destination IDs', async (t) => {
  const source = await migrated(t);
  source.exec(`
    INSERT INTO artist(id, status, source_names) VALUES (51, 'confirmed', '{}');
    INSERT INTO work(id, created_at) VALUES (41, 12), (42, 13);
    INSERT INTO work_source(id, work_id, source, source_pid) VALUES (12, 41, 'Y', '88'), (13, 42, 'Y', '89');
    INSERT INTO work_meta(work_id, tags_json, meta_source, updated_at) VALUES (41, '["tag"]', 'Y', 1);
    INSERT INTO work_version(id, work_id, source, source_pid, created_at) VALUES (35, 41, 'Y', '88', 2);
    INSERT INTO crawl_round(id, batch_id, kind, status, started_at, ended_at)
      VALUES (27, 'original', 'incremental', 'closed', 1, 2);
    INSERT INTO crawl_work(id, round_id, work_id, artist_id, source, release_state, settlement, created_at)
      VALUES (10, 27, 41, 51, 'Y', 'released', 'settled', 2);
    INSERT INTO local_file(id, artist_id, rel_path, version_id, owned, present)
      VALUES (63, 51, 'artist/picture.png', 35, 1, 1);
    INSERT INTO review_item(id, kind, subject_key, evidence) VALUES (99, 'unconfirmed', '88', '[]');
    INSERT INTO review_decision(id, item_id, payload, before)
      VALUES (100, 99, '{"mainArtistId":51,"workId":41,"pid":88}', '{}');
    INSERT INTO dpy_marker(artist_id, platform, boundary_work_id, updated_at) VALUES (51, 'Y', 41, 10);
    INSERT INTO similarity_round(id, artist_id, related_round_id, status, created_at) VALUES (19, 51, 27, 'completed', 4);
    INSERT INTO similarity_pair(artist_id, round_id, work_id, page_key, peer_work_id, peer_page_key, pair_result, pair_state, pair_origin, created_at)
      VALUES (51, 19, 41, NULL, 42, NULL, 'match', 'completed', 'new', 5);
  `);
  const file = await exportDbToBackup(t, source);

  const srv = await startServer(t, {
    prefix: 'r275-779-remap-',
    prepare: async ({ dbFile }) => {
      const target = await migrated(t);
      target.exec("INSERT INTO work(id, created_at) VALUES (41, 1); INSERT INTO artist(id, status) VALUES (51, 'confirmed')");
      target.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      fs.copyFileSync(target.location(), dbFile);
    },
  });

  const { preview, status } = await runImportViaHttp(srv, file);
  assert.equal(status.state, 'done', JSON.stringify({ preview, status }));
  assert.deepEqual(preview.conflicts, []);

  const db = srv.openDb({ readOnly: true });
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
  assert.deepEqual(
    { ...db.prepare('SELECT artist_id, boundary_work_id FROM dpy_marker').get() },
    { artist_id: row.artist_id, boundary_work_id: row.work_id },
  );
  const pair = db.prepare('SELECT artist_id, work_id, peer_work_id FROM similarity_pair').get();
  assert.equal(pair.artist_id, row.artist_id);
  assert.ok([pair.work_id, pair.peer_work_id].includes(row.work_id));
  assert.deepEqual(
    JSON.parse(db.prepare('SELECT payload FROM review_decision').get().payload),
    { mainArtistId: row.artist_id, workId: row.work_id, pid: 88 },
  );

  // Verify the imported work is actually visible via the public waterfall HTTP endpoint.
  const wf = await srv.request('GET', `/api/waterfall?artistId=${row.artist_id}`);
  assert.equal(wf.status, 200, wf.text);
  const items = wf.body.items ?? wf.body.cards ?? [];
  assert.ok(items.some((card) => card.workId === row.work_id), `expected workId ${row.work_id} in waterfall`);
});
