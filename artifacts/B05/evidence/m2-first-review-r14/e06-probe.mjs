// r14 E06：同一探针（红/绿各跑一次）
// 判据 1：store.setWaterfallView 按值直传（运行期，隔离 Node 进程）
// 判据 2：WaterfallPage.applyView 源码无缺省修补（源码级——缺字段载荷在真实链上不可达，无法运行期区分）
import fs from 'node:fs';
import { getWaterfallUi, setWaterfallView } from 'file:///D:/program%20files/tools/codeg-YDP/src/web/shell/store.js';

let fails = 0;
const check = (name, ok, detail) => {
  console.log(`E06_CHECK ${name}=${ok ? 'PASS' : 'FAIL'} ${detail ?? ''}`);
  if (!ok) fails += 1;
};

// 1) store 直传
setWaterfallView({ viewId: undefined, version: 'bad', page: 0 });
const wf = getWaterfallUi();
check('store-invalid-passthrough', wf.viewId === undefined && wf.version === 'bad' && wf.page === 0,
  JSON.stringify({ viewId: wf.viewId, version: wf.version, page: wf.page }));
setWaterfallView({ viewId: 'wf-9-1', version: 3, page: 2 });
const wf2 = getWaterfallUi();
check('store-legal-passthrough', wf2.viewId === 'wf-9-1' && wf2.version === 3 && wf2.page === 2,
  JSON.stringify({ viewId: wf2.viewId, version: wf2.version, page: wf2.page }));

// 2) 组件源码无修补
const src = fs.readFileSync('D:/program files/tools/codeg-YDP/src/web/waterfall/WaterfallPage.vue', 'utf8');
const patterns = ['payload.items ??', 'payload.pageCount ??', 'viewId ?? null', "Number(version) || 0", 'Number.isInteger(page) && page >= 1'];
const hits = patterns.filter((p) => src.includes(p));
check('component-no-repair-expressions', hits.length === 0, JSON.stringify(hits));
check('component-direct-mapping',
  src.includes('const pageItems = payload.items;') && src.includes('this.pageCount = payload.pageCount;'));

console.log(`E06_RESULT=${fails === 0 ? 'PASS' : 'FAIL/' + fails}`);
process.exit(fails === 0 ? 0 : 1);
