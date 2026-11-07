import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStandardName } from '../../../src/server/identity/names.js';

test('541 标准名按 Y>D>P 取名，旧顺序 Y>P>D 不再生效', () => {
  assert.deepEqual(resolveStandardName({ y: 'Y名', d: 'D名', p: 'P名' }), { name: 'Y名', source: 'y' });
  // 反向断言：D 名存在时不得取 P 名
  assert.deepEqual(resolveStandardName({ d: 'D名', p: 'P名' }), { name: 'D名', source: 'd' });
  assert.deepEqual(resolveStandardName({ p: 'P名' }), { name: 'P名', source: 'p' });
  assert.deepEqual(resolveStandardName({}), { name: null, source: null });
});

test('562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P', () => {
  assert.deepEqual(resolveStandardName({ ywiki: 'W名', y: 'Y名', d: 'D名', p: 'P名' }), {
    name: 'W名',
    source: 'ywiki',
  });
  assert.deepEqual(resolveStandardName({ y: 'Y名', d: 'D名', p: 'P名' }), { name: 'Y名', source: 'y' });
  assert.deepEqual(resolveStandardName({ p: 'P名' }), { name: 'P名', source: 'p' });
});
