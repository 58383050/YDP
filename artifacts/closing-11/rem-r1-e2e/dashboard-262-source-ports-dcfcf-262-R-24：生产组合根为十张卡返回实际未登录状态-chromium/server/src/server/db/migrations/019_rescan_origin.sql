-- B05 M5 重扫范围关联（方案 §3 状态持有者登记表 019 行）。
-- 提交轮＝该重扫提交时该画师的登记活动轮（NULL＝无登记活动）；执行轮＝该队列项每次实际执行
-- 任务所属轮（复用既有轮时仍是该轮；同项可多轮，全部保留）。两事实均为重扫范围判定的唯一权威。
ALTER TABLE rescan_queue ADD COLUMN origin_round_id INTEGER;

CREATE TABLE rescan_execution_round (
  rescan_id INTEGER NOT NULL REFERENCES rescan_queue(id),
  round_id INTEGER NOT NULL REFERENCES crawl_round(id),
  PRIMARY KEY (rescan_id, round_id)
);
