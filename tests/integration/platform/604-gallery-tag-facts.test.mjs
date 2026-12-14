import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';

test('604 untyped visits keep only surviving same-source classifications', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const { workId } = createAdmission(db).admitSourceRecord({ source: 'Y', sourcePid: '79' }, { now: 1 });
  const meta = createMetadata(db);
  meta.applyVisit({ workId, source: 'Y', tags: ['foo', 'bar'], tagTypes: { foo: 'artist', bar: 'circle' } });
  meta.applyVisit({ workId, source: 'Y', tags: ['foo', 'sky'] });
  assert.deepEqual(meta.tagFactsOf(workId), { tags: ['foo', 'sky'], types: { foo: 'artist' } });
  meta.applyVisit({ workId, source: 'D', tags: ['foo'] });
  assert.deepEqual(meta.tagFactsOf(workId).types, {});
});
