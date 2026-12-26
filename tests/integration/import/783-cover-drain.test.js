import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';

test('an active cover can finish while a new cover waits for import to release the gate', async () => {
  const image = await sharp({ create: { width: 20, height: 10, channels: 3, background: '#339966' } }).png().toBuffer();
  const generated = new Map();
  let pending = false;
  let notifySecond;
  const second = new Promise(resolve => { notifySecond = resolve; });
  const generator = createCoverGenerator({
    cache: {
      read: workId => generated.get(workId),
      has: workId => generated.has(workId),
      write: entry => generated.set(entry.workId, { ...entry, bytes: entry.bytes ?? image }),
    },
    factsOf: workId => ({
      workId, pageKey: null, artistId: 1, relPath: 'image',
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: (_kind, usable) => ['Y'].find(usable) },
    readBytes: () => image,
    publish: ({ workId }) => { if (workId === 2) notifySecond(); },
    isImportPending: () => pending,
    concurrency: 1,
  });
  const first = generator.getCover({ workId: 1 });
  assert.equal(generator.busyCount(), 1);
  pending = true;
  generator.schedule({ visible: [{ workId: 2 }] });
  assert.equal((await first).ok, true);
  assert.equal(generator.busyCount(), 0);
  assert.deepEqual([...generated.keys()], [1]);
  pending = false;
  generator.resume();
  await second;
  assert.deepEqual([...generated.keys()], [1, 2]);
});
