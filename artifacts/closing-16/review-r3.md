# CLOSING-16 独立二审 r3

B02，seq 1098。基线为 `review-r2.md`，候选交付为 `rem-r2.md`。复核 F-06 至 F-08、本轮代码差异、直接调用方和 `dist/web`。

## 候选与独立门禁

- 工作树基点 `cef831dcf5abd5aeec4fa98f97c8d81d30a34d00`。独立重算上一轮审核副本的 1,561 个文件，合成指纹 `0b730a93ec8e97869c8503ddce1e8e363c377753fa204565c2fbdb62db9f4a43`，与 r2 报告一致。候选的 1,562 个 Git 可见 `src/`、`tests/` 文件合成指纹 `8906f48359d8bd2835e3b923649cd4d995fbe0ce22ffd39ee18ea75f5f6ef164`，隔离副本与工作区逐文件比对差异 0。相对 r2，10 个生产文件、4 个既有测试文件修改，新增 1 个测试文件。
- 四支校验器独立退出 0，末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1944`。包核查 `PASS_PACKAGE_CHECKS_ONLY`。
- 按 pre-commit 代码扩展名检查 `src/`、`tests/`，`CODE_COUNT=0`，最大 `src/server/identity/repository.js` 为 19,957 B。按 Windows CRLF 运行 `git -c core.whitespace=cr-at-eol diff --check -- src tests dist`，退出 0。
- 隔离副本定向串行运行 8 个文件，`33 tests / 33 pass / 0 fail`，覆盖端口资格、出口冲突、账号绑定、Cookie 导入、邮箱读回、重启和启动查新。
- 独立运行 `node --test --test-concurrency=1 audit-r3-positive.mjs`，`2 pass / 0 fail`。回环 HTTP 依次收到主页核验、目录、页列表及详情请求，四次均为获授端口 Cookie。两站用不同邮箱逐条导入，解密核对并重启后均读回，输出 `F08_EMAIL decrypted=2/2 restored=2/2 cleartext_column=0`。脚本及输出位于隔离副本（`audit-r3-positive.log`）。
- 隔离副本 Vite 构建转换 761 个模块，生成 3 个文件，与工作区 `dist/web` 按相对路径和 SHA-256 比对 `HASH_DIFF_COUNT=0`。入口加载 `index-9CPg1kc3.js` 和 `index-76aUe7A1.css`。Chromium 运行账号管理、端口卡片和连接状态的 8 份 spec，`12 passed (41.9s)`。站点请求使用本地夹具。构建、浏览器日志和截图位于 `D:/tmp/c16-audit-r3-ld2ld5cr/`。
- `node tools/export-contract.mjs --seqs 1098 --out contract-r3-audit.json` 在副本输出 `modules=473 seq=274/1 missing=0 state=27`，用于核对改动模块的状态登记。
- Node v24.21.0 在隔离副本执行 `node --test --test-concurrency=1`，退出 0，`2671 tests / 2670 pass / 0 fail / 1 skipped`（588.4 秒）。含 Windows 批处理启动用例。副本与工作区默认测试文件均为 789 个，逐路径及 SHA-256 差异 0。完整输出见 `D:/tmp/c16-audit-r3-ld2ld5cr/node-audit-full.log`。

## 阻断项复核

| 原编号 | 判定 | 独立证据 |
| --- | --- | --- |
| F-06 · 目录与详情使用获授端口的核验 Cookie | 原复现关闭，直接消费方新增 F-09 | 资格器传入本轮核验的 Cookie（`port-qualification.js:102–115`），池按同一资格快照交付（`port-pool.js:86–100,214–220,335–340`）。两个生产 `pool.run()` 调用方均使用该 Cookie，即 `works/record-fetcher.js:31–39,47–73` 与 `refresh.js:69–71`。`1098-port-credentials.test.mjs:12` 核验真实路由保存的同 UID 两份凭据，并断言获授口的目录、页列表及详情实参。 |
| F-07 · 账号切换后使用旧出口 | 原冲突口授出复现关闭，旧出口仍参与冲突判定 | `port-observer.js:223–238` 清除映射、登记最新探测，`port-pool.js:103–106` 同步撤销资格。`port-observer.test.js:83` 复跑通过。独立探针验证 7912 冲突后 `pool.run()` 不授出，但 7913 被 7912 的旧记录拒绝，见下节。 |
| F-08 · P/D 邮箱随端口凭据保存 | 按整改派单关闭 | `pixiv-session.js:20–27`、`danbooru-session.js:18–26` 提取已验证响应里的邮箱。`accounts/login.js:114–119,203–217` 将邮箱与 Cookie 写入同一密文，从端口 GET 读回。`1098-port-credentials.test.mjs:48` 验证新登录两站邮箱读出、明文列为 `null`，`1098-danbooru-cookie-import.test.mjs:123` 验证同 UID 重新导入与换 UID 行为。邮箱验证条件为站点核验或资料响应实际提供字段。 |

### F-07 · 旧出口映射撤销后，历史记录仍可误拒其他端口

类别为同一出口归属的实时状态与历史记录混用，符合 `REVIEW.md` §1.2、§1.4。候选在 `src/server/crawl/port-observer.js:225–231` 撤销池里的出口资格，随即从 `registeredExits()` 重建 IP 占用表。该函数读取 `src/server/crawl/port-observation-repository.js:69–77`，SQL 筛选历史上最近一条成功记录，之后的冲突和失败不改变这条查询结果。`port-observer.js:201–211` 因此把已撤销的旧 IP 视为仍被占用。结果影响后续正常换口，关联 seq 239（G-CAND-251）对当前实际出口的冲突判定。

独立探针先登记三口不同出口，再让 7912 换账号并探测到与 7911 相同的 IP。7912 资格为 false，实际获授口为 null，池中隔离读点返回 null。第三个端口 7913 之后报告已空出的 `9.9.9.9`，输出 `F07_EXIT_RELEASE` 的 `otherExit={"port":7913,"registered":false,"ip":"9.9.9.9","conflictWith":7912}`。基线仍错误授出 7912，本候选取消该授出，但后续探测仍被同一条旧记录影响。

### F-09 · 启动查新清除了另一份仍有效的设置页会话

类别为凭据作用域跨层断裂，符合 `REVIEW.md` §1.2、§1.5。r3 改动面 `src/server/platform/refresh.js:69–71` 改用获授的独立端口 Cookie。直接失败分支 `refresh.js:101–103` 仍按全局 UID 调 `accounts/login.js:259–263`，清除设置页对该 UID 的核验事实及活动会话，并发布 `login_invalidated`。账号列表由 `src/server/platform/routes.js:23–28,83–87` 消费这一状态。

独立探针通过真实路由为 UID 777 保存设置页及 7911 的不同凭据，用真实资格器和池完成端口核验，再让本地站点目录响应仅对 7911 凭据返回登录失效。真实启动查新实得 `F06_SCOPE`，`sent=[{"port":7911,"credential":"port"}] before=valid after=unknown withJournal=lapsed invalidated=true settingsStillAccepted=true`。其中 `after` 为不接日志的测试路由，`withJournal` 为将本次实际事件写入日志后经生产同一 `createLapseOf()` 读取的账号状态（组合根见 `src/server/main.js:324–326` 与 `src/server/http/routes.js:195–196`）。同一脚本在 r2 基线使用设置页凭据请求，`before=valid after=valid withJournal=valid invalidated=false`。回归来自本轮把请求凭据切到独立端口之后，失败处置仍指向设置页凭据。

复现命令为 `node --test --test-concurrency=1 audit-r3-probe.mjs`，在 `D:/tmp/c16-audit-r3-ld2ld5cr/` 运行，两个断言均红。基线复跑以 `C16_ROOT=D:/tmp/c16r2-kzuxgjae` 指向 r2 字节副本。完整输出分别见 `audit-r3-probe.log` 与 `audit-r2-comparison.log`，均使用合成凭据。

## 五项判据

1. 功能完整未通过。三条原复现已有独立证据，F-07 后续选口和 F-09 的账号状态仍有确定的错误结果。
2. 模块边界按实际导出与调用面核查。观察器的记录、出口观测与投影同属端口观测，池和核验器分别承担调度与资格取证。站点会话模块解析平台身份，账号登录与仓库承担端口凭据生命周期，目录与刷新分别消费授予结果。交互经导出函数和注入点，无新增深引用、内部字段访问或继承。本轮新增登记的 `port-exit-observations` 和 `pixiv-port-pool` 的读写在各自工厂闭包，既有 `port-qualification-probes` 一致。体积门禁合格。
3. 单一权威未通过。F-07 的冲突判定仍用历史归属覆盖实时撤销事实。
4. 本轮新增出面有实际调用者。Cookie 由资格器写入池，经目录和启动刷新读取。探测代次由观察器对同端口在途观测读写。邮箱由登录域保存，由端口账号接口读出。
5. 修改空间未通过。F-09 显示授予的凭据与失效处置没有共同的作用域，切换请求凭据后，设置页状态仍由该请求的失败写入。

CLOSING16_AUDIT_R3: FAIL
