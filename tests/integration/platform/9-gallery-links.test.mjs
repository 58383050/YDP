import { test } from 'node:test';
import assert from 'node:assert/strict';
import { galleryBooruUrl } from '../../../src/shared/gallery-booru.js';
import { artistTagLinkOf, sourceWorkOf, workLinkOf } from '../../../src/server/platform/source-url.js';
import { resolveIdentifyInput } from '../../../src/server/identity/input-resolve.js';
import { createPlatformClientFactory, createPlatformAccess } from '../../../src/server/wiring/platform-clients.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

test('9 native list and post links round-trip to exact artists on both sites', async context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  createPlatformAccess(db, { credentialKey: 'test' });
  const clientFor = createPlatformClientFactory(db, async function* () {
    yield { id: 7, tags: 'art+1 sky', tags_artist: 'art+1', file_url: 'https://cdn.test/7.jpg' };
  });
  for (const source of ['G','R34']) {
    const list = galleryBooruUrl(source, 'art+1');
    const post = galleryBooruUrl(source, 'id:7');
    assert.deepEqual(artistTagLinkOf(new URL(list)), { source, name: 'art+1' });
    assert.deepEqual(workLinkOf(post), { source, workId: '7' });
    assert.deepEqual(sourceWorkOf(post), { source, lead: false });
    for (const url of [list,post]) {
      const result = await resolveIdentifyInput({ url }, { clientFor });
      assert.equal(result.candidates[0].accountUid, 'art+1');
      assert.equal(result.candidates[0].evidence.at(-1).url, url);
    }
  }
});
