// B09 整改 r9（seq 526）：从恢复页点「继续反查」时，页面回读必须沿用恢复范围，
// 并把本会话推进的图并入范围；普通会话仍回读完整结果页。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(import.meta.dirname, '../../../src/web/misc-search');
const page = fs.readFileSync(path.join(DIR, 'MiscSearchPage.vue'), 'utf8');

function fragment(start, end) {
  const a = page.indexOf(start);
  const b = page.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `${start} 仍在页面里`);
  return page.slice(a, b);
}

function methodsOf(names, deps) {
  const body = names.map(([start, end]) => fragment(start, end)).join('');
  const keys = Object.keys(deps);
  return Function(...keys, `return ({${body}});`)(...keys.map((key) => deps[key]));
}

test('526 续跑：恢复页继续后按恢复范围＋推进会处理 id 回读', async () => {
  const calls = [];
  const methods = methodsOf([['    advance() {', '    close() {']], {
    advanceBatch: async (batchId, limit) => ({ batchId, limit, processed: 1, touchedImageIds: [2, 3] }),
  });
  const vm = {
    data: { batchId: 7, canContinue: true, status: 'closed' },
    restoreScope: [2],
    run(task) { return task(); },
    refresh(batchId, options) {
      calls.push({ batchId, options });
      if (options?.restore) this.restoreScope = options.scope;
      return Promise.resolve(null);
    },
  };
  await methods.advance.call(vm);
  assert.deepEqual(calls, [{ batchId: 7, options: { restore: true, scope: [2, 3] } }]);
  assert.deepEqual(vm.restoreScope, [2, 3], '回读携带的范围含本会话处理过的图');
});

test('526 续跑：普通会话继续仍回读完整结果页', async () => {
  const calls = [];
  const methods = methodsOf([['    advance() {', '    close() {']], {
    advanceBatch: async (batchId) => ({ batchId, processed: 1, touchedImageIds: [2] }),
  });
  const vm = {
    data: { batchId: 8, canContinue: true, status: 'open' },
    restoreScope: null,
    run(task) { return task(); },
    refresh(batchId, options) { calls.push({ batchId, options }); return Promise.resolve(null); },
  };
  await methods.advance.call(vm);
  assert.deepEqual(calls, [{ batchId: 8, options: undefined }]);
});

test('526 续跑：恢复首帧记下服务端交出的范围，普通读面清空范围', async () => {
  const seen = [];
  const methods = methodsOf([['    refresh(batchId = this.batchId, options = undefined) {', '    advance() {']], {
    readBatch: async (batchId, options) => {
      seen.push({ batchId, options });
      return { batchId, scope: options?.restore ? [5] : undefined };
    },
  });
  const vm = {
    batchId: 9,
    data: null,
    root: '',
    disputeNote: '',
    restoreScope: null,
    run(task) { return task(); },
  };
  await methods.refresh.call(vm, 9, { restore: true });
  assert.deepEqual(vm.restoreScope, [5], '恢复范围由服务端读面唯一下发');
  await methods.refresh.call(vm, 9);
  assert.equal(vm.restoreScope, null, '完整读面不再是恢复会话');
});
