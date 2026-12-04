-- B05 M5 DPY 域表（方案 §3 状态持有者登记表）。唯一写者＝dpy/repository.js。
-- DPY 历史标记点＝画师＋平台唯一边界（GM-013/040/045/046/092/121/122/123/184/185）。
-- 计算批次＝提交即落决定（decision_seq 用户决定先后，重试继承源决定）；仲裁唯一＝arbitrate。

CREATE TABLE dpy_marker (
  artist_id INTEGER NOT NULL,
  platform TEXT NOT NULL,
  boundary_work_id INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (artist_id, platform)
);

CREATE TABLE dpy_computation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  decision_seq INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'partial', 'failed')),
  created_at INTEGER NOT NULL
);

CREATE TABLE dpy_target (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  computation_id INTEGER NOT NULL REFERENCES dpy_computation(id),
  artist_id INTEGER NOT NULL,
  platform TEXT NOT NULL,
  anchor_work_id INTEGER,
  anchor_posted_at INTEGER,
  boundary_work_id INTEGER,
  status TEXT NOT NULL DEFAULT 'running'
    CHECK (status IN ('running', 'completed', 'partial', 'failed', 'superseded')),
  decision_seq INTEGER NOT NULL
);
CREATE INDEX idx_dpy_target_computation ON dpy_target (computation_id);

CREATE TABLE dpy_account_result (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  computation_id INTEGER NOT NULL REFERENCES dpy_computation(id),
  artist_id INTEGER NOT NULL,
  platform TEXT NOT NULL,
  account_uid TEXT NOT NULL,
  ok INTEGER NOT NULL,
  reason TEXT,
  UNIQUE (computation_id, artist_id, platform, account_uid)
);
