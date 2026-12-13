# B03 · seq 25 · 启动扫描阻塞待办复核

基线 2fb3055，Node v24.21.0。仅在临时图库、临时 SQLite 和回环代理复现，未访问生产实例或用户库，未提交。以下是可复现的阻塞机制。四行实机日志无法区分磁盘吞吐、单次 I/O 挂起、图库规模或其他阶段耗时，不能据此认定具体故障文件。

## 红态与定位

基线 wiring/startup-jobs.js:35–39、59–64 等待 library.verifyAtStartup() 完成才调用身份发现。library/routes.js:36–48 串行等待扫描和存在性核查。library/scanner.js:64–87 对每个匹配项逐一等待整图读取、计算内容键、写库，已登记且字节未变的文件也要读写。即使站点可用，一个无关的慢读也能把全部请求挡在扫描之后。已有 EBUSY 重试只能处理已返回错误的读取。

先改 tests/integration/identity/25-real-startup.test.mjs 的 stalled 场景，再改产品。运行 `node --test --test-name-pattern=stalled tests/integration/identity/25-real-startup.test.mjs`。真实 main 子进程在 a0/999999 a0.jpg 读取处等待父进程消息，30 秒观察窗内输出如下。

```
library startup scan started
unrelated original blocked
{"scenario":"stalled","forwarded":0,"works":0,"pending":159}
159 !== 0
tests 1 / pass 0 / fail 1
```

## 修复与边界

[选择] 待办 Y/D 本站样本优先。直接用旧库启动会遗漏新出现的共同归属、已消失的作品或被替换的字节。单纯增加并发仍必须等待最慢的读取。因此先枚举目录、登记新图、同步文件夹和核查在盘状态，再从本轮任务中取出待办样本核实字节。其余已有原图与本站复核并行。全量回链、P 仲裁和改名等待整轮结束，后续手动刷新仍串行排队。

- src/server/library/scanner.js:39–66、92–99 共用 verifyFile，保留根路径、目录、下载竞争及内容版本核对。已拥有且内容未变时省去重复写入。
- src/server/library/routes.js:36–65 从本轮待核集合中取走样本，新增图只复用本轮已完成的内容键。其余文件继续核验并释放任务，末尾再核存在性，覆盖读盘期间的移除。
- src/server/identity/startup-samples.js:6–52 统一按作品去重及取样。前两件同内容时继续核到首件不同内容。样本消失或记录被替换时该来源留待完整核查。
- src/server/wiring/startup-jobs.js:30–55、startup-identity.js 与 identity/startup-discovery.js:326–350 连接两个阶段，共享请求缓存与既有仲裁。日志区分 checking presence、verifying pending samples、remaining originals 与 completed。517 用例同步更新带回调的实际调用断言。
- 仍需等待目录枚举、新文件导入、在盘核查和待办样本读取。若这些步骤本身挂起，或待办仅涉及 P，本次优化不能保证提前确认。待核任务占用随已有文件数增长，未在生产规模测量内存。持续占用、来源限流均不强行确认。

## 绿态

```powershell
node --test --test-name-pattern="^(?!640 homepage)" "tests/integration/identity/*startup*.test.mjs" "tests/integration/identity/25-*.test.mjs" tests/integration/library/scanner.test.js tests/integration/library/presence.test.js tests/integration/library/routes.test.js tests/integration/library/640-startup-library-scan.test.mjs tests/integration/migration/517-offline-startup-presence.test.js tests/unit/b12/832-r18-presence-sample.test.mjs
```

实测 tests 83 / pass 83 / fail 0 / cancelled 0 / skipped 0，退出码 0，55510.9688 ms。以上记录实际命令及汇总，未跑全仓。

| 真实启动场景 | 转发 | 不同作品 | 剩余待办 |
|---|---:|---:|---:|
| normal | 478 | 160 | 0 |
| busy | 481 | 160 | 0 |
| locked | 0 | 0 | 159 |
| limited | 1 | 1 | 159 |
| stalled | 479 | 160 | 0 |

tests/integration/identity/25-real-startup.test.mjs:35–39、89–92、128–157 断言解除阻塞前已复核两件 2sham 作品与其余 158 件，#7 候选 confirmed，Y/37633 自动绑定。解除后扫描完成，替换图的内容键由 A 更新为 B。locked 累计读取四次并明确报错，limited 收到 429 后停止本站请求。

## 五项自核

1. seq 25 有真实进程红绿对照及既有跨源、改名、离线和扫描回归。未修改终局矩阵。
2. 图库管理扫描与存在性，身份域负责样本与仲裁，组合根注入回调。无新增继承或模块级可变状态。单文件最大改动对象 startup-discovery.js 为 17889 B。
3. 同一 verifyFile、同一取样规则、同一仲裁入口。无额外确认通路。
4. 回调由启动编排消费，完整阶段等待扫描结果，不把历史候选直接当作已确认事实。
5. 取样条件集中在 startup-samples.js。调度变化不改版本归属或账号确认规则。

体积机检采用项目提交钩子扩展名。无扩展名过滤时另有既有 PNG 101 件、JSON 2 件超过上限，未改动。

```powershell
$big = @(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 })
$big | Group-Object Extension | Select-Object Name,Count
"CODE_COUNT="+@($big | Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }).Count
# .json 2 / .png 101 / CODE_COUNT=0
```
