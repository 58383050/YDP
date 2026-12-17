import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createGalleryBooruClient } from '../../../src/server/platform/adapters/gallery-booru.js';
import { firstPartySources } from '../../../src/server/platform/firstparty.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createReleasedFacts } from '../../../src/server/waterfall/released-facts.js';
import { createPageIdentity } from '../../../src/server/waterfall/page-identity.js';
import { createWaterfallRepository } from '../../../src/server/waterfall/repository.js';

function fixture(context) {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const rows = new Map();
  const gates = { releaseSet: () => rows.values() };
  const released = createReleasedFacts({ db, gates, roundIds: () => [1] });
  const repository = createWaterfallRepository({ db, released, pageIdentity: createPageIdentity({ db }),
    libraryRepo: { listFiles: () => [] } });
  const admission = createAdmission(db);
  function add(record) {
    const { workId } = admission.admitSourceRecord(record, { now: 1 });
    rows.set(workId, { work_id: workId, artist_id: 1, source: record.source });
  }
  return { db, add, pages: () => repository.cardsOf(1).map(card => {
    const page = card.sources[0].postPage;
    return page && [page.position, page.total];
  }) };
}

for (const source of ['Y', 'S', 'D', 'G', 'R34']) {
  test(`594/604/646 ${source} catalog, late parent, numeric order and unlink`, async context => {
    const { db, add, pages } = fixture(context);
    const gallery = async () => ({ ok: true, body: [100, 9, 80].map(id => ({ id,
      parent_id: id === 80 ? null : '80', has_children: id === 80 ? '1' : '0' })) });
    const client = source === 'D' ? createDanbooruClient({ gallery })
      : ['G', 'R34'].includes(source) ? createGalleryBooruClient('', gallery) : createMoebooruClient({ gallery });
    const fetcher = createRecordFetcher({ clients: () => client });
    const records = await fetcher.fetchAccountRecords(source, 'artist');
    add(records[0]);
    add(records[1]);
    assert.deepEqual(pages(), [undefined, undefined]);
    add(records[2]);
    assert.deepEqual(pages(), [[3, 3], [2, 3], [1, 3]]);
    assert.equal(db.prepare('SELECT has_children FROM work_source WHERE source_pid = ?').get('80').has_children, 1);
    add({ ...records[0], parentId: null });
    assert.deepEqual(pages(), [undefined, [2, 2], [1, 2]]);
  });
}

test('646 Pixiv and twelve independent publication namespaces', context => {
  const { add, pages } = fixture(context);
  add({ source: 'P', sourcePid: '11', pages: [{}, {}] });
  add({ source: 'P', sourcePid: '12', pages: [{}] });
  for (const source of firstPartySources) {
    for (const position of [2, 1]) add({ source, sourcePid: `11!${position}` });
  }
  assert.deepEqual(pages(), [[1, 2], [2, 2], undefined, ...firstPartySources.flatMap(() => [[2, 2], [1, 2]])]);
});

test('646 declared album count survives partial fetch, missing num and zero-based albums', async context => {
  const { db, add, pages } = fixture(context);
  const clients = createPlatformClientFactory(db, async function* () {
    for (const [tweet_id, num, count] of [[12, 3, 4], [13, 0, 2], [13, 1, 2], [14], [14]]) {
      yield { tweet_id, num, count, author: { name: 'art' }, file_url: 'https://cdn.test/image.jpg' };
    }
  });
  const records = await createRecordFetcher({ clients }).fetchAccountRecords('TWITTER', 'art');
  records.forEach(add);
  assert.deepEqual(pages(), [[3, 4], [1, 2], [2, 2], [1, 2], [2, 2]]);
});
