-- B06 M1 整改 T2（DL-01）：任务行记录替代候选承诺的同尺寸约束。
-- 完成校验把承诺尺寸与解码后的实得字节对账；不符按取件失败重试，不落成完成条目。
ALTER TABLE download_task ADD COLUMN expected_width INTEGER;
ALTER TABLE download_task ADD COLUMN expected_height INTEGER;
