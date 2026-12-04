-- B06 M1（726/GM-207）：本地文件实际字节摘要，用于跨平台内容完全一致时共享下载状态。
ALTER TABLE local_file ADD COLUMN content_key TEXT;
