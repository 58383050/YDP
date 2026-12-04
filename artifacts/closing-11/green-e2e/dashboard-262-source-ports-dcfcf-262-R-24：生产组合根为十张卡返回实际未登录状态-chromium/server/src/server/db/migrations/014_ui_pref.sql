-- B04 M4 专用号（方案 §4 显式分配表：013→M3、014→M4、015→M5，号序＝落地序）。
-- 282：用户手动拖动后的抓取任务页左右分栏比例，跨刷新/程序重启保留，直到再次手动调整。
-- 唯一写者＝组合根注入的 prefs 读写器（src/server/crawl/ui-prefs.js）；表只存已登记的 UI 偏好键。
-- 页码不落本表（SUP-09/10：重启回第 1 页）；B05 明暗主题届时加自身 key 行。
CREATE TABLE ui_pref (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
