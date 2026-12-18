import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionFor } from './525-search-bind.js';
import { getPanelUi, setPanelMode, setPanelSearch, setNotificationsUi } from '../../../src/web/shell/store.js';

test('525 D002 退出异常筛选只恢复本地条件，显式提交才定位', async () => {
  const { session, focused } = sessionFor({
    fetchImpl: async () => ({ ok: true, json: async () => ({ artists: [{ artistId: 8 }] }) }),
  });
  await session.restore('NAME', 'search', false);
  assert.deepEqual([...session.state.hits], [8]);
  assert.deepEqual(focused, []);
  await session.submit('NAME');
  assert.deepEqual(focused, [8]);
});

for (const mode of ['search', 'exception']) {
  test(`525 D003 运行换代清空 ${mode}，同一运行保留`, () => {
    const ui = getPanelUi();
    setPanelMode('search');
    setNotificationsUi({ runId: 'a' });
    setPanelSearch('old');
    setPanelMode(mode);
    setNotificationsUi({ expanded: true });
    setNotificationsUi({ runId: 'a' });
    assert.equal(ui.panelDraft, 'old');
    setNotificationsUi({ runId: 'b' });
    setPanelMode('search');
    assert.deepEqual([ui.panelSearch, ui.panelDraft], ['', '']);
  });
}
