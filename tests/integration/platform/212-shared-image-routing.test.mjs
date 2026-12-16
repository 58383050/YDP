import { createDownloadRepository } from '../../../src/server/download/repository.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createHttpTransfer } from '../../../src/server/download/transfer.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { profileRequester } from '../../../src/server/wiring/startup-identity.js';

function setup(context) {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const ports = createSitePorts({ db, pool: { exitOwner: () => null }, wake() {}, unbind() {},
    credentials: () => ({ cookies: 'bound' }), launch: async lane => lane.ready('8.8.8.8') });
  ports.add({ source: 'Y', port: 18100 });
  ports.remove({ source: 'Y', port: 8377 });
  return { ports, db };
}

test('716 a queued gallery original keeps its source across repository reopen', context => {
  const { db } = setup(context);
  createDownloadRepository(db).createTask({ artistId: 1, workId: 4, pageIndex: 0, source: 'r34',
    url: 'https://cdn.invalid/4.png', ext: 'png', targetRelPath: '4.png', runEpoch: 1, now: 1 });
  assert.equal(createDownloadRepository(db).nextPending().source, 'r34');
});

test('742 catalog and cover bytes stay on the selected Y lane', async context => {
  const { ports } = setup(context);
  const seen = [];
  const fetcher = createCoverFetcher({ runSite: ports.run, priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async ({ egress }) => {
      seen.push(egress?.port);
      return { ok: true, works: [{ fileUrl: 'https://example.invalid/image.jpg' }] };
    } }),
    fetchRemote: async (url, options) => {
      seen.push(options.egress?.port);
      return { ok: false, status: 404, headers: {} };
    },
  });
  await fetcher.fetchCover({ versions: [{ source: 'Y', sourcePid: '4' }] });
  assert.deepEqual(seen, [18100, 18100]);
});

test('716 buffered and streamed originals use the shared physical quota', async context => {
  const { ports } = setup(context);
  const seen = [];
  const get = async (url, { egress }) => {
    seen.push(egress?.port);
    return { ok: true, status: 200, body: Buffer.from('image') };
  };
  const transfer = createHttpTransfer({ pool: {}, runSite: ports.run, accountUidOf: () => undefined,
    get, getStream: get, openSink: () => ({ close() {} }) });
  for (const stream of [false, true]) await transfer({ source: 'y', url: 'https://yande.re/image', stream });
  assert.deepEqual(seen, [18100, 18100]);
});

test('212 Y profiles use live lanes and S uses its own default', async context => {
  const { db, ports } = setup(context);
  const clients = createPlatformClientFactory(db, undefined, undefined, { runSite: ports.run });
  const request = profileRequester(clients, async (url, { egress }) => egress.port);
  assert.equal(await request('Y', '/artist.json'), 18100);
  assert.equal(await request('S', '/artist.json'), 7897);
});
