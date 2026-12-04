-- B04 M2 结算与轮次统计增量（seq 259/207/244/249；方案 §4/§8.4/§9 M2 行）。
-- 独立编号迁移：不回改已应用的 010_crawl.sql（不用后置迁移修缮基线；010 停留在 M1
-- 已入库版本：五表、crawl_work 无 settlement 列、无 crawl_round_stat）。
-- 列只由本批 seq 推出（§4：不预置没有 seq 支撑的列）。

-- seq 259 结算状态机（§8.4；唯一写者＝crawl/repository.js，唯一结算位＝rounds.closeIfIdle
-- 经 settlement.settleRound）：pending_settle＝可恢复期暂不结算（不入本轮汇总 210/259-1）；
-- settled＝可信终止后按实际已收录页结算；reopen 无 M2 写者（后续补抓翻转随 engine 生产
-- 接线落地，见 m2-report §5 欠账登记）。
ALTER TABLE crawl_work ADD COLUMN settlement TEXT NOT NULL DEFAULT 'pending_settle'
  CHECK (settlement IN ('pending_settle', 'settled', 'reopen'));

-- 207/244/249 轮次历史快照（§4：id；idx(round_id,taken_at)）。只追加、不改写——不将后续
-- 补齐追溯改写为前轮当时状态（207）。snapshot_json＝counters.roundSnapshot 的唯一持久化
-- 表示（207：每轮实际新增 PID 类别、实际新增收录图片页数、当轮未完成核查或收录项）。
CREATE TABLE crawl_round_stat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id INTEGER NOT NULL REFERENCES crawl_round(id),
  taken_at INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL
);
CREATE INDEX idx_crawl_round_stat_round_taken ON crawl_round_stat (round_id, taken_at);
