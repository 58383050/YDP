-- B06 M1 整改 P（二审全量 r9 §5）：无内容键原图缺跨层版本归属。
-- 任务行与本地文件行记录 work_version.id；完成跳过、队列去重与读面选档共用同一版本事实。
ALTER TABLE download_task ADD COLUMN version_id INTEGER;
ALTER TABLE local_file ADD COLUMN version_id INTEGER;
