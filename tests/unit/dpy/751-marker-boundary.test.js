import test from 'node:test';
import assert from 'node:assert/strict';
import { boundaryOf, seenStateOf } from '../../../src/server/dpy/marker.js';

test('751 边界锚点无早于锚点的页时不定位；同日按已看', () => {
  assert.equal(boundaryOf({ anchorPostedAt: 50, pages: [{ workId: 1, postedAt: 100 }] }), null);
  assert.equal(seenStateOf({ postedAt: 150, boundaryPostedAt: 150 }), 'seen');
  assert.equal(seenStateOf({ postedAt: null, boundaryPostedAt: 150 }), 'not-seen');
});
