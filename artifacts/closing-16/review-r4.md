# CLOSING-16 独立二审 r4

B02，seq 1098。基线为 `review-r3.md`，候选为 `rem-r3.md` 对应工作树。审核 F-07、F-09、本轮差异及直接消费方。

## 候选与门禁

- 基点 `cef831dcf5abd5aeec4fa98f97c8d81d30a34d00`。重算 r3 审核副本指纹为 `8906f48359d8bd2835e3b923649cd4d995fbe0ce22ffd39ee18ea75f5f6ef164`，本轮候选指纹为 `147fa87bd03b6aab725412ee935e40104ddd4328e20b64391969aa55e5c29035`，均与各自报告一致。隔离副本的 1,562 个 Git 可见 `src/`、`tests/` 文件与工作区逐字节一致，789 个默认测试入口的路径及 SHA-256 一致。
- 本轮字节差异含 4 个生产文件和 4 个测试文件。生产面为 `port-observation-repository.js`、`port-observer.js`、`port-pool.js`、`refresh.js`。测试面为 `tests/{integration,unit}/crawl/port-observer.test.js`、`tests/integration/platform/1098-port-credentials.test.mjs`、`tests/unit/platform/port-pool-switch.test.js`。
- `node tools/verify-batch-plan.mjs` 输出 `PASS V1–V7`，`node tools/verify-schedule.mjs` 输出 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B02` 输出 `PASS BATCH-TABLE B02`，`node tools/verify-readers.mjs` 输出 `PASS ZERO-READER keys=1945`。四项退出 0。需求包脚本对 ZIP 核查退出 0，`PASS_PACKAGE_CHECKS_ONLY`。
- 按预提交钩子的代码扩展名检查 `src/`、`tests/`，`CODE_COUNT=0`，最大文件 `src/server/identity/repository.js` 为 19,957 B。按 Windows CRLF 执行 `git -c core.whitespace=cr-at-eol diff --check -- src tests dist` 退出 0。
- 定向执行端口观测与投影、仪表盘路由、1098 端口凭据、启动查新、资格核验及端口池调度共 10 个测试文件，`64 tests / 64 pass / 0 fail`。实际输出见 `node-audit-target.log`。
- 隔离运行 `node node_modules/vite/bin/vite.js build --outDir <临时目录>`，退出 0，转换 761 个模块。构建结果和工作区 `dist/web` 均为 3 个文件，按相对路径比对 `HASH_DIFF_COUNT=0`。入口引用 `assets/index-9CPg1kc3.js` 和 `assets/index-76aUe7A1.css`。用副本的产物运行 8 份账号、端口及连接状态 Chromium spec，`12 passed (41.3s)`。构建和浏览器输出见 `build-audit.log`、`e2e-audit.log`，9 张截图位于 `screenshots-audit/`。站点响应采用本地夹具。
- `node tools/export-contract.mjs --seqs 1098 --out contract-r4-audit.json` 输出 `modules=473 seq=274/1 missing=0 state=27`，用于核对真实读写边。
- 在隔离副本用 Node v24.21.0 执行 `node --test --test-concurrency=1`，退出 0，`2672 tests / 2671 pass / 0 fail / 1 skipped`（573.8 秒），含 Windows 批处理启动用例。跳过项为「监听不过」单测，本机候选口均被占用，未能构造该夹具。F-07、F-09 另有回环验证。完整输出见 `D:/tmp/c16-audit-r4-ckcta1xg/node-audit-full.log`，其他运行输出也位于该目录。

## 阻断复核

### F-07 · 关闭

`src/server/crawl/port-observer.js:222–236` 在重新探测开始时清空池映射及旧资格。探测完成时，当前代次通过 `port-observer.js:187–215` 向 `src/server/platform/port-pool.js:103–113` 查询现有出口归属，并同步登记；旧观测行无法占用 IP。展示面 `port-observer.js:249–275` 结合在途标记与 `src/server/crawl/port-observation-repository.js:68–77` 的最后一次出口探测结果，已撤销的 IP 不再作为本次出口显示。符合 seq 239／G-CAND-251 的当前实际出口唯一要求。

- 复跑 r3 原探针，7912 的 `conflictedQualification=false`、`conflictedGrant=null`，7913 成功接收原出口，`otherExit={"port":7913,"registered":true,"ip":"9.9.9.9"}`。项目用例 `tests/integration/crawl/port-observer.test.js:83` 独立复跑通过。
- 独立边界探针让 7912 在途期间由 7913 登记旧 IP，随后给 7912 返回网络失败。实得 `during=null`、`newOwner.registered=true`、`failed.registered=false`、`after=null`，7912 的历史事件仍可读出 `["network_error","ok"]`。

### F-09 · 关闭

`src/server/platform/refresh.js:62–77,104–106` 使用获授 Cookie 发目录请求，仅当被拒 Cookie 仍与设置页当前存储的 Cookie 一致时调用既有登录失效入口。`src/server/platform/port-pool.js:341–351` 在释放槽位之前撤销被拒凭据的端口资格，并比较实际授予的 Cookie 与当前端口 Cookie。`src/server/platform/works/record-fetcher.js:31–39,44–57` 通过同一池执行器消费该规则。

- 复跑 r3 原探针，同 UID 的 7911 独立凭据被拒，设置页状态 `before=valid after=valid withJournal=valid`，`invalidated=false settingsStillAccepted=true`。项目用例 `tests/integration/platform/1098-port-credentials.test.mjs:68` 同时验证池不再授出失效凭据；`refresh.test.js` 和 `refresh-verify.test.js` 确认匹配设置页凭据时仍会记录 812 失效事实。
- 独立边界探针让旧 Cookie 请求在途，再换入新 Cookie。旧请求返回 `requires_login` 后，下次请求获授 7911，消费新 Cookie。另以记录获取层触发详情拒绝，两条详情只实际发出第一条，均产生待确认页记录，之后池返回 `no_eligible_port`。

原探针运行 `node --test --test-concurrency=1 D:/tmp/c16-audit-r3-ld2ld5cr/audit-r3-probe.mjs`，以 `C16_ROOT` 指向本轮副本，`2 pass / 0 fail`。新增验证运行 `node --test --test-concurrency=1 audit-r4-edges.mjs`，`3 pass / 0 fail`。实际输出见隔离目录中的 `audit-r3-replay.log`、`audit-r4-edges.log`。

## 五项判据

1. 功能完整。F-07、F-09 根因闭合，seq 1098 的端口路径和两项直接联动均有可运行证据。F-07 同时核对 seq 239。
2. 模块化。观测仓库提供检查结果，观测器负责出网回显、记录及观测投影。移走端口观测问题，这两处本轮输出随之失效。池的出口查询、授权和释放同属分配所需的实时状态。移走端口调度，三者一并失效。启动刷新负责受管画师目录查新，登录域仍负责会话状态与事实。观测器经池导出接口查询，刷新经既有登录接口登记。改动使用既有闭包与 `port-exit-observations`、`pixiv-port-pool`、`port-qualification-probes` 登记，状态读写与快照一致。新增继承 0，代码体积门禁通过。
3. 单一权威。出口占用由池判定，持久化记录用于展示与取证。端口资格由池撤销，设置页会话失效由登录域登记。
4. 可达性。新增的 `exitOwner()` 由生产探测路径直接调用，资格撤销处理实际请求的拒绝响应。凭据替换期间的迟到响应有运行证据。
5. 修改空间。出口释放、归属查询与登记围绕同一实时映射，观测表保留历史证据。查新用实际请求凭据界定失败作用域，账号列表沿用现有事实读取契约。

本轮未发现阻断级联动回归。

CLOSING16_AUDIT_R4: PASS
