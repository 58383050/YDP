# R5 公开目录抓取与调度分项

2026-12-26，基线 7446f6f。定向测试 9/9 通过。R5 部分实现，未验收、未发布。对应 B04 的 seq 131–133、215、239、248、341–347、504、617、621、624–634、946 等部分行为。未逐项审结 1,189 条义务。

## 接线与复测

库入口为 `pub mod crawl;`，CLI 分支调用 `r275_lab::crawl::command(&args[1..])?`。已看到主控接线。命令同步拥有一个 Tokio runtime 和一份 Writer 独占租约，不能在 GUI 线程、嵌套 runtime 或已有同库 Writer 时运行。

- `crawl run 批次 local:临时端口 请求预算 账号ID...` 使用 127.0.0.1 合成 HTTP 站。当前目录须有独立 065 sample.db，account.id 关联活跃账号和 artist_fetch_scope。空种子需先准备合成账号。禁止使用生产目录。
- `crawl rescan 批次 public:代理端口 请求预算 账号ID 账号ID@代理端口...` 为显式匿名 HTTPS 出网格式。run 和 rescan 均支持两种路由。按站点固定域名，仅允许明确启用且无 gallery 账号的 site_port。Y 8377、D 7907、P 7911–7918。未读取凭据，禁环境代理、重定向、隐式重试。未对实站发送请求。
- 重复同批命令续领，账号集合、归属、站点、出口须匹配。预算按 HTTP 次数，冷却或退避中的任务保留给下次调用。命令成功仅代表本次派发正常结束，业务状态看 JSON 的 tasks[].status、last、requests、round。
- `crawl monitor 批次` 只读，无探活。`crawl timeline JSON数组` 离线回放，每项含 site、port、at（毫秒），可选 image，完成事件用 result 和 after（Retry-After 字符串）。

定向使用 D:/tmp/r275-native/astra-r35-1226/crawl 下独占 target、tmp、最小 CLI、实际 storage 源码、065 迁移和合成临时库。执行 `cargo test --offline --manifest-path D:/tmp/r275-native/astra-r35-1226/crawl/native/Cargo.toml --test crawl`，最后一轮 9 passed，0 failed，5.84 s，日志在该隔离目录 tests.log。主包复测用独立构建目录执行 `cargo test --offline --manifest-path native/Cargo.toml --test crawl`。L0、native-l0 及全包构建由主控统一执行，L1 暂停。

## 实测覆盖

- Y /post.json、D /posts.json 分页，P profile/all 后 profile/illusts 每批至多 48 个 PID，检查作品及用户归属。S、G、R34 仅实测目录路由和空页。测试服务检查无 Cookie 和 Authorization。
- 按选中优先和同档顺序派发，分站异步执行。请求起点计时，18 站间隔回放，P 图片与 Ajax 分时钟，R34 跨口共享。B 站按当前 request-interval.js 的 3000 ms 执行，与 docs/site-rate-limits.md 的 1500 ms 有分歧，待统一。502、连续两次传输故障、直连例外及 429 日期、秒数、长冷却保护有覆盖。
- 真实 Writer 将每页 work、work_source、work_meta、crawl_work、参与记录、任务事件和游标同事务提交。新作仅 candidate，已有来源记 checked，抓取结束停在 settling。测试覆盖请求预算切断后新进程续抓、重复已完成批次、429 跨进程恢复、403 重试起点间隔、坏页无部分入库、绑定变更、未管理画师、禁用来源及非法出口。

## 剩余与风险

- 尚无 12 个一手站执行器、实站匿名可达性证据、登录态抓取、图片下载或全站详情和标签协议。无跨源合并、正式名称或标签重排、发布结算，也不改变 first_full_done。增量记录 scope，实际仍扫描目录。未加载 Python。
- 同批按账号合并，尚缺跨批次按画师合并的 rescan_queue、自动补扫、后台常驻续跑、完整 S04、端口探活与出口世代切换、同账号跨口冷却。重查账号和任务快照可拒绝绑定变化，不能检测同端口背后的 IP 轮换。未实测强杀窗口或满载前台延迟。420 秒限制新派发，已发请求按自身期限收尾。
- CLI 的 Writer 回执同步等待，尚未接入桌面共享调度。监控记录客户端调用时间，非抓包时间。当前选择优先限于本批待派目录，未覆盖 GUI 的 P0–P3 全链路。
