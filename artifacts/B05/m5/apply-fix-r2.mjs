// B05M5 契约整改 r2（对应一审增量 r2 的 3 条阻断）
// 只改契约数据，不动 plan、不动 src/tests。
import fs from 'node:fs';

const DIR = 'artifacts/B05/m5/contract';
const read = (f) => JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8'));
const write = (f, j) => fs.writeFileSync(`${DIR}/${f}`, JSON.stringify(j, null, 2) + '\n', 'utf8');

const sim = read('similarity.json');
const web = read('web.json');

// R2-B03：comparator-test 必须登记 alignedHitOf（计画 §6 681 经该具名导出断言）
const ctest = sim.modules.find((m) => m.id === 'similarity/comparator-test');
if (!ctest.dependsOn.includes('similarity/comparator#alignedHitOf')) {
  ctest.dependsOn.push('similarity/comparator#alignedHitOf');
}

// R2-B01：675 无测试模块 —— 新增 artist-scope-test，覆盖簇/配对/执行三处同画师约束
if (!sim.modules.some((m) => m.id === 'similarity/artist-scope-test')) {
  sim.modules.push({
    id: 'similarity/artist-scope-test',
    path: 'tests/unit/similarity/artist-scope.test.js',
    kind: 'test',
    problem: '断言跨画师作品既不并簇也不进入比较配对',
    exports: [],
    dependsOn: [
      'similarity/cluster#buildClusters',
      'similarity/pairing#planPairs',
      'similarity/executor#ensure',
      'similarity/repository#getCompletedPairFact',
      'waterfall/repository#cardsOf',
    ],
    changeReason: 'GM-015 同画师约束同源',
    seqs: [675],
    sourceRef: '§1:13, §4:767',
    notes: '',
  });
}

// R2-B02：DPY 生产装配接线 —— 页面必须装配 confirm 与两个入口组件
const page = web.modules.find((m) => m.id === 'web/waterfall-page');
for (const d of ['web/dpy-confirm#createDpyConfirm', 'web/dpy-confirm-dialog#default', 'web/card-context-menu#default']) {
  if (!page.dependsOn.includes(d)) page.dependsOn.push(d);
}
const confirm = web.modules.find((m) => m.id === 'web/dpy-confirm');
for (const d of ['web/dpy-confirm-dialog#default', 'web/card-context-menu#default']) {
  if (!confirm.dependsOn.includes(d)) confirm.dependsOn.push(d);
}

write('similarity.json', sim);
write('web.json', web);

// 重建 index：domains 的 modules/bytes 与 totals 由实际文件复算，不手写
const idx = read('index.json');
let mods = 0;
let deps = 0;
const seqs = new Set();
for (const d of idx.domains) {
  const raw = fs.readFileSync(`${DIR}/${d.file}`, 'utf8');
  const j = JSON.parse(raw);
  d.modules = j.modules.length;
  d.bytes = Buffer.byteLength(raw);
  mods += j.modules.length;
  for (const m of j.modules) {
    deps += Array.isArray(m.dependsOn) ? m.dependsOn.length : 0;
    for (const s of m.seqs || []) seqs.add(Number(s));
  }
}
idx.totals = { modules: mods, deps, seqs: seqs.size };
write('index.json', idx);

console.log(`APPLIED modules=${mods} deps=${deps} seqs=${seqs.size}`);
