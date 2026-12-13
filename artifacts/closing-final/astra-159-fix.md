# B03 · seq 25 · 启动待办复核

基线 df76971。已复现并修复同站待办被跨站发现阻塞的路径。未接触生产实例或凭据，未提交。实机缺少启动扫描结果、请求结果和处理时序，不能认定该路径是实机唯一原因，也不能据此宣称实机 159 位已经确认。

## 启动路径与红态

src/server/main.js:425–448 在正常监听回调调用 startStartupJobs。src/server/wiring/startup-jobs.js:29–37、55–60 在迁移就绪时调用 verifyAtStartup，成功且 scan.frozen 为假即进入发现，无新增文件也会运行。迁移未就绪、图库不可用或扫描异常会阻止发现。src/server/library/routes.js:35–48 先扫描再核存在性。未绕过这些条件。

原先 pending 只影响画师排序。首位没有 P 绑定时，collectBatches 串行查询该画师全部 Y/D 作品，再查作品回链、画师页和 P 线索，最后才提交本站样本的仲裁结果。后面的待办无法越过首位。读取第 3 件及后续作品期间，即使前两件已经足够，整队也可以一条都没确认。若请求最终正常结束，原版也能清空这组模拟数据。

tests/integration/identity/25-startup-jobs-pending.test.mjs:8–80 经 startStartupJobs 进入真实扫描、发现、回环 HTTP 适配器、临时 SQLite 和事件发布。先分组建档，保证 #7 是 2sham，再无新增重扫。迁移就绪、后台维护、端口和画师页等由夹具控制。以首位的非样本作品请求到达时为观测点，不依赖预估耗时。未启动实机进程。初版夹具误传字符串作品 ID，已改为协议要求的 JSON 整数，以下红绿均使用整数。

| 运行 | 第 3 件请求到达时 pending | 最终 pending | 发布 | 画师页读取 |
|---|---:|---:|---:|---:|
| 改实现前，断言 159 !== 0 | 159 | 0 | 159 | 159 |
| 改实现后 | 0 | 0 | 159 | 159 |

## 修复与保护

- [选择] src/server/identity/startup-discovery.js:368–429 先对有在盘同站样本的 Y/D 待办进行整队复核，再继续完整发现。比并发全目录查询更少占用请求资源。共用采样、同轮缓存、退避与事务仲裁，测试核对每件作品只请求一次。#7 的 1136180、1073414 得到 Y/37633 的 auto 绑定，候选 confirmed，进入抓取集合。
- 同文件 95–133、287–303 保留人工否认、解绑、归属和 UID 冲突保护。提前阶段只确认，不写新候选。首轮扩大回归 242/243，C28-10 暴露新候选过早写入会遮住旧画师页入口，已改为完整发现读取后再入队。P 仍须统一仲裁。无在盘样本、仅跨站线索、认证受限、限流或证据不足时不能保证确认，历史 URL 不直接授信。
- [选择] src/server/identity/fetch-scope.js:3–32 与 startup-discovery.js:340–348、414–427 立即写入成员资格，延后本轮首次抓取通知，避免重复开任务。初版提前确认时混合来源用例只抓到 Y，漏了 P。现由仓储同时约束启动枚举和新增通知，完整仲裁后释放，异常退出清理，移除取消。测试文件 82 行起覆盖抓取登记早于发现和发生在发现期间，均只建一个任务且抓到 P/610、Y/37633。

## 运行证据

~~~powershell
node --test --test-reporter=spec tests/integration/identity/25-startup-jobs-pending.test.mjs
node --test --test-concurrency=2 --test-reporter=spec "tests/integration/identity/*.test.*" "tests/integration/notifications/*.test.*" "tests/integration/library/640*.mjs" "tests/integration/migration/517*.js" "tests/unit/platform/m7-negatives.test.js" "tests/unit/dpy/758-resume-arbitration.test.js" "tests/integration/crawl/1098*.mjs"
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' } | Measure-Object
~~~

扩大回归 256 tests / 256 pass / 0 fail / 0 skipped。随后补充登记时序分支，定向文件最终 3/3，输出 {"atTail":0,"published":159,"links":159,"pending":0}。两组有重叠。CODE_COUNT=0，改动代码最大 19294 B。全类型超限为 101 PNG、2 JSON。git diff --check -- src tests 无输出。

前后按 AGENTS.md §6 执行需求包校验与四校验器，结果 PASS_PACKAGE_CHECKS_ONLY、PASS V1–V7、PASS SCHEDULE、PASS BATCH-TABLE B03、PASS ZERO-READER（2155 → 2153）。node tools/export-contract.mjs --seqs 25 --out 临时路径得到 modules=523 seq=375/1 missing=0 state=33，已核对新用例和持有者，临时快照已移除。未跑全仓或独立审核。

## 结构自查

2. 发现负责调度，抓取集合仓储负责登记时机。仓储实例内 held 已登记 @state-holder，无新增继承或全局状态。
3. 共用 reconcileSource、autoAssociate 与现有抓取入口，无迁移、覆写或第二套绑定判据。
4. 新增持有接口由提前复核调用，两个抓取登记时序有运行证据。
5. 待办调度与抓取释放各由一处维护，账号强度、归属和人工决定仍由原仲裁处理。
