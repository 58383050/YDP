import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';

const MOVE_MODULE = new URL('../../../src/server/misc-search/not-found-move.js', import.meta.url);
const loadMove = () => import(MOVE_MODULE.href);

function sourcesBy(behaviour) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query(image) {
      const mode = behaviour(image.relPath);
      if (mode === 'hit') {
        return { sourceId: id, status: 'ok', candidates: [{ kind: 'original', originalUrl: 'https://yande.re/post/show/1', artist: { id: 'a1', name: 'Artist A' } }] };
      }
      if (mode === 'limited' && id === 'iqdb') return { sourceId: id, status: 'limited', reason: 'rate_limited', candidates: [] };
      return { sourceId: id, status: 'ok', candidates: [] };
    },
  }));
}

async function makeRoot(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p4-move-'));
  t.after(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} });
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#336699' } }).png().toBuffer();
  fs.mkdirSync(path.join(dir, 'sub'));
  for (const rel of ['sub/a.png', 'sub/b.png', 'sub/c.png']) fs.writeFileSync(path.join(dir, rel), png);
  return { dir, png };
}

async function batchOf(t, behaviour) {
  const { dir, png } = await makeRoot(t);
  const db = new DatabaseSync(':memory:');
  migrate(db);
  t.after(() => db.close());
  const domain = createMiscSearchDomain({ db, identityRepo: createIdentityRepository(db), fsOps: fs, clock: () => 1000, sources: sourcesBy(behaviour) });
  const { batchId, root } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  // The production entry moves a completed no-match image immediately. Restore
  // the fixture so planner/apply are tested independently from that entry point.
  for (const rel of ['sub/a.png', 'sub/b.png', 'sub/c.png']) {
    const moved = path.join(root, 'not found', rel);
    const original = path.join(root, rel);
    if (fs.existsSync(moved) && !fs.existsSync(original)) {
      fs.mkdirSync(path.dirname(original), { recursive: true });
      fs.renameSync(moved, original);
    }
  }
  // The production advance path also updates the authoritative rel_path after
  // moving. Restore the fixture rows so this module can test planner/apply
  // independently with the original paths.
  db.prepare("UPDATE misc_search_image SET rel_path = replace(rel_path, 'not found/', '') WHERE batch_id = ?").run(batchId);
  return { domain, batchId, root, png };
}

test('three successful no-match sources are eligible, failures and verified images stay put', async (t) => {
  const { planNotFoundMoves, applyNotFoundMoves } = await loadMove();
  const { domain, batchId, root, png } = await batchOf(t, (rel) => ({ 'sub/a.png': 'none', 'sub/b.png': 'limited', 'sub/c.png': 'hit' }[rel]));
  const data = domain.read({ batchId });
  const plan = planNotFoundMoves({ images: data.unknown.concat(data.failed) });
  assert.deepEqual(plan.map((move) => move.imageId).sort(), [data.unknown[0].imageId]);
  assert.equal(plan[0].from, 'sub/a.png');
  assert.equal(plan[0].to, 'not found/sub/a.png');
  assert.deepEqual(applyNotFoundMoves({ rootPath: root, moves: plan }), [{ imageId: plan[0].imageId, moved: true, to: 'not found/sub/a.png' }]);
  assert.equal(fs.existsSync(path.join(root, 'sub', 'a.png')), false);
  assert.deepEqual(fs.readFileSync(path.join(root, 'not found', 'sub', 'a.png')), png);
  assert.equal(fs.existsSync(path.join(root, 'sub', 'b.png')), true);
  assert.equal(fs.existsSync(path.join(root, 'sub', 'c.png')), true);
  assert.equal(domain.read({ batchId }).unknown[0].status, 'no_match');
});

test('repeated moves are idempotent and never overwrite the destination', async (t) => {
  const { planNotFoundMoves, applyNotFoundMoves } = await loadMove();
  const { domain, batchId, root } = await batchOf(t, () => 'none');
  const moves = planNotFoundMoves({ images: domain.read({ batchId }).unknown });
  assert.equal(applyNotFoundMoves({ rootPath: root, moves }).every((entry) => entry.moved), true);
  const repeated = applyNotFoundMoves({ rootPath: root, moves });
  assert.equal(repeated.every((entry) => entry.moved === false && entry.reason === 'already_moved'), true);
  assert.equal(fs.existsSync(path.join(root, 'not found', 'sub', 'a.png')), true);
});

test('a complete cluster moves together while an incomplete cluster stays put', async (t) => {
  const { planNotFoundMoves } = await loadMove();
  const { domain, batchId } = await batchOf(t, (rel) => (rel === 'sub/b.png' ? 'limited' : 'none'));
  const images = domain.read({ batchId }).unknown.concat(domain.read({ batchId }).failed);
  const idOf = (rel) => images.find((image) => image.relPath === rel).imageId;
  const plan = planNotFoundMoves({ images, clusters: [{ id: 'c1', memberImageIds: [idOf('sub/a.png'), idOf('sub/c.png')] }] });
  assert.deepEqual(plan.map((move) => move.from).sort(), ['sub/a.png', 'sub/c.png']);
  const partial = planNotFoundMoves({ images, clusters: [{ id: 'c2', memberImageIds: [idOf('sub/a.png'), idOf('sub/b.png')] }] });
  assert.deepEqual(partial.map((move) => move.from), ['sub/c.png']);
});
