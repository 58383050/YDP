-- B04 抓取轮次域 M1 表（方案 §4/§9 M1 行）。只建本 M 需要的 5 表：
-- crawl_round_stat 属 M2、port_observation 属 M3、crawl_participation 属 M5，随其里程碑追加；
-- 列只由本 M 的 seq 推出（§4：不预置没有 seq 支撑的列），settlement 状态机（seq 259）随 M2。
-- 外键目标全在本批表内（沿 009 先例不跨批引用：crawl_work.work_id 存 admission 返回的
-- work.id（009），只存整数值、不建跨批外键约束）。

-- 207/248/614/638/639：轮次与批次身份。batch_id 跨重启延续（248）；kind/status 枚举＝§8.1。
CREATE TABLE crawl_round (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('incremental', 'full-rescan', 'mixed')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'running', 'settling', 'closed')),
  started_at INTEGER NOT NULL,
  ended_at INTEGER
);

-- 131/132 任务行。tier 三档（SUP-05 D019-1，唯一实现在 crawl/scheduler.js，本表只持久化档位）；
-- scope 任务范围（617：日常增量 / 首次全量，判定依据账号收录状态）；status 状态机＝§8.2；
-- progress_json 已持久化进度（621/D019-3：异常中断与插队都从该进度续跑，不重抓已完成）；
-- fail_count 失败次数（615/632 独立自动重试）。
CREATE TABLE crawl_task (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id INTEGER NOT NULL REFERENCES crawl_round(id),
  artist_id INTEGER NOT NULL,
  tier INTEGER NOT NULL DEFAULT 1 CHECK (tier IN (1, 2, 3)),
  scope TEXT NOT NULL DEFAULT 'incremental' CHECK (scope IN ('incremental', 'full_history')),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'yielding', 'failed_retryable', 'done', 'failed_terminal')),
  progress_json TEXT,
  fail_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_crawl_task_artist_round ON crawl_task (artist_id, round_id);
CREATE INDEX idx_crawl_task_status ON crawl_task (status);

-- 133/299—312 失败与恢复事件；1033 的逐对回执落账（kind='pair'，§10.4「编排与回执落账」）。
CREATE TABLE crawl_task_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES crawl_task(id),
  ts INTEGER NOT NULL,
  kind TEXT NOT NULL,
  detail_json TEXT
);
CREATE INDEX idx_crawl_task_event_task_ts ON crawl_task_event (task_id, ts);

-- 136—142/636—639 候选与发布集合。release_state 状态机＝§8.4（扫描期只存候选 636(2)；
-- 扫描完毕统一 gate_pending；released／partial_released＝637 部分发布的两种已入流终态）。
CREATE TABLE crawl_work (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id INTEGER NOT NULL REFERENCES crawl_round(id),
  source TEXT NOT NULL,
  work_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  release_state TEXT NOT NULL DEFAULT 'candidate'
    CHECK (release_state IN ('candidate', 'gate_pending', 'released', 'partial_released')),
  created_at INTEGER NOT NULL,
  UNIQUE (round_id, source, work_id)
);

-- 624—634 重扫/补扫队列。id 序＝确认提交先后（631 FIFO）；同画师自动补扫与人工重扫共用
-- 同一队列（633）、同画师重复提交合并保留最早位（626/634）；无取消入口（627，本表无取消态）。
CREATE TABLE rescan_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artist_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'done', 'failed_retryable')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_rescan_queue_artist_status ON rescan_queue (artist_id, status);
