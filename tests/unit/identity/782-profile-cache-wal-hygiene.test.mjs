import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase } from '../../../src/server/db.js';
import {
  createProfileCache,
  freshnessCutoff,
  PROFILE_FRESHNESS_MS,
} from '../../../src/server/identity/profile-cache.js';

test('profile cache uses a unified 7-day freshness window and skips full re-sync when 3 days old', async (t) => {
  assert.equal(PROFILE_FRESHNESS_MS, 7 * 24 * 60 * 60 * 1000);

  const now = 1_800_000_000_000;
  assert.equal(freshnessCutoff(now), now - PROFILE_FRESHNESS_MS);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-profile-ttl-'));
  const file = path.join(dir, 'test.db');
  const db = openDatabase(file);
  t.after(() => {
    try { db.close(); } catch {}
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const loadProfiles = createProfileCache(db);
  let fetchCount = 0;
  const req = async () => {
    fetchCount++;
    return { status: 200, body: '[]', headers: {} };
  };
  req.sites = ['D', 'Y'];

  await loadProfiles(req, 0);
  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
  for (const [site, gen, uid, name] of [['D', 4, '42', 'demo_d'], ['Y', 7, '99', 'demo_y']]) {
    db.prepare('INSERT OR REPLACE INTO artist_profile_sync VALUES (?,?,?,?)').run(site, gen, null, threeDaysAgo);
    db.prepare('INSERT OR REPLACE INTO artist_profile VALUES (?,?,?,?)').run(site, gen, uid, name);
    db.prepare('INSERT OR REPLACE INTO artist_profile_key VALUES (?,?,?,?,?,?)').run(site, gen, uid, 'name', name, name);
  }

  fetchCount = 0;
  const reader = await loadProfiles(req, Infinity, null, { currentOnly: true });
  assert.equal(fetchCount, 0, '3-day-old profile cache must not trigger a full re-download');
  assert.deepEqual(reader.byName('demo_d').map(r => r.uid), ['42']);
  assert.deepEqual(reader.byName('demo_y').map(r => r.uid), ['99']);
});
