# R6 下载对接

```rust
let service = r275_lab::download::Service::start(runtime.writer.clone(), runtime.busy.subscribe())?;
let receipt = service.submit(vec!["panel".to_string()])?;
// 在 update 中用 receipt.try_recv() 取 r275_lab::Result<serde_json::Value>
// Runtime::finish 前
service.shutdown()?;
```

- 后台命令 `add WORK [URL] [page=N] [angle=90] [tier=2]`。WORK 是 work_id，URL 限隔离 127.0.0.1 HTTP 合成原图。省略时读 work_source.origin_url，seed 默认无原图地址，请提供合成 URL 或写入样本。返回 id、status、fileRelPath。
- `panel` 返回 running / history / badge。行含 id、workId、pageIndex、status、receivedBytes、totalBytes、attempts、error、fileRelPath。badge 含 running、failed、completed。本次完成进入 history。跨次管理记录用 `history`，刷新缺失及命名用 `sync`。
- `cancel ID` 只停单项。普通失败自动重试。`retry ID` 供明确重下已完成文件。CLI `download serve` 每行一个 JSON 字符串数组，EOF 收口。
- 无新增依赖。共享 image 目前只有 jpeg/png/webp。AVIF、JXL 如有共用解码入口请同步。

## 联调细节

- 单页没有地址或来源暂时不可用时，省略 URL 的请求写入 download_deferred，返回 pending、waiting_for_source 和负 work_id。停止时原样传十进制 ID，正式任务 ID 为正。等待表不存 URL。补入可用回环 origin_url 后自动准入，若显式给的 URL 与来源状态冲突则拒绝。
- 原图相对路径以隔离实例的 originals/ 为根。packages/ 下镜像相对路径存放 .mpkg 和 .bin。旋转为原扩展名后追加 .rot。面板不暴露 URL。history 返回同结构，history 数组另带 present。仅在 completed 且 present 为 false 时提供补回入口。正式失败依次自动退避，遵守 429 的 Retry-After 秒数。
- 图片版本选项是 add 的单个字符串参数，例如 `versions={"size":33554433,"width":6,"height":3,"alternatives":[{"type":"static","width":6,"height":3,"size":800,"url":"http://127.0.0.1:50000/small.jpg"}]}`。候选由调用端提供同作品同来源证据。超过 32 MiB 才选同尺寸且更小的静态候选，实测不符会重排原件。
- 生命周期由 GUI 持有。服务创建后恢复未完成项。busy 为 true 时不启动新下载，在途传输逐块让行。先 shutdown 再释放共享 Writer。