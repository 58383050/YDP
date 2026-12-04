-- B06 M1（1066）：任务行记录版本选择结果——是否切到同尺寸更小静态版、是否走长时大文件路径。
ALTER TABLE download_task ADD COLUMN lossy INTEGER NOT NULL DEFAULT 0;
ALTER TABLE download_task ADD COLUMN stream INTEGER NOT NULL DEFAULT 0;
