-- B04 M5 专用号（方案 §4 显式分配表：013→M3、014→M4、015→M5，号序＝落地序）。
-- 341—347/362—364/383：成果页「当前批次参与记录」。
-- 参与＝该画师在该批次确实对某来源发起过抓取（engine.executeTask 逐账号执行时登记），
-- 与「新增成果数」是两个事实：新增 0 仍算参与（347），未参与不得入列。
-- 新增数/检查数等统计不落本表（口径唯一权威＝crawl_work 行 + counters.js），本表只存参与身份，
-- 避免同一事实两处表示（最高要求 5）。
-- 唯一写者＝crawl/repository.js（§3.2-1）；跨域只读走查询函数。
CREATE TABLE crawl_participation (
  batch_id TEXT NOT NULL,
  artist_id INTEGER NOT NULL,
  source TEXT NOT NULL,
  first_at INTEGER NOT NULL,
  PRIMARY KEY (batch_id, artist_id, source)
);
CREATE INDEX idx_crawl_participation_batch ON crawl_participation (batch_id);
