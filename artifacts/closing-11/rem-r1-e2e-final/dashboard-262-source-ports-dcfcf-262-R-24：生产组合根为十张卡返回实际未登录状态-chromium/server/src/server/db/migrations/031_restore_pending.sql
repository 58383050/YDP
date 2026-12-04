-- B06 M4（seq 798—803）：待确认图片持久表与补回批次成员表。唯一写者＝restore/pending.js。
-- restore_pending 登记原始请求（work_id/page_key/tier/angle）与临时字节文件名；
-- restore_batch_member 持久记录同批全部已受理成员（含新建、复用在办任务含跨作品 task_id、与来源等待），重启与重叠批次均以此为唯一权威。
CREATE TABLE restore_pending (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER,
  artist_id INTEGER NOT NULL,
  work_id INTEGER NOT NULL,
  page_key TEXT NOT NULL DEFAULT '',
  tier INTEGER,
  angle INTEGER NOT NULL DEFAULT 0,
  version_id INTEGER,
  target_rel_path TEXT NOT NULL,
  temp_path TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'discarded', 'retried')),
  resolved_at INTEGER
);
CREATE INDEX restore_pending_status ON restore_pending (status, id);

CREATE TABLE restore_batch_member (
  batch_id TEXT NOT NULL,
  work_id INTEGER NOT NULL,
  page_key TEXT NOT NULL DEFAULT '',
  task_id INTEGER,
  PRIMARY KEY (batch_id, work_id, page_key)
);
CREATE INDEX restore_batch_member_card ON restore_batch_member (work_id, page_key);
CREATE INDEX restore_batch_member_task ON restore_batch_member (task_id);
