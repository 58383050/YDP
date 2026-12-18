import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, componentsOf } from '../web/_notification-sfc.js';
import { stepOf } from '../../../src/web/waterfall/preview-model.js';

test('690/692 同一作品跨页导航时工具条与主图始终指向当前页，首尾不循环', () => {
  const component = name => ({ name, props: ['card'] });
  const dialog = loadSfc('waterfall/PreviewDialog.vue', {
    PreviewToolbar: component('PreviewToolbar'), PreviewImage: component('PreviewImage'), VIcon: {},
    stepOf, rotationOf: () => 0,
  });
  dialog.computed.cssVars = () => ({});
  dialog.methods.leaveDetail = () => {};
  dialog.methods.prefetchNext = () => {};
  const cards = ['p1', 'p0'].map(pageKey => ({ workId: 42, pageKey }));
  const { vm } = renderSfc(dialog, { cards, artists: [], start: 1, preloadCount: 0 });
  function current(pageKey) {
    const tree = vm._render();
    for (const name of ['PreviewImage', 'PreviewToolbar']) {
      const [node] = componentsOf(tree, name);
      assert.equal(node.componentOptions.propsData.card.pageKey, pageKey);
      assert.equal(node.data.attrs?.index, undefined);
      assert.equal(node.data.attrs?.total, undefined);
    }
  }
  current('p0');
  vm.dispatch('next');
  current('p0');
  vm.dispatch('prev');
  current('p1');
  vm.dispatch('prev');
  current('p1');
  vm.dispatch('next');
  current('p0');
});
