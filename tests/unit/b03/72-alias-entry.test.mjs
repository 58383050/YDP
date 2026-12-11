// seq 72 / G-CAND-78：某位画师单条被人工确认错误的历史别名可作「已证伪」处理——不再参与该画师
// 名称搜索及自动身份辅助判断，原始来源/别名记录/人工操作留痕保留；撤销误标可纠正，且不删除原始历史、
// 不自动合并或拆分画师。本用例走真实 HTTP 入口（此前领域函数 falsifyAlias/restoreAlias 无入口）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from '../../integration/attribution/_fixture.js';
import { applyArtistNames, hoverNames, renameArtist, searchArtists } from '../../../src/server/identity/names.js';
import { loadB03Sfc } from './_sfc.mjs';
import { byTestId } from './_sfc.mjs';

async function fixture(t) {
  const fx = attributionServerFixture(t);
  const base = await startServer(t, fx.routes);
  const artistId = fx.identityRepo.createArtist();
  applyArtistNames(fx.identityRepo, artistId, { y: '正确名' });
  renameArtist(fx.identityRepo, artistId, '改名后正确名');
  const wrongId = fx.identityRepo.addName({ artistId, name: '错误别名', kind: 'alias', source: 'manual' });
  return { ...fx, base, artistId, wrongId };
}

const falsify = (base, artistId, nameId) =>
  call(base, `/api/artists/${artistId}/names/${nameId}/falsify`, { method: 'POST' });
const restore = (base, artistId, nameId) =>
  call(base, `/api/artists/${artistId}/names/${nameId}/restore`, { method: 'POST' });

test('72 证伪入口：错误别名退出检索与悬停，原记录与操作留痕保留', async (t) => {
  const fx = await fixture(t);
  assert.equal(searchArtists(fx.identityRepo, '错误别名').length, 1);

  const res = await falsify(fx.base, fx.artistId, fx.wrongId);
  assert.equal(res.status, 200);
  assert.equal(res.body.name.is_falsified, 1);
  assert.equal(res.body.name.source, 'manual', '原始来源保留');
  assert.equal(searchArtists(fx.identityRepo, '错误别名').length, 0);
  assert.equal(hoverNames(fx.identityRepo, fx.artistId).formerNames.includes('错误别名'), false);
  assert.equal(fx.identityRepo.listEvents('alias_falsified').length, 1);
  // 原始行仍在（不删除历史）
  assert.equal(fx.identityRepo.listNames(fx.artistId).some((row) => row.name === '错误别名'), true);
  // 历史读面带回改名时间；证伪状态只有一处事实（返回行的 is_falsified），不在历史里重复表示
  const entry = res.body.history.find((row) => row.name === '错误别名');
  assert.equal(entry.at, null, '别名无改名审计时间即未知');
  const renamed = res.body.history.find((row) => row.name === '正确名');
  assert.match(renamed.at, /^\d{4}-\d{2}-\d{2}T/, '改名时间来自持久审计');
});

test('72 撤销证伪：安全纠正后重新可检索，不合并/拆分画师、不复活跨画师关联', async (t) => {
  const fx = await fixture(t);
  const artistsBefore = fx.identityRepo.listArtists().length;
  const accountsBefore = JSON.stringify(fx.identityRepo.listAllAccounts());
  await falsify(fx.base, fx.artistId, fx.wrongId);

  const res = await restore(fx.base, fx.artistId, fx.wrongId);
  assert.equal(res.status, 200);
  assert.equal(res.body.name.is_falsified, 0);
  assert.equal(searchArtists(fx.identityRepo, '错误别名').length, 1);
  assert.equal(fx.identityRepo.listEvents('alias_restored').length, 1);
  assert.equal(fx.identityRepo.listArtists().length, artistsBefore);
  assert.equal(JSON.stringify(fx.identityRepo.listAllAccounts()), accountsBefore);
  assert.equal(fx.identityRepo.listNames(fx.artistId).filter((row) => row.name === '错误别名').length, 1, '同一行恢复，不新增第二行');
});

test('72 入口只改本画师的名称：别名 id 不属于该画师时按 404 拒绝且不改状态', async (t) => {
  const fx = await fixture(t);
  const other = fx.identityRepo.createArtist();
  applyArtistNames(fx.identityRepo, other, { y: '另一画师' });
  const foreignId = fx.identityRepo.addName({ artistId: other, name: '别人的别名', kind: 'alias', source: 'manual' });

  const wrongArtist = await falsify(fx.base, fx.artistId, foreignId);
  assert.equal(wrongArtist.status, 404);
  assert.equal(wrongArtist.body.error, 'name_not_in_artist');
  assert.equal(fx.identityRepo.getName(foreignId).is_falsified, 0, '跨画师写入被拒绝');

  const missing = await falsify(fx.base, fx.artistId, 999999);
  assert.equal(missing.status, 404);

  const badId = await call(fx.base, `/api/artists/${fx.artistId}/names/abc/falsify`, { method: 'POST' });
  assert.equal(badId.status, 400);
  assert.equal(badId.body.error, 'invalid_id');
});

test('72 人工入口：先读真实名称历史（含稳定别名 ID 与证伪状态），再对准确那一条作决定', async (t) => {
  const fx = await fixture(t);
  const read = await call(fx.base, `/api/artists/${fx.artistId}/names`);
  assert.equal(read.status, 200);
  const wrong = read.body.history.find((row) => row.name === '错误别名');
  assert.equal(wrong.id, fx.wrongId, '历史行带稳定别名 ID，用户可据此选择目标');
  assert.equal(wrong.isFalsified, false);
  assert.equal(read.body.history.some((row) => row.name === '改名后正确名'), false, '当前名不在历史列表');

  await falsify(fx.base, fx.artistId, fx.wrongId);
  const after = await call(fx.base, `/api/artists/${fx.artistId}/names`);
  assert.equal(after.body.history.find((row) => row.id === fx.wrongId).isFalsified, true);
  await restore(fx.base, fx.artistId, fx.wrongId);
  const restored = await call(fx.base, `/api/artists/${fx.artistId}/names`);
  assert.equal(restored.body.history.find((row) => row.id === fx.wrongId).isFalsified, false);
});

test('72 画师行提供「名称历史」入口：面板列出真实历史并只调用该行的证伪/撤销端点', async () => {
  const calls = [];
  const history = [
    { id: 21, name: '错误别名', kind: 'alias', at: null, isFalsified: false },
    { id: 22, name: '旧名', kind: 'former', at: '2024-01-02T03:04:05Z', isFalsified: true },
  ];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, method: options.method ?? 'GET' });
    if ((options.method ?? 'GET') === 'GET') {
      return { ok: true, json: async () => ({ history }) };
    }
    const id = Number(url.match(/names\/(\d+)\//)[1]);
    const next = history.map((row) => (row.id === id ? { ...row, isFalsified: !row.isFalsified } : row));
    return { ok: true, json: async () => ({ history: next }) };
  };
  try {
    const Vue = (await import('vue/dist/vue.common.js')).default;
    const options = loadB03Sfc('artist-panel/NameHistory.vue', { UNKNOWN_RESULT: '结果未知' });
    const vm = new (Vue.extend(options))({ propsData: { artistId: 5 } });
    await vm.load();
    assert.equal(vm.rows.length, 2);
    const tree = vm._render();
    assert.equal(byTestId(tree, 'name-history-row').length, 2, '每一条真实历史各一行');
    assert.equal(byTestId(tree, 'name-history-falsify-21').length, 1, '未证伪的行给「证伪」');
    assert.equal(byTestId(tree, 'name-history-restore-22').length, 1, '已证伪的行给「撤销证伪」');
    assert.equal(byTestId(tree, 'name-history-falsified').length, 1, '已证伪状态可见');

    await vm.decide(vm.rows[0]);
    assert.deepEqual(calls.at(-1), { url: '/api/artists/5/names/21/falsify', method: 'POST' });
    assert.equal(vm.rows.find((row) => row.id === 21).isFalsified, true, '按服务端返回的同一历史重绘');
  } finally {
    globalThis.fetch = original;
  }
});
