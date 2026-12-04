-- B05 M1（方案 §4）：原来源平台「实际上传日期」，新事实，不是 created_at（记录创建/入库时间）。
-- 服务对象 seq 642/643/666/667/659/674（排序键）：WF/SK:postedAtOf 读本列，经展示来源
-- P>Y>D 取优先选中来源的时间信息；缺失按 GM-020 既有异常机制处理，不用 created_at 替代（GM-018）。
-- 单位为毫秒 epoch（与 work.created_at 同单位、但两者是不同事实，不互相冒充）。由 B02 适配器
-- 输出侧唯一权威 platform/adapters/posted-at.js 归一化后，经 recordFetcher → backfill →
-- admission.js 唯一写库点 INSERT 写入；视图冻结/位置锚点等不落表（§4「不为不存在的东西建表」）。
ALTER TABLE work_source ADD COLUMN posted_at INTEGER;
CREATE INDEX idx_work_source_posted_at ON work_source (posted_at);
