SECOND_REVIEW_FULL: FAIL/1

# CLOSING-15 独立二审 r2

B02 · SEQ 1098 · 基线 `artifacts/closing-15/review.md` · 被审候选 `artifacts/closing-15/rem-r1.md`

## 候选与范围

- HEAD `0e4fb92d443d1e4b660072e2cb6cba92f968618a` 上的工作区候选。按 `src/`、`tests/`、`dist/web/` 的相对路径排序，逐行拼接文件 SHA-256、两空格、路径和 LF 后再取 SHA-256。`CANDIDATE_FILES=1555`，指纹 `ba5d7bf89718abea1a2963a670ef164856353eaca4104323efe30d411169f552`，门禁后复核一致。
- 以二审 r1 的 F-01 和 F-02 为基线，核对本轮两个生产落点、同轮用例、直接消费方及构建产物。运行使用 Node v24.21.0、本机 HTTP 假站、临时 SQLite 与本机 Chrome。

## 阻断复核和联动回归

| r1 问题 | 根因状态 | 独立证据 |
| --- | --- | --- |
| F-01 · 匿名身份的失效分类与启动提醒 | 产品行为已闭合。`src/server/platform/accounts/danbooru-session.js:19–37` 在验证响应来源并解析正文后判定明确匿名身份。手贴失败由 `accounts/login.js:112–120` 收口，`DanbooruCookieImport.vue:15` 消费 `requires_login`。启动复核在 `accounts/login.js:330–332,385–387` 登记具体 UID，由平台账号路由与 `wiring/login-facts.js:55–61` 的提醒链消费。 | Chrome 输出 `CHROME_F01 PASS reauth_prompt=shown UID=d1 state=valid credential_unchanged=true`，比对失败前后密文和 IV。双账号真进程复启输出 `RESTART_F01 PASS probes=82,71 states=71:valid,82:lapsed event=D:82 reminder=A02:D`。会话判读矩阵 `SESSION_MATRIX_PASS=10`，涵盖 401、HTML、非身份 JSON、错误端点、跨源、连接失败、超时、403 及正常账号。新增启动用例的稳定性见 F-03。 |
| F-02 · 同一端口重绑覆盖已核实邮箱 | 已闭合。`src/server/platform/accounts/repository.js:83–93` 的单条 UPSERT 按 UID 保留既有邮箱和备注，换 UID 取新记录的邮箱并清空旧备注。用新邮箱重新核验同 UID 时采用新值。`PortAccount.vue:3–6,16–19` 消费既有字段。 | Chrome 调用实际路由和 SQLite，输出 `CHROME_F02 PASS same_UID=email_and_note_retained credential_rotated=true new_UID=email_null_and_note_absent page_errors=0`。先走受控绑定并写入备注，再从现有页面为同 UID 更新 Cookie，最后换绑另一 UID。 |

本轮定向运行 32 项，32 通过、0 失败。用例包含 1098 手贴、启动复核、7907 绑定、Pixiv 及既有端口回归。该次运行中新增启动用例通过，复跑显示其结果会随两个独立启动流程的先后顺序变化。

### F-03 · 新增启动用例把共享日志错误当作单事件日志

类别为新增运行验收用例的证据契约错误，关系到最高要求 1 的可重复运行证据及 0 失败门禁。`tests/integration/platform/1098-danbooru-cookie-import.test.mjs:113–116` 将共享日志全部事件与仅含 `D:d1` 的 `login_invalidated` 数组作相等断言。实际运行下 `src/server/main.js:325–326,429` 将正常启动事实写进同一份日志，`src/server/platform/refresh.js:139,155` 会发布 `refresh_round_completed` 和 `refresh_cache_displayed`。D 站启动复核与该 Pixiv 刷新流程可交错，新增断言因此会在正确记录失效的情况下报红。

复现命令 `node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern 'startup records the expired Danbooru UID' tests/integration/platform/1098-danbooru-cookie-import.test.mjs`。原样运行 15 次，试次 8、14 均在第 114 行失败。实际事件保留了 `{type:'login_invalidated', platform:'D', accountUid:'d1'}`，并多出正常事件 `{type:'refresh_cache_displayed', platform:'P', accountUid:undefined}`。输出 `STARTUP_REPEAT_ATTEMPTS=15 FAIL=2`。两次失败均发生在读取 A02 前。独立复启已确认 A02 生产链正常。

整改应将该断言限定于 `login_invalidated` 事件，并继续核对恰一条、平台 `D`、UID `d1` 和 `A02:D`。同类核对中，同文件第 97 行的手贴失败守卫已按事件类型检查。

## 独立门禁

| 验证 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | 2,680 项，2,679 通过、0 失败、1 跳过，`FULL_NODE_EXIT=0`。本次全仓运行未触发定向复跑中已复现的 F-03。 |
| `src/`、`tests/` 按项目代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1906`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，exit 0，536 G / 572 nonG，`zip_compared=true` |

`vite.build` 以现有 `vite.config.js` 和 `build.write:false` 在内存构建后，逐字节比对磁盘。`DIST_MATCH_COUNT=3`、`DIST_COMPARE_EXIT=0`。`index.html`、`assets/index-CMlTUO16.js`、`assets/index-DsNpu070.css` 均相同，Chrome 使用现有产物。

## 五项判定

| 最高要求 | r2 增量复核 |
| --- | --- |
| 1 功能完整 | F-01、F-02 的产品根因均已闭合。新增的 F-01 启动验收用例发生可复现的间歇失败，当前验收证据未过门禁，见 F-03。 |
| 2 模块化 | 本轮结构通过。D 站 Cookie 解析和会话身份判读共用站点模块，端口资料更新由账号仓库负责。直接消费者 `accounts/login.js:20,31,210` 仅用已有导出契约。两处生产差异无新增 import、继承和可变状态。归属快照与源码均显示在途流程仍由 `login.js:61` 的 `login-flows` 持有。`CODE_COUNT=0`。 |
| 3 禁止补丁套补丁 | 本轮结构通过。手贴、受控登录、复启共用原验证器，端口保存沿原 SQL 写入口完成。 |
| 4 禁止给不存在的东西加判定、校验 | 本轮生产改动通过。匿名分支由真实的站点响应形态触发，邮箱保留条件由真实同 UID 重绑触发，无新增公开面。 |
| 5 必须留下良好的修改空间 | 本轮结构通过。身份判读和端口数据各只修改一处，直接消费方沿用原有状态及字段契约。 |

F-01、F-02 的产品根因已闭合 2/2。本轮新增用例的可复现间歇失败 F-03 阻断通过。

CLOSING15_AUDIT_R2: FAIL
