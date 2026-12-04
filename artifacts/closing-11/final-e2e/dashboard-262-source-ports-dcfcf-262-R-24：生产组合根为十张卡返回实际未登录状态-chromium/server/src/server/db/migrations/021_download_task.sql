-- B06 M1 下载任务表（708—719）：单张/单页为下载单位，任务状态即进度角标事实。
CREATE TABLE download_task (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  work_id INTEGER NOT NULL,
  page_index INTEGER NOT NULL DEFAULT 0,
  url TEXT NOT NULL,
  ext TEXT NOT NULL,
  target_rel_path TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'failed', 'completed', 'aborted')),
  attempts INTEGER NOT NULL DEFAULT 0,
  run_epoch INTEGER NOT NULL,
  file_size INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);

CREATE INDEX download_task_status ON download_task (status, id);
CREATE INDEX download_task_artist ON download_task (artist_id, status);
