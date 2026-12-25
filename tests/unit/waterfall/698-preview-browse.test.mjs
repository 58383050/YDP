import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId } from '../web/_notification-sfc.js';
import * as external from '../../../src/web/waterfall/external-links.js';
import { displaySourceRow } from '../../../src/web/waterfall/source-display.js';
import { hdUrlOf, scaleStyleOf } from '../../../src/web/waterfall/preview-model.js';
import { downloadIcon, tableSplitIcon } from '../../../src/web/material-icons.js';

const card = { workId: 7, displaySource: 'P', displayRowIndex: 0,
  sources: [{ source: 'P', sourcePid: '21', originUrl: 'https://i.pximg.net/abc.jpg' }],
  tags: ['sky','hero','noise','series','circle'], tagTypes: {
    sky: 'general', hero: 'character', noise: 'faults', series: 'copyright', circle: 'circle',
  } };
const artist = { name: 'local', accounts: [
  { platform: 'P', accountUid: '27', displayName: 'name' },
  { platform: 'D', displayName: 'wrong', homepageUrl: 'https://danbooru.donmai.us/artists/9' },
] };
function toolbar(zoomed, item = card) {
  const options = loadSfc('waterfall/PreviewToolbar.vue', {
    ...external, displaySourceRow, downloadIcon, tableSplitIcon, translate: () => '',
    DownloadTierMenu: {}, RotateIcon: {},
  });
  return renderSfc(options, { artist, card: item, index: 0, total: 1, currentMode: 'Original', zoomed });
}
test('609 circle suppresses matching profile but preserves other artists', () => {
  const { vm } = toolbar(false, { ...card, tags: ['other', 'name', 'other', 'sky'],
    tagTypes: { name: 'circle', other: 'artist', sky: 'general' } });
  assert.deepEqual(vm.profiles, []);
  assert.deepEqual(vm.tagRows.map(row => row.tag), ['name', 'other']);
});

test('41 详情只出当前平台画师主页，Pixiv 图片域显示站名', () => {
  const { vm } = toolbar(false);
  assert.equal(vm.siteName, 'Pixiv');
  assert.deepEqual(vm.profiles.map(p => [p.name,p.href]), [['name','https://www.pixiv.net/users/27/artworks']]);
});
test('609 默认展示社团、画师、版权和角色，隐藏普通和缺陷标签', () => {
  assert.deepEqual(toolbar(false).vm.tagRows.map(r => r.tag), ['circle','series','hero']);
});
test('698 查看大图与缩小共用一个位置', () => {
  const initial = toolbar(false).tree;
  assert.equal(byTestId(initial, 'preview-scale-Original')[0].data.attrs.title, '查看大图');
  assert.equal(byTestId(initial, 'preview-zoom-out').length, 0);
  const next = toolbar(true).tree;
  assert.equal(byTestId(next, 'preview-zoom-out')[0].data.attrs.title, '缩小');
  assert.equal(byTestId(next, 'preview-scale-Original').length, 0);
});
test('41 缺日期仍保留时间标签，画师主页位于左侧标签区', () => {
  const { tree } = toolbar(false);
  assert.equal(byTestId(tree, 'preview-time')[0].children[0].text.trim(), '上传时间未知');
  assert.equal(byTestId(byTestId(tree, 'preview-tags')[0], 'preview-artist').length, 1);
});
test('707 加载中复用封面，切图和销毁取消旧请求', async t => {
  const signals = [];
  t.mock.method(globalThis, 'fetch', (_, init) => {
    signals.push(init?.signal);
    return new Promise(() => {});
  });
  const options = loadSfc('waterfall/PreviewImage.vue', { hdUrlOf, scaleStyleOf, coverUrlOf: () => 'blob:cover' });
  const { vm, tree } = renderSfc(options, { card });
  t.after(() => { vm.endDrag = () => {}; vm.$destroy(); });
  assert.equal(byTestId(tree, 'preview-cover')[0]?.data.attrs.src, 'blob:cover');
  vm.load();
  assert.equal(signals[0].aborted, true);
  vm.endDrag = () => {};
  vm.$destroy();
  assert.equal(signals[1].aborted, true);
});
