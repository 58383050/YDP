// 第4阶段（用户 2026-12-19 裁决）：杂图反查结果页为检索所得画师单设「导入到画师列表」按钮。
// 规则原文：用户主动点击后复用现有画师核实、建联和完整导入流程，已有画师复用不新建；
// 证据不足或冲突进入既有确认流程。不得新建第二套注册路径。
// 判定必须是纯函数（输入→输出、不碰 DB/UI），本文件只测规划语义，不启动服务。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/misc-search/import-artist.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const MODULE = new URL('../../../src/server/misc-search/import-artist.js', import.meta.url);
const load = () => import(MODULE.href);

test('第4阶段 导入：已登记画师只复用，不产生任何写动作', async () => {
  const { planArtistImport } = await load();
  const plan = planArtistImport({ view: { state: 'registered', artistId: 12, platform: 'Y', accountUid: '501' } });
  assert.equal(plan.kind, 'reuse', '已有画师直接复用');
  assert.equal(plan.artistId, 12);
  assert.equal(plan.write, null, '复用不得带写动作');
});

test('第4阶段 导入：未登记但有平台稳定身份，走既有识别/建联，不新建第二套注册', async () => {
  const { planArtistImport } = await load();
  const plan = planArtistImport({
    view: { state: 'unregistered', platform: 'Y', accountUid: '777', artist: { id: '777', name: '画师乙' } },
  });
  assert.equal(plan.kind, 'identify', '未登记走既有识别建联');
  // 落点必须是既有身份端点，不是杂图域新造的注册端点。
  assert.equal(plan.endpoint, '/api/identify');
  assert.deepEqual(plan.body, { input: 'Y:777' }, '沿用既有输入形态，不发明新载荷');
});

test('第4阶段 导入：存疑画师只进既有确认流程，不自动绑定', async () => {
  const { planArtistImport } = await load();
  const plan = planArtistImport({ view: { state: 'disputed', platform: 'Y', accountUid: '501', candidates: [7, 8] } });
  assert.equal(plan.kind, 'confirm', '存疑不得自动绑定');
  assert.match(plan.endpoint, /\/api\/binding-candidates\/\d+\/confirm$/, '走既有人工确认入口');
  assert.equal(plan.autoBind, false);
});

test('第4阶段 导入：无平台身份的算法命中不冒充已登记，也不自动建画师', async () => {
  const { planArtistImport } = await load();
  const plan = planArtistImport({
    view: { state: 'unregistered', platform: null, accountUid: null, artist: { id: 'algo-9', name: '画师丙' } },
  });
  assert.equal(plan.kind, 'confirm', '无稳定身份只能进人工确认');
  assert.equal(plan.autoBind, false);
  assert.equal(plan.artistId, undefined, '不得凭空造已建画师身份');
});

test('第4阶段 导入：未知态不臆造落点，不产计划也不返回禁用态', async () => {
  const { planArtistImport } = await load();
  assert.equal(planArtistImport({ state: 'unknown_state' }), null, '未知态不臆造落点');
  assert.equal(planArtistImport(), null);
  assert.equal(planArtistImport({ state: 'registered' }), null, '缺稳定身份不臆造复用');
});

test('第4阶段 导入：唯一权威——杂图域不新增第二套注册实现', () => {
  const text = fs.readFileSync(MODULE, 'utf8');
  assert.doesNotMatch(text, /INSERT INTO artist/i, '不得直接写身份表');
  assert.doesNotMatch(text, /misc-search\/artists/, '不得新造注册端点');
  assert.match(text, /\/api\/identify/, '复用既有识别端点');
});