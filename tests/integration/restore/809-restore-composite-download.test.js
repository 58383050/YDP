// 809：直接下载全部已勾选图片，无二次确认；复合身份逐条命中当次清单（否则 400），逐条推导档位与 .rot 角度。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { rotationSidecarOf } from '../../../src/server/library/naming.js';
import { restoreFixture, serveRestore, pngCard } from './_fixture.js';

const post = (call, items) => call('POST', '/api/restore/download', { items });

test('809 复合身份校验：清单外身份整批 400 不入队；清单内身份逐条推导档位与 .rot 角度并直接入队', async (t) => {
  const history = '画师甲/3/8703 p0 画师甲.png';
  const f = restoreFixture(t, {
    cards: [
      pngCard({ workId: 8701 }),
      pngCard({ workId: 8702 }),
      pngCard({ workId: 8703, owned: 1, present: 0, downloadState: 'deleted', relPath: history }),
    ],
  });
  fs.mkdirSync(path.join(f.libraryRoot, '画师甲/3'), { recursive: true });
  fs.writeFileSync(rotationSidecarOf(path.join(f.libraryRoot, history)), '90');
  const call = await serveRestore(t, f);

  const bad = await post(call, [{ workId: 8701, pageKey: 'p0' }, { workId: 8799, pageKey: 'p0' }]);
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error, 'unknown_restore_item');
  assert.deepEqual(f.repo.listTasks(), [], '拒绝凭空引入未勾选对象');
  assert.equal((await post(call, [{ workId: 8701, pageKey: 'p9' }])).status, 400);
  assert.equal((await post(call, [])).status, 400);

  const ok = await post(call, [{ workId: 8701, pageKey: 'p0' }, { workId: 8703, pageKey: 'p0' }]);
  assert.equal(ok.status, 200);
  const { items } = await ok.json();
  assert.deepEqual(items.map((x) => [x.workId, x.pageKey]), [[8701, 'p0'], [8703, 'p0']]);
  const task8703 = f.repo.listTasks().find((task) => task.work_id === 8703);
  assert.equal(task8703.tier, 3);
  assert.equal(task8703.angle, 90);
  assert.equal(task8703.target_rel_path, '画师甲/3/8703 p0 画师甲.png');
});
