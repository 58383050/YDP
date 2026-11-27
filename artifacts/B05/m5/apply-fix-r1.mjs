// B05M5 契约表一审 r1 整改（B01—B07）：只改契约数据，不改计划、不动 src/tests。
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'D:/program files/tools/codeg-YDP/artifacts/B05/m5/contract';
const LIMIT = 20000;
const log = [];

const read = (dom) => JSON.parse(fs.readFileSync(path.join(DIR, `${dom}.json`), 'utf8'));
const write = (dom, j) => fs.writeFileSync(path.join(DIR, `${dom}.json`), JSON.stringify(j, null, 2) + '\n', 'utf8');
const mod = (j, id) => {
  const m = j.modules.find((x) => x.id === id);
  if (!m) throw new Error(`missing module ${id}`);
  return m;
};
const addUnique = (arr, ...vals) => {
  for (const v of vals) if (!arr.includes(v)) arr.push(v);
};
const delAll = (arr, ...vals) => {
  for (const v of vals) {
    const i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1);
  }
};

// ---------- similarity ----------
{
  const j = read('similarity');
  // B02：675（仅同画师比较）落点＝pairing（生成配对）与 executor（执行比较）
  const pairing = mod(j, 'similarity/pairing');
  pairing.problem = '按同画师范围生成页对配对清单与跨轮复用结果';
  pairing.changeReason = 'GM-015/302 同画师页级配对与跨轮复用';
  addUnique(pairing.seqs, 675);
  const executor = mod(j, 'similarity/executor');
  addUnique(executor.seqs, 675);
  // B06：cover-state 原 seqs 为空
  const cover = mod(j, 'similarity/cover-state');
  addUnique(cover.seqs, 683);
  write('similarity', j);
  log.push('B02 similarity/pairing +675, executor +675；B06 cover-state +seq683');
}

// ---------- crawl ----------
{
  const j = read('crawl');
  // B06：cover-state 的唯一消费方＝gates-release（组合根注入）
  const gates = mod(j, 'crawl/gates-release');
  addUnique(gates.dependsOn, 'similarity/cover-state#createCoverStateReader');
  // B07：engine 依赖逐记录流水线（task-steps）
  const engine = mod(j, 'crawl/engine');
  addUnique(engine.dependsOn, 'crawl/task-steps#processRecord', 'crawl/task-steps#afterTask');
  // B07：drain 不再导出与 engine 重名的 runTasks（只经注入使用）
  const drain = mod(j, 'crawl/drain');
  delAll(drain.exports, 'runTasks');
  write('crawl', j);
  log.push('B06 gates-release dep+cover-state；B07 engine dep+task-steps；B07 drain -exports:runTasks');
}

// ---------- dpy ----------
{
  const j = read('dpy');
  // B07：arbitrate 同事务读 latestDecisionOf
  const comp = mod(j, 'dpy/computation');
  addUnique(comp.dependsOn, 'dpy/repository#latestDecisionOf');
  // B06：computation 的构造点＝routes 装配
  const routes = mod(j, 'dpy/routes');
  addUnique(routes.dependsOn, 'dpy/computation#createDpyComputation');
  // B01：760 用例在 mark-test
  const markTest = mod(j, 'dpy/mark-test');
  addUnique(markTest.seqs, 760);
  write('dpy', j);
  log.push('B07 computation dep+latestDecisionOf；B06 routes dep+createDpyComputation；B01 mark-test +760');
}

// ---------- waterfall ----------
{
  const j = read('waterfall');
  // B07：foundation 持有的 orderProjection 需要 repository.listMarkers
  const found = mod(j, 'waterfall/foundation');
  addUnique(found.dependsOn, 'dpy/repository#listMarkers');
  // B07：view 消费 clusterKey
  const view = mod(j, 'waterfall/view');
  addUnique(view.dependsOn, 'similarity/cluster#clusterKey');
  // B01：677/1041 的用例在 cluster-spec
  const cspec = mod(j, 'waterfall/cluster-spec');
  addUnique(cspec.seqs, 677, 1041);
  // B01：757 的用例在 dpy-spec；B05：装配面 dpy-confirm 进入 e2e 依赖
  const dspec = mod(j, 'waterfall/dpy-spec');
  addUnique(dspec.seqs, 757);
  addUnique(dspec.dependsOn, 'web/dpy-confirm#createDpyConfirm');
  // B03：683 的前端 DOM 断言新落点
  if (!j.modules.some((m) => m.id === 'waterfall/admission-spec')) {
    j.modules.push({
      id: 'waterfall/admission-spec',
      path: 'tests/e2e/waterfall/admission.spec.js',
      kind: 'test',
      problem: '验证 DOM 按可见区域渲染且不跳过作品准入与发布门槛',
      exports: [],
      dependsOn: ['web/waterfall-page#default', 'waterfall/routes#createWaterfallRoutes'],
      changeReason: 'GM-300/324 DOM 可见区域与准入门槛',
      seqs: [683],
      sourceRef: '§2:683, §6:683',
      notes: 'B03 整改：683 第二句此前只有服务端断言。',
    });
  }
  write('waterfall', j);
  log.push('B07 foundation+listMarkers, view+clusterKey；B01 cluster-spec+677/1041, dpy-spec+757；B03 +waterfall/admission-spec');
}

// ---------- wiring ----------
{
  const j = read('wiring');
  // B07：唯一订阅配对完成
  const sim = mod(j, 'wiring/similarity');
  addUnique(sim.dependsOn, 'similarity/executor#subscribePairCompleted');
  write('wiring', j);
  log.push('B07 wiring/similarity dep+subscribePairCompleted');
}

// ---------- web ----------
{
  const j = read('web');
  // B04：waterfall-page 只保留页面渲染与完成刷新重锚
  const page = mod(j, 'web/waterfall-page');
  page.problem = '渲染瀑布流页面并在完成事实后刷新重锚回顶';
  delAll(page.dependsOn, 'web/waterfall-api#markDpy');
  // B04/B05：DPY 确认装配独立成预拆文件
  if (!j.modules.some((m) => m.id === 'web/dpy-confirm')) {
    j.modules.push({
      id: 'web/dpy-confirm',
      path: 'src/web/waterfall/dpy-confirm.js',
      kind: 'web',
      problem: '装配 DPY 确认对话框与右键入口并提交标记',
      exports: ['createDpyConfirm'],
      dependsOn: ['web/waterfall-api#markDpy', 'web/dpy-model#dpyAnchor'],
      changeReason: 'GM-040/045/046 DPY 确认装配',
      seqs: [752, 753, 754],
      sourceRef: '§4:766, §7:799, §7:930',
      notes: '计划 §7 预拆文件，体积预算 ≈1600 B（≤20000 B）；B04/B05 整改。',
    });
  }
  write('web', j);
  log.push('B04 waterfall-page 去 markDpy 与 DPY 装配；B05 +web/dpy-confirm');
}

// ---------- index 重算 ----------
{
  const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
  const domains = [];
  let totalModules = 0;
  let totalDeps = 0;
  const seqSet = new Set();
  for (const d of idx.domains) {
    const j = JSON.parse(fs.readFileSync(path.join(DIR, d.file), 'utf8'));
    const bytes = fs.statSync(path.join(DIR, d.file)).size;
    if (bytes > LIMIT) throw new Error(`${d.file} 超限 ${bytes}`);
    domains.push({ domain: j.domain, file: d.file, modules: j.modules.length, bytes });
    totalModules += j.modules.length;
    for (const m of j.modules) {
      totalDeps += Array.isArray(m.dependsOn) ? m.dependsOn.length : 0;
      for (const s of m.seqs ?? []) seqSet.add(Number(s));
    }
  }
  idx.domains = domains;
  idx.totals = { modules: totalModules, deps: totalDeps, seqs: seqSet.size };
  const body = JSON.stringify(idx, null, 2) + '\n';
  if (Buffer.byteLength(body) > LIMIT) throw new Error(`index.json 超限 ${Buffer.byteLength(body)}`);
  fs.writeFileSync(path.join(DIR, 'index.json'), body, 'utf8');
  log.push(`index 重算 modules=${totalModules} deps=${totalDeps} seqs=${seqSet.size} files=${domains.length + 1}`);
}

for (const l of log) console.log(' - ' + l);
