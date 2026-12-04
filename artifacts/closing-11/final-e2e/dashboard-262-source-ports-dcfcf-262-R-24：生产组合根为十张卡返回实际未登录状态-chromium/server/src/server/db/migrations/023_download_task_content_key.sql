-- B06 M1（728）：任务行记录请求内容键，队列按同一图片身份去重（726 已定的内容身份，不另立标识）。
ALTER TABLE download_task ADD COLUMN content_key TEXT;
