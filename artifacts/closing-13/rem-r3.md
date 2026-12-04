# CLOSING-13 整改 r3

B02 / seq 1098。以 [二审 r3](review-r3.md) 为基线。F-03 已整改并取得可运行证据。F-01 仍开放。未提交 Git。按二审相同算法计算候选指纹，23 个文件，SHA-256 为 `da83d8499570673cc6bb9ccd3c4bab4ff810898b0fe287c152ecd3ea50bfc73b`。

## 逐项交付

| 项目 | 落点与证据 |
| --- | --- |
| F-01 · 浏览器自动化标识 | 本轮未实现或测试标识隐藏。启动器 SHA-256 为 `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20`，与审核基线一致。未访问 Danbooru 实站或验证 Turnstile。 |
| F-03 · 核验在途停用候选 | `src/server/platform/accounts/login.js:298` 保留退出和平台当前会话变化对遍历的中止语义。`:301` 单独处理当前候选凭据版本变化，丢弃该候选的迟到结果。原有遍历在 `:280` 继续核验下一份凭据。 |
| F-03 · 真实启动回归 | `tests/integration/platform/839-local-credential-key.test.mjs:214` 登录两个本地假站账号，重启真实服务，在假站挂起 `d2` 核验时经 HTTP 停用 `d2`。放行核验后断言账号列表仅有 `d1=valid`，假站收到 `["d2","d1"]` 两次核验。 |

## 红态到绿态

- `node --test --test-concurrency=1 --test-name-pattern 'disabling the candidate' tests/integration/platform/839-local-credential-key.test.mjs` 在修复前为 0 通过、1 失败。停用请求成功后，`d1` 实际为 `unknown`，期望 `valid`。
- 定向串测运行 `839-local-credential-key.test.mjs`、`504-account-login-state.test.mjs`、`812-startup-refresh-lapse-account.test.mjs`、`sessions.test.js`、`1098-account-restart.test.mjs` 和 `262-port-accounts.test.mjs`，22 通过、0 失败。F-03 新用例、最近凭据优先和过期回退用例、F-04 首次读取用例均通过。

## 门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，2675 例、2674 通过、0 失败、1 跳过，耗时 514874.7239 ms。[完整输出](rem-r3-node-test.log) |
| `npm.cmd run build` | 退出 0，755 modules transformed。`dist/web` 重建后仍引用 `index-D3bCHl9B.js` 与 `index-B-mvd58V.css`。本轮改动只影响服务端与测试，前端产物内容相同。构建输出 Sass 弃用和分包体积警告。 |
| 按提交钩子代码后缀扫描 `src/`、`tests/` | `CODE_COUNT=0`，`login.js=18907 B` |
| 包核查及四支校验器 | `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1888` |
| `node tools/export-contract.mjs --out artifacts/closing-13/rem-r3-contract-snapshot.json --seqs 1098` | `SNAPSHOT modules=465 seq=274/1 missing=0 state=23` |
| `git diff --check` | 退出 0 |

## 项目最高要求第 2–5 项自证

2. **模块化**。核验、凭据版本比较与遍历仍在登录域。通过仓库公开的凭据读取方法取得候选版本，通过现有 HTTP 接口验证。无新增继承、模块级可变状态或对 UI 的依赖。
3. **禁止补丁套补丁**。直接修正原核验返回点，将单条凭据过时与整个核验被中止区分。仍由原遍历选择候选。
4. **禁止给不存在的东西加判定、校验**。停用接口确实可在远程核验期间删除凭据。保留既有版本比较，只改其结果归属。无新增公开接口。
5. **必须留下良好的修改空间**。凭据版本仍以仓库中的 IV 为准，平台中止由既有退出和会话条件决定。候选顺序与账号列表响应沿用既有定义。
