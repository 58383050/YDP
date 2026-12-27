# R7 接线契约

- lib.rs 加 `pub mod review;`，main.rs 分支 `"review" => r275_lab::review::command(&args[1..])?,`。进程内复用 `r275_lab::review::run(&writer, &args) -> Result<serde_json::Value>`，args 不含 review。只在工作线程调用，串行刷新；阻塞网络用独立工作线程。CLI 每次新进程就是新通知会话。
- `feed [可见卡片key ...]` → {cards:[{key,code,zone,title,count,items,unread,resolved}],unread,similarity}。zone 为 important / normal，按数组顺序在同一滚动层显示。只传视口内标题 key。similarity 为 empty / red / green。`clear <key|all>` 只清已解决。
- `pending` → {items:[{id,kind,subjectKey,evidence,note}]}。`decide <id> <confirm|reject|defer> [JSON]`，来源冲突直接确认，作品归属需 {"mainArtistId":1}，特殊类型以服务端准入为准。`binding <候选id> <confirm|reject>`、`archive <账号id> <confirm|reject>` 独立处理。`reminders <artistId>`、`snooze <artistId> <Y|P|D>`。仅用户主动点击时执行 `diagnostics`。
- `folder [路径|-]` 读取/设置/恢复默认。显式 `scan <目录>`，`batches` → {items:[{id,root,count}]}。`batch <id>`、scan、advance 返回 {id,root,items,groups}，items 含 id/path/status/evidence/originalUrl/artistId/artistName/reason，groups 按已核实身份聚合，其他逐图展示。图片预览读取 path。仅隔离协议 `advance <id> local:<端口> [代表数，默认1]`，禁止自动外发。`artist <batchId> <imageId>` 单人定位或转交身份核实。`resolve <batchId> <imageId>` 人工结束未决项。`close <id>` 清除已核实结果，未决保留。
