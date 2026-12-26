# B03 · seq 25 · 桌面启动复核

基线 90c1f5e。正常装配会复核已有待办。临时库复现了两个能让 159 人保持原状的条件，分别是启动扫描遇到共享冲突和 Y 首次请求受限。已修复短暂占用导致整轮取消的问题。没有用户本次启动的扫描或网络日志，不能断定实机触发哪一项。未接触生产实例、数据库或账号，未提交。

## 实际调用与退出点

- 启动R275.bat:40 用当前 Node 启动 src/server/main.js。main.js:57–75 在恢复模式走恢复服务，正常模式通过 JXL 准入后监听。main.js:424–448 在监听回调启动后台任务。显示访问地址时图库可能仍在读盘。
- src/server/wiring/migration-domain.js:33–34 仅 idle/done 就绪。wiring/startup-jobs.js:29–41、59–64 调用 library.verifyAtStartup，扫描成功且未冻结才发现。library/routes.js:35–48 先全库扫描再核存在性，异常记录 library startup scan failed 后返回 undefined。因此旧版即使只有一张图临时读不了，也没有一次身份请求。没有按新增数、已有候选或已建库跳过的分支。
- identity/startup-discovery.js:355–385 对已有 Y/D 待办先取在盘本站样本。95–133 保留同账号一致性、作品归属、已占用、解绑和否认约束。历史 URL 不能直接确认。wiring/startup-identity.js:38–51、71–107 仅 P 等待账号和端口池，Y/D 按 platform/egress-ports.js:3–10 走 8377/7907。Y 首次 429 会暂停本站并按原策略退避，不能跳过核验。

## 实验与修复

tests/integration/identity/25-real-startup.test.mjs:45 起，fork 真实 main.js，使用专用临时目录、SQLite、真实文件和回环 HTTP 站点。子进程仅把 8377 的套接字转至临时代理，拒绝其他目的口。复用平台代理夹具，不替换扫描、启动任务、适配器或仲裁。测试没有覆盖外部 HTTPS、真实代理可用性或用户图库。最初自建 CONNECT 夹具不处理 HTTP 正向转发，已换成仓内 fakeProxyLine 并在改产品前重跑对照。

| 场景 | 改前 | 改后 |
|---|---|---|
| 无新增、来源正常 | 160 件作品，余 0 | 160 件作品，余 0 |
| 1136180 首读 EBUSY | sharing violation，0 请求，余 159，断言失败 | 160 件作品，余 0 |
| 持续 EBUSY | 未单测 | 总计读 4 次，显式报错，0 请求，余 159 |
| Y 首次 429 | 1 请求，余 159，缺启动诊断断言失败 | 1 请求，余 159，记录 http_429 |

正常及短暂占用两组均断言 #7 2sham 的 1136180、1073414 进入复核，候选 confirmed，Y/37633 的 binding_origin 为 auto。限流组观测到拒绝即结束，未等待真实站点恢复。

[选择] src/server/library/scanner.js:26–38、66 对 EBUSY 在 100、200、400 ms 后重读同一文件，每次核对根目录。相比重扫整库只重做受影响的 I/O。手动扫描共用这一行为。持续失败仍上报，避免拿旧内容确认。未改其他错误和移除规则。

[选择] 保留现有控制台日志通道，不另建持久化日志。看见 library startup scan started 后若只有扫描日志，说明尚未进入发现。startup identity discovery skipped 给出迁移、冻结或扫描失败原因。identity/startup-discovery.js:357 记录进入发现时的待办画师数。wiring/startup-identity.js:35–43、182 按轮次、来源和错误去重，例如 source=Y outcome=connection 或 http_429。日志不含请求凭据。

## 运行证据

~~~powershell
node --test --test-reporter=spec tests/integration/identity/25-real-startup.test.mjs
node --test --test-concurrency=2 --test-reporter=spec "tests/integration/identity/*.test.*" "tests/integration/notifications/*.test.*" "tests/integration/library/640*.mjs" "tests/integration/migration/517*.js" "tests/unit/platform/m7-negatives.test.js" "tests/unit/dpy/758-resume-arbitration.test.js" "tests/integration/crawl/1098*.mjs" --test-name-pattern="^(?!640 homepage)"
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' } | Measure-Object
~~~

改前双组 1 pass / 1 fail。扩大回归含最终四组，261 tests / 261 pass / 0 fail / 0 skipped。CODE_COUNT=0，改动代码最大 19370 B。全类型超限为 101 PNG、2 JSON。scanner.js 既有 CRLF，默认 git diff --check 将 CR 报为尾空白，git -c core.whitespace=cr-at-eol diff --check -- src tests 无输出。

前后需求包 PASS_PACKAGE_CHECKS_ONLY，四校验器 PASS V1–V7、PASS SCHEDULE、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2153。export-contract.mjs --seqs 25 临时快照 modules=523 seq=375/1 missing=0 state=33。未跑全仓或独立审核。

## 第 2–5 项自核

2. 读盘恢复限于 scanner，启动门和网络诊断各在现有职责内。无新跨域依赖、继承或模块级状态，reported 仅为本次发现局部集合。
3. 扫描只有一条读取路径，未新增确认入口或网络旁路。
4. 临时和持续占用、限流均由真实入口触发，未增加公开 API。
5. 重试间隔只在读取处定义，待办计数复用已有集合，错误类型复用现有请求结果。
