import assert from 'node:assert/strict';
import test from 'node:test';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { fakeDanbooru } from './_fixture.js';

test('41 Danbooru /posts.json preserves original tags and supplies native categories', async (t) => {
  const fake = await fakeDanbooru(t);
  fake.state.posts = [
    {
      id: 501,
      tag_string: 'scenery highres touhou hakurei_reimu artist_a artist_b unclassified',
      tag_string_artist: ' artist_a  artist_b ',
      tag_string_copyright: 'touhou',
      tag_string_character: 'hakurei_reimu',
      tag_string_general: 'scenery',
      tag_string_meta: 'highres',
    },
    { id: 502, tag_string: 'unclassified', tag_string_artist: '', tag_string_meta: '' },
    { id: 503 },
  ];

  const result = await createDanbooruClient({ origin: fake.origin }).fetchPosts();
  assert.equal(result.ok, true);
  assert.equal(fake.requests[0].path, '/posts.json');
  const [classified, unclassified, missing] = result.works;
  assert.deepEqual(classified.tags, [
    'scenery', 'highres', 'touhou', 'hakurei_reimu', 'artist_a', 'artist_b', 'unclassified',
  ]);
  assert.equal(classified.artistTag, 'artist_a artist_b');
  assert.deepEqual(classified.tagTypes, {
    artist_a: 'artist', artist_b: 'artist', touhou: 'copyright',
    hakurei_reimu: 'character', scenery: 'general', highres: 'general',
  });
  assert.deepEqual(unclassified.tags, ['unclassified']);
  assert.equal(unclassified.tagTypes, undefined);
  assert.equal(missing.tags, undefined);
  assert.equal(missing.tagTypes, undefined);
});
