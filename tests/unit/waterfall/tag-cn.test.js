// B05 M4 seq 41/51/1040（B05-R3）：标签中文映射的唯一前端实现。
// 四态：① 有映射 → 译名；② 未映射 → null（调用方只显原文）；
// ③ 取表失败（非 2xx 或抛错）→ 保持空表、不重试、不弹错；④ 表整体替换，
// 旧键不残留在新表里（避免「同一标签两处不同译名」）。

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const MODULE = pathToFileURL(resolve('src/web/waterfall/tag-cn.js')).href;

// 每个用例用独立模块实例（查询串绕过 ESM 缓存），避免共享模块级 map 造成串扰。
let seq = 0;
function load() {
  seq += 1;
  return import(`${MODULE}?case=${seq}`);
}

function stubFetch(impl) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return impl(url, init);
  };
  return calls;
}

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return { ok, status, json: async () => body };
}

test('B05-R3 映射命中：translate 返回译名；未映射返回 null（不伪造）', async () => {
  const calls = stubFetch(async () => jsonResponse({ 女の子: '女孩子' }));
  const { translate, ensureTags } = await load();

  assert.equal(translate('女の子'), null, '取表前一律 null');
  assert.equal(calls.length, 0, 'translate 是无副作用查表，不得触发请求');

  await ensureTags();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/waterfall/tag-cn');
  assert.equal(translate('女の子'), '女孩子');
  assert.equal(translate('存在しない'), null);
});

test('B05-R3 取表失败：非 2xx 保持空表，只显原文，不重试不抛错', async () => {
  const calls = stubFetch(async () => jsonResponse({}, { ok: false, status: 500 }));
  const { translate, ensureTags } = await load();

  await ensureTags();
  assert.equal(calls.length, 1, '失败不重试');
  assert.equal(translate('女の子'), null);

  // 再调一次是调用方的事，函数本身不自动重试；此处只确认仍不抛错。
  await ensureTags();
  assert.equal(calls.length, 2);
  assert.equal(translate('女の子'), null);
});

test('B05-R3 取表抛错（网络异常）：静默吞掉，保持空表', async () => {
  stubFetch(async () => {
    throw new Error('network down');
  });
  const { translate, ensureTags } = await load();

  await ensureTags();
  assert.equal(translate('女の子'), null);
});

test('B05-R3 表整体替换：新表里没有的旧键不得残留', async () => {
  let payload = { a: '甲' };
  stubFetch(async () => jsonResponse(payload));
  const { translate, ensureTags } = await load();

  await ensureTags();
  assert.equal(translate('a'), '甲');

  payload = { b: '乙' };
  await ensureTags();
  assert.equal(translate('b'), '乙');
  assert.equal(translate('a'), null, '整体替换，不是合并');
});
