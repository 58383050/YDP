-- B12 M2（seq 907）：显式人工重下意图随等待行持久化，避免重启后退回普通 local_complete。
ALTER TABLE download_deferred ADD COLUMN force INTEGER NOT NULL DEFAULT 0 CHECK (force IN (0, 1));
