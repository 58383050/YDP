// B05 M5 整改 r4c（R2-B08）：浏览器 HTTP 出口按业务边界分离——
// 相似事实读取归会话客户端，人工 DPY 提交归 DPY 动作，不共用一个多职责模块。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const WEB = path.join(process.cwd(), 'src', 'web', 'waterfall');

async function sourceOf(file) {
  return readFile(path.join(WEB, file), 'utf8');
}

test('754 DPY 提交与相似事实读取分属两个客户端模块', async () => {
  const files = await readdir(WEB);
  const similarityClient = files.filter((file) => /similarity-api\.js$/.test(file));
  const dpyClient = files.filter((file) => /dpy-api\.js$/.test(file));
  assert.deepEqual(similarityClient, ['similarity-api.js']);
  assert.deepEqual(dpyClient, ['dpy-api.js']);

  const similarity = await sourceOf('similarity-api.js');
  const dpy = await sourceOf('dpy-api.js');
  assert.equal(/markDpy|dpy\/mark/.test(similarity), false, '相似客户端不得承载人工 DPY 提交');
  assert.equal(/similarity\/round/.test(dpy), false, 'DPY 客户端不得承载相似事实读取');

  assert.match(await sourceOf('similarity-session.js'), /from '\.\/similarity-api\.js'/);
  assert.match(await sourceOf('DpyAction.vue'), /from '\.\/dpy-api\.js'/);
});
