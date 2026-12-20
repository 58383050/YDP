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

function threeSources({ limited = false } = {}) {
  return ['yande', 'iqdb', 'saucenao'].map((id) => ({
    id,
    async query() {
      if (limited && id === 'iqdb') {
        return { sourceId: id, status: 'limited', reason: 'rate_limited', candidates: [] };
      }
      return { sourceId: id, status: 'ok', candidates: [] };
    },
  }));
}

async function runRealEntry(t, options) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-phase4-live-move-'));
  const png = await sharp({
    create: { width: 8, height: 8, channels: 3, background: '#336699' },
  }).png().toBuffer();
  fs.mkdirSync(path.join(root, 'sub'));
  fs.writeFileSync(path.join(root, 'sub', 'a.png'), png);

  const db = new DatabaseSync(':memory:');
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const domain = createMiscSearchDomain({
    db,
    identityRepo: createIdentityRepository(db),
    fsOps: fs,
    clock: () => 1000,
    sources: threeSources(options),
  });
  const created = domain.createBatch({ root });
  await domain.advance({ batchId: created.batchId, limit: 10 });
  return { root: created.root, data: domain.read({ batchId: created.batchId }), png };
}

test('EA-LAT-ADJ-08/EA-LAT-M04-03：真实推进入口在三站成功无结果后移入 not found', async (t) => {
  const { root, data, png } = await runRealEntry(t);
  assert.equal(data.unknown[0].status, 'no_match', '三站 ok 且无候选应成为真实无结果');

  const source = path.join(root, 'sub', 'a.png');
  const target = path.join(root, 'not found', 'sub', 'a.png');
  assert.equal(fs.existsSync(target), true, '三站成功无结果后必须移动到 not found');
  assert.deepEqual(fs.readFileSync(target), png, '移动后原图字节必须保持不变');
  assert.equal(fs.existsSync(source), false, '成功后原位置不得保留重复文件');
});

test('EA-LAT-ADJ-08：真实推进入口遇配额限流时保留原图且不制造未命中移动', async (t) => {
  const { root, data, png } = await runRealEntry(t, { limited: true });
  assert.equal(data.failed[0].status, 'failed', '配额限流不得冒充三站成功无结果');

  const source = path.join(root, 'sub', 'a.png');
  const target = path.join(root, 'not found', 'sub', 'a.png');
  assert.equal(fs.existsSync(source), true, '限流时原图必须留在原位置');
  assert.deepEqual(fs.readFileSync(source), png, '限流控制组不得改写原图');
  assert.equal(fs.existsSync(target), false, '限流时不得生成 not found 副本');
});
