// seq 10 / 505（入口①）：搜索候选面板的两候选选择与确认错误呈现。
// 两候选各自带确认按钮，确认走 POST /binding-candidates/:id/confirm；
// 同站类 danbooru 冲突的 409 必须原样显示后端中文 payload.error，不伪造、不降级。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId, textOf } from '../web/_notification-sfc.js';
import { bindingFailureMessage } from '../../../src/web/artist-panel/binding-error.js';

const tokens = {
  colors: { light: { border: '#000', background: '#fff' } },
  layout: { radiusPx: 4 },
  rowState: { newArtistAccentLight: '#2e7d32', newArtistAccentDark: '#66bb6a', newArtistBadgeBgLight: '#e8f5e9', newArtistBadgeBgDark: '#1b3a24' },
};
const candidates = [
  { candidateId: 11, platform: 'Y', accountUid: '501', displayName: 'first', evidence: [], queued: undefined },
  { candidateId: 22, platform: 'Y', accountUid: '502', displayName: 'second', evidence: [], queued: undefined },
];

function component(result) {
  const options = loadSfc('artist-panel/SearchCandidates.vue', {
    tokens,
    bindingFailureMessage,
    SourceButtons: { name: 'SourceButtons', render: (h) => h('div') },
  });
  const base = options.data;
  options.data = function () {
    return { ...base.call(this), expanded: {}, busy: false, error: '', targetId: null };
  };
  return options;
}

test('10/505 two candidates each expose a confirm bound to its own candidate id', async (t) => {
  const sent = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent.push([url, init?.method ?? 'GET']);
    return { ok: true, json: async () => ({ account: { artist_id: 7 } }) };
  };
  t.after(() => { globalThis.fetch = original; });

  const { vm, tree } = renderSfc(component({
    outcome: 'ok',
    candidates,
  }), {
    result: { outcome: 'ok', candidates },
    targets: [{ artistId: 7, name: 'home' }],
  });
  const confirmButtons = byTestId(tree, 'candidate-confirm');
  assert.equal(confirmButtons.length, 2);
  assert.match(textOf(tree), /first/);
  assert.match(textOf(tree), /second/);

  await vm.confirm(11);
  await vm.confirm(22);
  assert.deepEqual(sent, [
    ['/api/binding-candidates/11/confirm', 'POST'],
    ['/api/binding-candidates/22/confirm', 'POST'],
  ]);
  assert.equal(vm.error, '');
});

test('10/505 409 payload carries the catalog-limit Chinese error verbatim', async (t) => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ error: '一个画师文件夹仅支持绑定一条类danbooru建表结果' }),
  });
  t.after(() => { globalThis.fetch = original; });

  const { vm, tree } = renderSfc(component({ outcome: 'ok', candidates }), {
    result: { outcome: 'ok', candidates },
    targets: [{ artistId: 7, name: 'home' }],
  });
  assert.equal(byTestId(tree, 'candidate-error').length, 0);
  await vm.confirm(11);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(vm.error, '一个画师文件夹仅支持绑定一条类danbooru建表结果');
  assert.equal(byTestId(vm._render(), 'candidate-error').length, 1);
});
