// B09 整改 r11／r18（seq 525 / G546）：点击定位请求的交付与失效由点击请求边界决定，不依赖重挂载时序。
// 场景按 r5 交错反例：面板已开时同一 Vue flush 前两次点击；随后两次普通重开不得读到旧意图。
import test from 'node:test';
import assert from 'node:assert/strict';
import Vue from 'vue';
import { getPanelUi, setPanelOpen, setPanelSearch, setViewingArtist } from '../../../src/web/shell/store.js';
import { openArtistTarget } from '../../../src/web/misc-search/open-artist.js';
import { onArtistFocus } from '../../../src/web/misc-search/artist-focus.js';
import { sessionFor } from './525-search-bind.js';

const ARTISTS = [
  { artistId: 1, name: 'One', accounts: [{ platform: 'Y', accountUid: '777' }] },
  { artistId: 2, name: 'Two', accounts: [{ platform: 'Y', accountUid: '777' }] },
  { artistId: 3, name: 'Three', accounts: [{ platform: 'Y', accountUid: '888' }] },
];

function mountedPanel() {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ artists: [] }) });
  const ui = getPanelUi();
  const { session } = sessionFor({ artists: ARTISTS, fetchImpl, visible: [1, 2, 3] });
  const seen = [];
  const off = onArtistFocus((request) => {
    seen.push(request.artistId);
    session.focus(request);
  });
  Vue.nextTick(() => session.restore(ui.panelSearch, ui.panelMode, true));
  return { session, seen, off };
}

test('525 生命周期：面板已开时同一 flush 前两次点击各自交付，普通重开读不到旧意图', async () => {
  setViewingArtist(null);
  setPanelSearch('');
  setPanelOpen(true);
  await Vue.nextTick();
  const panel = mountedPanel();
  await Vue.nextTick();

  const first = openArtistTarget({ kind: 'artist-panel', artistId: 1, term: 'Y:777' });
  const second = openArtistTarget({ kind: 'artist-panel', artistId: 2, term: 'Y:777' });
  await Vue.nextTick();
  await Promise.all([first, second]);
  assert.deepEqual(panel.seen, [1, 2], '同一 flush 前的两次点击各自送达，不互相覆盖');
  assert.equal(panel.session.state.term, 'Y:777');
  assert.equal(panel.session.state.focusId, 2, '两次点击按序交付，最后一次目标生效');

  panel.off();
  setPanelOpen(false);
  await Vue.nextTick();
  setPanelSearch('Y:888');
  setPanelOpen(true);
  await Vue.nextTick();
  const afterOther = mountedPanel();
  await Vue.nextTick();
  assert.equal(afterOther.session.state.focusId, null, '普通重开按本次检索命中定位，不读旧点击');
  afterOther.off();

  setPanelOpen(false);
  await Vue.nextTick();
  setPanelSearch('Y:777');
  setPanelOpen(true);
  await Vue.nextTick();
  const afterSame = mountedPanel();
  await Vue.nextTick();
  assert.equal(afterSame.session.state.focusId, null, '普通重开同词也不得领取旧点击目标');
  afterSame.off();
  setPanelOpen(false);
  setPanelSearch('');
  setViewingArtist(null);
});
