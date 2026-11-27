// 1035：无本地图片不自行统一判定缺失原因（不输出 missingKind 等原因字段），不强制自动补回。
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, serveRestore, pngCard } from './_fixture.js';

test('1035 清单只按 owned/present 事实出料，不判定缺失原因且不自动补回', async (t) => {
  const f = restoreFixture(t, {
    cards: [
      pngCard({ workId: 8611 }),
      pngCard({ workId: 8612, owned: 1, present: 0, downloadState: 'deleted', relPath: '画师甲/8612 p0 画师甲.png' }),
    ],
  });
  const call = await serveRestore(t, f);
  const body = await (await call('GET', '/api/restore/missing')).json();
  assert.equal(body.items.length, 2);
  assert.equal(JSON.stringify(body).includes('missingKind'), false);
  assert.deepEqual(f.repo.listTasks(), []);
});
