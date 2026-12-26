# R4 原生登录与授权

2026-12-26，基线 7446f6f，关联 seq 52、78、109、839、1098–1099、1105–1106 及 [隔离授权要求](../../../docs/isolated-oauth-account-login-requirement-20261225.md)。本轮只处理登录分工。**已实现 B 站扫码候选路径，实站验收 0/18。** 未使用账号、真实凭据、浏览器资料或生产服务。未向站点申请二维码。站点能力仍按原离线契约标为 blocked。

## 接线与范围

库导出 `pub mod login;`，CLI 分支 `"login" => r275_lab::login::command(&args[1..])?,`。已看到主控接线。函数签名为 `pub fn command(args: &[String]) -> crate::Result<()>`，同步调用，独占本线程的 Tokio 运行时与 Win32 消息泵。未修改组合根、Cargo、台账或其他模块。

- `login info SITE` 只输出 [sites.tsv](../../../native/sites.tsv) 的对应行。未实现的 17 站直接拒绝启动登录，给出入口候选与限制。
- `login BILIBILI` 由站点返回的已登录 UID 确定绑定。`login BILIBILI UID` 指定重授权目标，错号即拒绝。仅直连，拒绝额外出口、回调、凭据参数。仅在授权时初始化网络和窗口。
- `login check BILIBILI UID` 只读解密后重新在线核验身份和动态读取。仅授权测试账号可做实站复测。`login forget BILIBILI UID` 仅移除对应本地绑定，不撤销平台端会话。
- 同步文件为 `native/src/login.rs`、`native/src/login/bilibili.rs`、`native/src/login/window.rs`、`native/src/vault.rs`、`native/sites.tsv`、`native/tests/login.rs` 和本报告。

## 授权边界

本进程 Win32 专用窗禁用系统捕获，使用 qrcode 绘制内存位图。每次新建 HTTPS 客户端，不使用浏览器、隐式代理、自动重定向或自动重试。只展示 Passport 指定扫码路径且本次标识匹配的 URL。本人手机扫码确认，3 秒轮询，单请求 10 秒，整次 120 秒。已扫码清图。关闭或 Esc 丢弃待办，失败时原窗允许重试。参考[公开扫码协议说明](https://deepwiki.com/bilibili-plugins/bilibili-api-collect/2.4-login-and-session-management)，该资料不证明平台允许第三方客户端使用或当前接口可用。

仅接受本次确认响应中域和路径覆盖 API 的单一 SESSDATA。忽略响应内跨域 URL 和续期材料。以 nav 的 isLogin 和正数 mid、指定 UID 匹配、动态 feed/all 返回合法 items 数组作为提交条件。只执行读取，未证明该平台会话本身只有读取权限。通过原 Sessions 和用户级 DPAPI 绑定站点、UID、直连出口，单条 SQLite UPSERT 写入隔离工作目录的 `r275-authorization.sqlite3`，沿用旧表结构。模拟流程仍用 `simulation.db`。提交后只销毁本窗，关闭失败单独报错。日志不输出授权 URL、授权结果、账号或响应正文。

## 逐站入口和限制

完整候选 URL 以 sites.tsv 为准。未重新向站点发请求，历史匿名状态仅见 [R0–R2 记录](../pure-rust-r0-r2/login.md)。

| 站点 | 最短候选与剩余限制 |
|---|---|
| Y | 用户登录页，须指定出口并在同口交付、验证会话 |
| P | Accounts 登录页，缺受控辅助、稳定 UID 和复用链，保留旧入口 |
| D | 登录页，缺本次会话交付与业务核验 |
| S | 用户登录页，缺账号适配器 |
| G | 账号登录页，缺 API key 与 user ID 自动交付 |
| R34 | 账号登录页，历史拒绝访问，缺 API key 与 user ID |
| Twitter / X | 登录流程页，缺独立会话回传 |
| ArtStation | 登录页，历史拒绝访问，缺会话交付 |
| DeviantArt | 登录页，未证明委托授权与抓取 Cookie 等价 |
| Newgrounds | Passport 页，历史拒绝访问，缺会话回传 |
| Bilibili | 原生扫码窗，平台使用许可、协议可用性、实站身份、动态读取、关窗与复用待验 |
| Weibo | SSO 登录页，缺跨域授权交付 |
| Lofter | 登录页有历史跳转，最终可操作页和会话交付待验 |
| Tumblr | OAuth 1 授权端点，缺注册回调、已签名请求令牌和令牌对交换 |
| Misskey | MiAuth 路由前缀，缺实例会话、同意与令牌核验 |
| Pawoo | OAuth 授权端点，历史 TLS 失败，缺已注册客户端与回调 |
| Skeb | 登录页，历史限流，缺 Bearer 交付 |
| Bluesky | 将历史 404 的登录候选改为应用密码设置候选，仍缺免手工交付和抓取等价性证明 |

## 复测与缺口

在 `D:/tmp/r275-native/astra-r35-1226/login` 复制必要源码，使用独立 target、TMP、TEMP 和极简 CLI，rusqlite 0.44 bundled + backup、reqwest 0.12 native-tls、Tokio 1、qrcode 0.14.1。未重编 eframe。执行 `cargo test --offline --manifest-path <隔离目录>/Cargo.toml --test login --test authorization`。调试构建，原有 3/3、新增 3/3，零跳过。rustfmt 检查通过。新增公开 CLI 测试覆盖 18 站说明、17 站阻断、未知站与非法输入、拒绝回显、缺库不建库、模拟与正式文件隔离、跨 UID、无效合成会话、指定绑定移除与重启检查。原有契约覆盖交叉回调、重放、取消、过期、权限、提交失败和 DPAPI。整包构建、L0 和 native-l0 由主控统一执行。

未做实窗、扫码网络正链或真实账号测试，未测提交至销毁 P95。待确认平台许可和测试账号后验证首次、续授、A/B、拒绝、过期、断网、提前关窗、旧绑定保留、重启复用、限流与残窗。尚无主账号行刷新、重复聚焦、跨进程互斥、多出口、持久健康状态、自动续期、远端撤销或与抓取派发的联动。未验收、未发布。
