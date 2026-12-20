// seq 835 / 补充裁决 1-4：勾选批量导入的服务端契约。
// 裁定：批量导入按既有完整导入流程逐项处理；部分失败保留已成功项并可独立重试；
// 重复导入幂等（不产生重复账号）；同站限制在导入时拦截；每次成功变更发一次通知。
// 现状核对：无新增批量端点（正确——批量＝逐项走既有 confirm/绑定唯一写路径），
// 本用例锁该组合行为：4 成功 / 1 同站限制失败，成功项保留、失败项可单独重试、重跑不重复。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { queueCandidate } from '../../../src/server/identity/binding.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';

const CATALOG_LIMIT = '一个画师文件夹仅支持绑定一条类danbooru建表结果';

function setup(t) {
  const { db, repo } = identityFixture(t);
  const artistId = registerArtist(repo, { selected: true });
  const published = [];
  const routes = createIdentityRoutes({ repo, publish: (event) => published.push(event) });
  const confirm = routes.find(({ path }) => path === '/api/binding-candidates/:id/confirm');
  return { db, repo, artistId, published, confirm };
}

function candidateOf(repo, artistId, spec) {
  return queueCandidate(repo, { artistId, ...spec }).candidateId;
}

// 用户勾选后逐项导入：返回每项结果，单项失败不中断其余项。
function batchImport(confirm, ids) {
  return ids.map((id) => {
    try {
      return { id, ok: true, result: confirm.handler({ params: { id: String(id) } }) };
    } catch (error) {
      return { id, ok: false, error };
    }
  });
}

test('835 批量导入部分失败保留已成功项，同站第二账号按中文限制失败', (t) => {
  const { repo, artistId, published, confirm } = setup(t);
  const y1 = candidateOf(repo, artistId, { platform: 'Y', accountUid: '501', displayName: 'y1' });
  const d1 = candidateOf(repo, artistId, { platform: 'D', accountUid: '601', displayName: 'd1' });
  const s1 = candidateOf(repo, artistId, { platform: 'S', accountUid: '701', displayName: 's1' });
  const p1 = candidateOf(repo, artistId, { platform: 'P', accountUid: '9001', displayName: 'p1' });
  const y2 = candidateOf(repo, artistId, { platform: 'Y', accountUid: '502', displayName: 'y2' });

  const results = batchImport(confirm, [y1, d1, s1, p1, y2]);
  const ok = results.filter((row) => row.ok);
  const failed = results.filter((row) => !row.ok);
  assert.equal(ok.length, 4, `4 项应成功，实际 ${ok.length}`);
  assert.equal(failed.length, 1, '同站第二账号应失败');
  assert.equal(failed[0].id, y2);
  assert.equal(failed[0].error.status, 409);
  assert.equal(failed[0].error.message, CATALOG_LIMIT, '同站限制须用用户指定中文');

  const accounts = repo.listAccounts(artistId);
  assert.deepEqual(accounts.map((a) => a.platform).sort(), ['D', 'P', 'S', 'Y'], '成功项须全部保留');
  assert.ok(published.length >= 4, '每次成功变更须发通知');
});

test('835 失败项可独立重试，重试成功后不影响已成功项', (t) => {
  const { repo, artistId, confirm } = setup(t);
  const y1 = candidateOf(repo, artistId, { platform: 'Y', accountUid: '501', displayName: 'y1' });
  const y2 = candidateOf(repo, artistId, { platform: 'Y', accountUid: '502', displayName: 'y2' });
  batchImport(confirm, [y1, y2]);
  assert.equal(repo.getCandidate(y2).status, 'pending', '失败项保持待确认，可独立重试');

  // 用户取消同站限制的冲突项后重试：先移除第一账号再确认第二账号。
  const [first] = repo.listAccounts(artistId);
  repo.deleteAccount(first.id);
  const retried = batchImport(confirm, [y2]);
  assert.equal(retried[0].ok, true, '独立重试须成功');
  assert.equal(repo.getCandidate(y2).status, 'confirmed');
  assert.deepEqual(repo.listAccounts(artistId).map((a) => a.accountUid), ['502'], '重试只绑定目标账号');
});

test('835 重复导入幂等：已确认候选再次导入不产生重复账号', (t) => {
  const { repo, artistId, confirm } = setup(t);
  const y1 = candidateOf(repo, artistId, { platform: 'Y', accountUid: '501', displayName: 'y1' });
  batchImport(confirm, [y1]);
  assert.equal(repo.listAccounts(artistId).length, 1);
  const again = batchImport(confirm, [y1]);
  assert.equal(again[0].ok, false, '已确认候选再次确认应如实拒绝而非重复写');
  assert.equal(again[0].error.status, 400);
  assert.equal(repo.listAccounts(artistId).length, 1, '重跑不得产生重复账号');
});
