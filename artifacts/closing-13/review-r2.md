# CLOSING-13 整改 r1 与 CLOSING-14 独立二审 r2

基线为 `artifacts/closing-13/review.md`，对照执行报告 `artifacts/closing-13/rem-r1.md`。本轮核查 B02、seq 1098、派单中的 CLOSING-14 两项及直接消费方。候选 HEAD 为 `6acfbb24e42cc4c935c4ab981150941919e55cc6`，Node 为 `v24.21.0`。将 `src/`、`tests/` 的工作树变更与未跟踪文件、原浏览器启动器和 `dist/web` 合计 20 个文件按路径排序，对 `[路径, SHA-256]` 数组的 JSON 取 SHA-256，得到 `a5ae6a4a5d30c342a3416e515b654cf89bec0b0b2b1071734dd4c56241adf363`。测试使用临时数据库和本地假站。

## 上轮阻断项

| 项 | 判定 | 独立证据 |
| --- | --- | --- |
| F-01 · 受控浏览器改动缺失（REVIEW.md §1.1） | 保持开放 | `src/server/platform/accounts/login.js:80` 注入默认启动器，由 `:128` 调用，实际启动落在 `src/server/platform/accounts/browser.js:24`。该文件 SHA-256 为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`，与 r1 候选相同。整改报告也登记未交付及未验证。本轮未执行真人验证或浏览器标识隐藏。 |
| F-02 · 派单序号错配（REVIEW.md §1.1） | 派单错配已纠正 | `ledger/BATCH_PLAN.csv:1099` 将 seq 1098 归于 B02 / S08-3/Pixiv，原件 `S_CURRENT.json` 规定 Pixiv 辅助登录、会话校验、加密保存和账号隔离。此次以当前派单核查跨平台重启与端口备注，前轮误用的 B05 / seq 654 不充当本轮证据。 |

## 本轮改动与直接消费方

### F-03 · 重启切换平台当前账号，早期凭据失效时遗漏可恢复账号

**阻断，REVIEW.md §1.1、§1.2。** 平台登录成功由 `src/server/platform/accounts/login.js:198` 保存账号并在 `:209` 激活本次登录的 UID。实际重启时 `src/server/main.js:401` 调用 `restorePlatformSessions`，后者在 `login.js:324` 将账号压缩为平台集合。`verifyStored` 在 `login.js:282` 按最小账号 ID 取一行。成功时 `:304` 激活这一行的 UID，401 分支在 `:316` 登记失效。本平台其余已保存凭据在这次恢复中没有核验入口。账号列表通过 `src/server/platform/routes.js:22` 投影这一会话状态。

独立复现经平台登录 API 依次登录本地假 Danbooru 的 `d1` 和 `d2`，假站按两份测试会话返回独立 UID。停止服务后使用同一临时库和密钥启动实际 `src/server/main.js`，轮询 `GET /api/platform/accounts`，同时记录假站收到的身份核验：

| 重启条件 | 重启前 | 重启后 | 假站收到的核验 |
| --- | --- | --- | --- |
| 两份凭据都有效 | `d1=unknown, d2=valid` | `d1=valid, d2=unknown` | `["d1"]` |
| `d1` 返回 401，`d2` 仍有效 | 最近一次成功登录为 `d2` | `d1=lapsed, d2=unknown` | `["d1"]` |

同一平台的第二个正常账号在重启后失去当前会话。既有 `tests/integration/platform/839-local-credential-key.test.mjs:95` 只保留一个平台账号，无法覆盖这条启动选择路径。

### F-04 · 启动核验完成后，已打开的账号管理仍显示旧状态

**阻断，REVIEW.md §1.2。** `src/server/main.js:400` 监听成功后，`:401` 异步启动账号核验。核验期间账号列表可先由 `src/server/platform/routes.js:22` 返回 `unknown`。直接消费方 `src/web/platform/AccountPanel.vue:76` 在创建时读取列表。后续刷新只从主动登录与停用动作触发（`:115`、`:130`），启动核验完成没有刷新路径。

独立使用实际 `main.js` 和候选 `dist/web`。先登录本地假站的单个账号，重启后暂缓假站的身份响应，同时打开 `/#/settings/account`。放行响应后，API 返回 `valid`，已打开的账号行持续显示「暂无可信状态」，该页仅发过 1 次账号列表请求。另开同一账号页显示「登录有效」。该案例在单账号条件下复现，与 F-03 的会话选择无关。

### 已验证的交付

- 单账号重启和端口本地恢复落在 `src/server/main.js:401`、`src/server/platform/accounts/login.js:189` 和 `:329`。端口的身份、邮箱、备注和密文来自 `035_port_account.sql:1` 定义的同一记录。退出经 `login.js:395` 删除该端口记录。端口读取验证本地密文可解读，核查范围为本地恢复。
- 同行备注经 `src/web/dashboard/PortAccount.vue:14`、`:49` 和 `src/web/api.js:45` 调用 `src/server/platform/routes.js:40`。写入由 `src/server/platform/accounts/repository.js:85` 按端口和 UID 定位。独立 Chrome 使用候选 `dist/web` 与临时服务，实测保存和重新登录按钮纵坐标均为 123.5，PATCH 200，关闭并重开服务后读取到「二审工作账号」，浏览器错误 0。
- 模块与状态检查。前端账号行、HTTP 请求封装、路由、登录会话与存储的新增调用都走公开接口。平台运行会话沿用 `sessions.js:8` 的登记，登录流程沿用 `login.js:81` 的登记。端口账号移至单一 SQLite 行，数字端口在内存中的表示随原 GET 消费路径一并移除。新增代码无继承、全局可变状态、未被调用的新增公开面或第二套备注写入路径。

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2672 例、2671 通过、0 失败、1 跳过、0 取消，耗时 `504724.6871 ms` |
| `node --test --test-concurrency=1` 定向运行平台登录、端口账号、会话状态、旧备份恢复、导入和凭据排除对应测试 | 22 通过、0 失败 |
| 按提交钩子匹配代码后缀，扫描 `src/`、`tests/` 的 `Length -gt 20000` | `CODE_COUNT=0`，`main.js=19689 B`，`login.js=18762 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1887` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`，`zip_compared=true` |
| 用现有 `vite.config.js` 调用 Vite `build({ configFile: false, build: { write: false } })`，比较生成字节 | `DIST_MEMORY_BUILD: PASS files=3`。`index.html` 445 B、`assets/index-sASkuHio.js` 657195 B、`assets/index-BupPo_uf.css` 826755 B 均与候选产物逐字节一致 |
| `git diff --check` | 退出 0 |

## 结论

本轮有三项阻断。F-01 缺交付，F-03 是新启动接线中的多账号恢复缺陷，F-04 是恢复完成后账号管理页面的状态联动缺口。同行备注的独立验证通过。

CLOSING13_AUDIT_R2: FAIL
