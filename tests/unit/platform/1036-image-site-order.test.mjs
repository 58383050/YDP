import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

test('1036 新增一手来源插入图片序，标签按组跟随图片，名称独立', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const priority = createPriorityResolver(db);
  for (const site of ['K', 'TUMBLR', 'TWITTER']) priority.registerNewSource(site);
  assert.deepEqual(priority.orderFor('image'), ['Y', 'P', 'D', 'TWITTER', 'TUMBLR', 'K']);
  assert.deepEqual(priority.orderFor('tag'), ['Y', 'D', 'P', 'TWITTER', 'TUMBLR', 'K']);
  assert.deepEqual(priority.orderFor('name'), ['Y', 'D', 'P', 'K', 'TUMBLR', 'TWITTER']);
  assert.equal(priority.pick('image', site => ['TWITTER', 'TUMBLR'].includes(site)), 'TWITTER');
});

test('610 有分类的图站在前，两组分别跟随图片优先级', t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const p = createPriorityResolver(db);
  for (const key of ['G','R34','TWITTER','S']) p.registerNewSource(key);
  p.reorder('image', ['G','Y','TWITTER','P','S','D','R34']);
  assert.equal(p.pick('tag', s => ['D','P'].includes(s)), 'D');
  assert.equal(p.pick('tag', s => ['P','TWITTER'].includes(s)), 'TWITTER');
  assert.equal(p.pick('tag', () => true), 'G');
});
