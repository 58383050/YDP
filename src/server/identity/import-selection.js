// 导入/新增画师时的勾选策略唯一实现点（由 ui_pref.import_select_only_new_artist 控制）：
// - 开启（true）：仅勾选该新画师（清除其他旧勾选，不产生多画师混选）；
// - 关闭（false，默认）：保持当前 artist_selection 不变，不自动叠加勾选。
import { createStatements } from '../db/statements.js';
import { IMPORT_SELECT_ONLY_NEW_ARTIST, readPrefValue } from '../platform/ui-pref-catalog.js';

export function createImportSelection(db) {
  const { one, run } = createStatements(db);
  return {
    applyImportSelection(artistId) {
      const row = one('SELECT value FROM ui_pref WHERE key = ?', IMPORT_SELECT_ONLY_NEW_ARTIST);
      if (readPrefValue(IMPORT_SELECT_ONLY_NEW_ARTIST, row?.value ?? null) !== true) return false;
      run('DELETE FROM artist_selection WHERE artist_id <> ?', artistId);
      run('INSERT OR IGNORE INTO artist_selection (artist_id) VALUES (?)', artistId);
      return true;
    },
  };
}
