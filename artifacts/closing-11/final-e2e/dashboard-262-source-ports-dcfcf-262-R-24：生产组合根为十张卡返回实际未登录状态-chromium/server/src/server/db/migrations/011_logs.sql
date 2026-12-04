-- B04 日志域 M2 表（方案 §4/§8.7）。唯一写者＝logs/journal.js（§3.2-1）；跨域只读走
-- logs/query.js 查询函数。列＝§8.7 五列（ts／category／level／message／detail_json），
-- 不预置没有 seq 支撑的列。category 枚举＝§8.7（crawl/task/port/platform/ui）；
-- level 无 seq 枚举约束，自由文本。detail_json 已脱敏（826：写入前经 journal 唯一脱敏器）。
-- 630 完成落日志、827 查询、828 导出、1104 前端异常持久化同表同源（单一存储，§8.7）。

CREATE TABLE log_entry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('crawl', 'task', 'port', 'platform', 'ui')),
  level TEXT NOT NULL,
  message TEXT NOT NULL,
  detail_json TEXT
);
CREATE INDEX idx_log_entry_ts ON log_entry (ts);
