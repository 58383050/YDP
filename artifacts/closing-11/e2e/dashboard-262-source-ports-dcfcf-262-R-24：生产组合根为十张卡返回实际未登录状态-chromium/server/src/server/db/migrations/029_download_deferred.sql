-- B06 M2（seq 71/708）：来源暂时不可达（临时限流/登录态/空响应）时，保留用户的显式点击，
-- 恢复后自动重试成正式任务；成功建任务或来源确认失效即删行。page_key 空串＝单页卡。
CREATE TABLE download_deferred (
  work_id INTEGER NOT NULL,
  page_key TEXT NOT NULL DEFAULT '',
  tier INTEGER,
  angle INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (work_id, page_key)
);
