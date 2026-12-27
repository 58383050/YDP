# storage::command(&[String])，传 storage 之后的参数
- export NEW.sqlite 导出不含凭据的管理包
- preview SOURCE.sqlite 返回单行 JSON，token 为字符串，counts 按表列出 added / merged，skipped.library_config 表示保留本机设置
- import SOURCE.sqlite TOKEN SAFETY.sqlite 校验预览和目标状态后独占导入。安全副本路径必须为空。已有 Writer 时请用 storage::import_package(&writer, source: &Path, token: &str, safety: &Path) -> Result<serde_json::Value>，非 UI 线程同步等待提交。其余 CLI 通过 storage::command 进入
- backup NEW.sqlite / restore SOURCE NEW.sqlite 保留原库，支持显式恢复管理包
- backup-full NEW_DIR / restore-full SOURCE_DIR NEW_DIR，整套隔离目录，含授权库与历史原件，恢复到新目录
- 命令失败返回 Err，禁止在 UI 展示凭据，禁止自动重试旧确认。所有路径相对于当前隔离工作目录，主库为 sample.db。
