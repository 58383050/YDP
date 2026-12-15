import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

test('1036 新增一手来源插入图片序，标签与名称维仍按登记顺序', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const priority = createPriorityResolver(db);
  for (const site of ['K', 'TUMBLR', 'TWITTER']) priority.registerNewSource(site);
  assert.deepEqual(priority.orderFor('image'), ['Y', 'P', 'D', 'TWITTER', 'TUMBLR', 'K']);
  assert.deepEqual(priority.orderFor('tag'), ['Y', 'P', 'D', 'K', 'TUMBLR', 'TWITTER']);
  assert.deepEqual(priority.orderFor('name'), ['Y', 'D', 'P', 'K', 'TUMBLR', 'TWITTER']);
  assert.equal(priority.pick('image', site => ['TWITTER', 'TUMBLR'].includes(site)), 'TWITTER');
});
