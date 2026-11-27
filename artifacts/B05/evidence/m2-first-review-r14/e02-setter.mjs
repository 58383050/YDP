// r14 E02：隔离 Node 进程载入真实 store.js，核 setWaterfallView 是否按值直传
import { getWaterfallUi, setWaterfallView } from 'file:///D:/program%20files/tools/codeg-YDP/src/web/shell/store.js';

const out = (k, v) => console.log(`${k}=${JSON.stringify(v)}`);
const snap = () => {
  const wf = getWaterfallUi();
  return { viewId: wf.viewId, version: wf.version, page: wf.page };
};
const types = () => {
  const wf = getWaterfallUi();
  return { viewId: typeof wf.viewId, version: typeof wf.version, page: typeof wf.page };
};

out('E02_INITIAL', { value: snap(), types: types() });

setWaterfallView({ viewId: undefined, version: 'bad', page: 0 });
out('E02_INVALID_PASSTHROUGH', { value: snap(), types: types() });

setWaterfallView({ viewId: 'wf-2-1700000000000', version: 2, page: 2 });
out('E02_LEGAL', { value: snap(), types: types() });

// 复核：不传字段（undefined）时是否仍被改写
setWaterfallView({});
out('E02_EMPTY_ARGS', { value: snap(), types: types() });

const wf = getWaterfallUi();
const okInvalid = wf === getWaterfallUi();
const pass =
  (() => {
    setWaterfallView({ viewId: undefined, version: 'bad', page: 0 });
    const a = getWaterfallUi();
    return a.viewId === undefined && a.version === 'bad' && a.page === 0;
  })() &&
  (() => {
    setWaterfallView({ viewId: 'wf-2-1700000000000', version: 2, page: 2 });
    const b = getWaterfallUi();
    return b.viewId === 'wf-2-1700000000000' && b.version === 2 && b.page === 2;
  })();
console.log(`E02_RESULT=${pass ? 'PASS' : 'FAIL'}`);
console.log(`E02_SAME_OBSERVABLE=${okInvalid}`);
process.exit(pass ? 0 : 1);
