import test from 'node:test';
import assert from 'node:assert/strict';
import { byTestId, loadSfc, renderSfc, textOf } from '../web/_notification-sfc.js';
import * as links from '../../../src/web/waterfall/external-links.js';
import { displaySourceRow } from '../../../src/web/waterfall/source-display.js';

test('646/692 详情页仅显示来源多页位置，与 ID 和时间共用胶囊样式', () => {
  const toolbar = loadSfc('waterfall/PreviewToolbar.vue', {
    ...links, displaySourceRow, DownloadTierMenu: {}, RotateIcon: {}, downloadIcon: '', tableSplitIcon: '',
  });
  const source = { source: 'Y', siteOrigin: 'https://yande.re', sourcePid: '100', postPage: { position: 2, total: 2 } };
  const card = { displaySource: 'Y', displayRowIndex: 0, sources: [source] };
  const render = () => renderSfc(toolbar, { card, currentMode: 'Original' }).tree;
  const tree = render();
  assert.equal(byTestId(tree, 'preview-index').length, 0);
  const [page] = byTestId(tree, 'preview-post-page');
  assert.equal(textOf(page).trim(), '2 / 2');
  for (const name of ['preview-post-id', 'preview-time']) {
    assert.equal(page.data.staticClass, byTestId(tree, name)[0].data.staticClass);
  }
  delete source.postPage;
  assert.equal(byTestId(render(), 'preview-post-page').length, 0);
});
