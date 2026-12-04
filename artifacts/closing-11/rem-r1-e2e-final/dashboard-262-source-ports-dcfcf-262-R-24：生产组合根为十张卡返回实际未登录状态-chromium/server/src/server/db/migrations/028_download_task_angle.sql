-- B06 M2（REQ-D019-4）：下载任务携带请求时的实时旋转角度（0|90|180|270），落盘时写入 .rot 边车。
ALTER TABLE download_task ADD COLUMN angle INTEGER NOT NULL DEFAULT 0;
