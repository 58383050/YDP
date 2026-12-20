// 014 ui_pref 唯一读写器（方案 §3.2-1「表只有一个写者」；组合根注入）。
// 只承载 UI 偏好（282 分栏比例）；页码不落此表（SUP-09/10：重启回第 1 页）。
// 不做键白名单——键合法性是接口边界的判定，归 task-routes.js，不在存储层重复表示。
export function createUiPrefs(db) {
  return {
    get(key) {
      const row = db.prepare('SELECT value FROM ui_pref WHERE key = ?').get(key);
      return row ? row.value : null;
    },
    set(key, value) {
      db.prepare(
        'INSERT INTO ui_pref (key, value) VALUES (?, ?) '
        + 'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      ).run(key, value);
      return value;
    },
    delete(key) {
      db.prepare('DELETE FROM ui_pref WHERE key = ?').run(key);
    },
  };
}
