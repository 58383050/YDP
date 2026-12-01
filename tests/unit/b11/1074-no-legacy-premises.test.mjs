import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq1074 无跨画师共享专项、AI 分类与软件内删原图，保留受控恢复', () => {
  const serverText = scan.sourceFiles('src/server').map((file) => scan.read(file)).join('\n');
  const webText = scan.webFiles().map((file) => scan.read(file)).join('\n');
  for (const [label, text] of [['服务端', serverText], ['前端', webText]]) {
    assert.equal(/cross[-_ ]?artist[-_ ]?(share|sharing)|crossArtistShare/i.test(text), false, `${label}不得新增跨画师共享专项`);
    assert.equal(/deleteOriginal|deleteLocal|removeOriginal|delete_source/i.test(text), false, `${label}不得新增软件内删除原图`);
    assert.equal(/ai[-_ ]?(classif|categor)/i.test(text), false, `${label}不得新增 AI 图片特殊分类`);
  }

  const forbidden = scan.pathHits('(share|sharing|classif|categor|delete|remove-original)');
  assert.deepEqual(forbidden, [], '不得注册共享/特殊分类/删除原图路由');
  const redownload = scan.read('src/server/download/redownload.js');
  assert.match(redownload, /cardsOf\(artistId\)/);
  assert.match(redownload, /requestCard\(\{/);
  const worker = scan.read('src/server/download/worker.js');
  assert.match(worker, /upsertFile\(\{[\s\S]*present: 1/);

  const lifecycle = scan.read('src/server/lifecycle/routes.js');
  assert.match(lifecycle, /path: '\/api\/exit'/);
  const startup = scan.read('src/server/crawl/startup.js');
  assert.match(startup, /scheduler\.recover\(\)/);
  assert.match(startup, /queue\.recover\(\)/);
  const removal = scan.read('src/server/library/removal.js');
  assert.equal(/unlink|rmSync/.test(removal), false, '移除画师只清记录，不删正式原图');
});
