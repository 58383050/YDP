-- B04 M3 端口观测表（seq 215—247、239；方案 §4/§8.6/§9 M3 行）。
-- 预留号 013 的独立迁移（§4 迁移号显式分配表：013＝M3 唯一新迁移号，不追加进 010，
-- 不新建 014/015——014 归 M4、015 归 M5）；不改 001—012 一个字节。
-- 列只由 215—247 与 seq 239 推出（§4：不预置没有 seq 支撑的列）：
--   port/ts/kind/outcome/status —— 215 首层信息（端口标识、请求类型、HTTP 状态类别 2xx/404/429）
--     与 220 时间窗统计、221 事件列表的观测事实载体；
--   node_ref —— 235—237 节点身份（去敏别名；本批无映射事实源，常态 NULL）；
--   exit_ip/verified —— 239 出口观测（真实出口公网 IP 与可验证标记；冲突证据行 verified=0）；
--   detail_json —— 222 Retry-After（冷却窗推据）、221/233 事件明细、246 脱敏错误摘要、
--     请求链路标识（chain_id，切换前后请求关联证据）。
-- 唯一写者＝crawl/repository.js（§3.2-1）；跨域只读走查询函数。

CREATE TABLE port_observation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  port INTEGER NOT NULL,
  ts INTEGER NOT NULL,
  kind TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('pending', 'ok', '4xx', '5xx', '429', 'network_error')),
  status INTEGER,
  node_ref TEXT,
  exit_ip TEXT,
  verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)),
  detail_json TEXT
);
CREATE INDEX idx_port_observation_port_ts ON port_observation (port, ts);
