-- B06 M4（seq 797—803）：任务行带上原始请求的页键与档位（待确认登记与单图重试直接取自任务行），
-- 并持久化普通执行失败的最近一次失败原因（797）。
ALTER TABLE download_task ADD COLUMN page_key TEXT;
ALTER TABLE download_task ADD COLUMN tier INTEGER;
ALTER TABLE download_task ADD COLUMN last_error TEXT;
