import test from 'node:test';
import assert from 'node:assert/strict';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };
import { byTestId, loadB03Named, loadB03Sfc, renderB03Sfc, textOf } from './_sfc.mjs';
import { formatNewSiteBadge } from '../../../src/web/waterfall/new-site-api.js';

test('126 来源管理完整渲染服务端菜单，新增绑定提交原站点键', async context => {
  const options = loadB03Sfc('artist-panel/SourceManagerModal.vue', { tokens, SourceReminders: {} });
  options.beforeCreate = function () { this.$vuetify = { theme: { dark: false } }; };
  const bindingSources = ['P', 'Y', 'D', 'TWITTER', 'TUMBLR', 'K', 'S'];
  const panel = { artists: [], bindingSources };
  const { tree, vm } = renderB03Sfc(options, { artistId: 7, panel });
  const [select] = byTestId(tree, 'source-manager-new-platform');
  assert.deepEqual(select.children.map(option => option.data.domProps.value), bindingSources);
  const saved = Promise.withResolvers();
  context.mock.method(globalThis, 'fetch', async (url, request) => {
    saved.resolve([url, request.method, JSON.parse(request.body)]);
    return Response.json({ ok: true });
  });
  vm.form = { platform: 'TUMBLR', accountUid: 'art', displayName: 'Artist' };
  vm.add();
  assert.deepEqual(await saved.promise, ['/api/accounts', 'POST', { artistId: 7, ...vm.form }]);
});

test('126 画师行名称后显示文件夹来源，来源未知时不显示', () => {
  const { ERROR_STATES } = loadB03Named('artist-panel/RowStatus.vue', 'ERROR_STATES');
  const options = loadB03Sfc('artist-panel/ArtistRow.vue', {
    SourceButtons: {}, RowStatus: {}, NameHistory: {}, ERROR_STATES, formatNewSiteBadge,
  });
  const entry = { type: 'artist', rowKey: 'a7', artistId: 7, name: 'Artist', accounts: [], tasks: [] };
  const render = folderSource => renderB03Sfc(options, { entry: { ...entry, folderSource } }).tree;
  const tree = render('TU');
  assert.equal(textOf(byTestId(tree, 'folder-source')[0]), 'TU');
  assert.match(textOf(tree), /Artist\s*TU/);
  assert.equal(byTestId(render(null), 'folder-source').length, 0);
});
