import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { downloadIntegrationFixture } from './_fixture.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { assertOriginalAdmission, assertOriginalFileAdmission } from '../../../src/server/download/size-admission.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createOriginalSink } from '../../../src/server/download/writer.js';

const sharp = createRequire(resolve('package.json'))('sharp');
const hash = (bytes) => createHash('md5').update(bytes).digest('hex');
const image = (background, width = 2000) => sharp({ create: { width, height: 900, channels: 3, background } }).png().toBuffer();

async function waitState(repo, id, state) {
  for (let i = 0; i < 4000; i += 1) {
    const task = repo.getTask(id);
    if (task.status === state) return task;
    await new Promise((done) => setTimeout(done, 1));
  }
  throw new Error(`task ${id} did not enter ${state}`);
}

test('1066 替代版证伪回落不得覆写另一版本的已完成文件', async (t) => {
  const [oldBytes, newBytes, invalidAlt] = await Promise.all([
    image('#123456'), image('#432187'), image('#567123', 1800),
  ]);
  const url = 'https://files.yande.re/image/original/';
  const v1url = `${url}v1.png`;
  const v2url = `${url}v2.png`;
  const altUrl = 'https://files.yande.re/jpeg/v1.jpg';
  const size = { width: 2000, height: 900 };
  let firstVariant = true;
  const scheduled = [];
  let permitAlt;
  const blocked = new Promise((done) => { permitAlt = done; });
  let liveTransfer;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId: 1, artistName: 'Audit', sourcePid: '910',
      url: firstVariant ? v1url : v2url,
      contentKey: hash(firstVariant ? oldBytes : newBytes),
      candidates: firstVariant ? [
        { ...size, type: 'original', url: v1url, size: 41943040 },
        { ...size, type: 'jpeg', url: altUrl, size: invalidAlt.length },
      ] : [{ ...size, type: 'original', url: v2url, size: newBytes.length }],
    }),
    transfer: (task) => liveTransfer(task),
    verifyOriginal: assertOriginalAdmission,
    schedule: (fn) => scheduled.push(fn),
  });
  liveTransfer = createHttpTransfer({
    get: async (requestUrl) => {
      if (requestUrl === altUrl) await blocked;
      return { ok: true, status: 200, body: requestUrl === altUrl ? invalidAlt : newBytes };
    },
    getStream: async (requestUrl, { onChunk }) => {
      assert.equal(requestUrl, v1url);
      await onChunk(oldBytes.subarray(0, 4096));
      await onChunk(oldBytes.subarray(4096));
      return { ok: true, status: 200 };
    },
    openSink: (task) => createOriginalSink({ root: f.libraryRoot, relPath: task.target_rel_path }),
    verifyStreamed: assertOriginalFileAdmission,
  });
  const artistId = Number(f.db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
  f.library.repo.upsertFolder({ artistId, relPath: 'Audit' });
  const admit = createAdmission(f.db).admitSourceRecord;
  const v1 = admit({ source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: hash(oldBytes) }, { now: 1 });
  const request = () => f.service.requestCard({ workId: v1.workId, pageKey: null });
  f.service.start();
  const a = await request();
  await waitState(f.repo, a.task.id, 'running');
  const v2 = admit({ source: 'Y', sourcePid: '910', resolution: '2000x900', contentKey: hash(newBytes) }, { now: 2 });
  assert.equal(v2.result, 'versioned');
  firstVariant = false;
  const b = await request();
  const bDone = await waitState(f.repo, b.task.id, 'completed');
  const bPath = resolve(f.libraryRoot, bDone.target_rel_path);
  const before = hash(readFileSync(bPath));
  permitAlt();
  await waitState(f.repo, a.task.id, 'failed');
  scheduled.shift()();
  const aDone = await waitState(f.repo, a.task.id, 'completed');
  assert.equal(aDone.target_rel_path !== bDone.target_rel_path, true, '回落目标不得占用另一版本路径');
  assert.equal(hash(readFileSync(bPath)), before, '另一版本完成文件不得被覆写');
  assert.equal(readdirSync(resolve(f.libraryRoot, 'Audit')).length, 2);
});
