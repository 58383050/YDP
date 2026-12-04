-- B06 M1 整改 T4（1066 / DL-01）：任务行记录替代版的「原件回落」来源与路径事实。
-- 替代版被验图证伪后重新排队，按这些事实转走原件流式取件；原件体积约束用于实得字节对账。
ALTER TABLE download_task ADD COLUMN original_url TEXT;
ALTER TABLE download_task ADD COLUMN original_ext TEXT;
ALTER TABLE download_task ADD COLUMN original_rel_path TEXT;
ALTER TABLE download_task ADD COLUMN original_size INTEGER;
