# B12 M6 收口登记

日期：2026-12-02　范围：`SEQ=835, 920, 946⑤`（PF-007、PF-092、DEBT-11⑤）
主题：添加画师八种等价输入（R-02）、视口底部全局操作提示条（R-04）、生产探活 `baseUrl` 注入与真实 Pixiv `/users/<uid>` 主页双重核验（R-07）

**结论：`M6_CLOSEOUT: PASS`** —— 一审 r11 `B12_M6_FIRST_R11: PASS`（`closed=1/1 fail=0 warn=0`）、二审 r5 `B12_M6_SECOND_R5: PASS`（`closed=1/1 fail=0 warn=0`），`F-01`—`F-08` 全部闭合；B12-DEBT-01 至 B12-DEBT-11 全部清零。

## 一、审核链

| 轮次 | 席位 | 结论 |
| --- | --- | --- |
| 施工 `r1` | `group/group high` | `artifacts/B12/m6-r1.md`，全仓 2549/2548/0/1、`vite build` 0、`CODE_COUNT=0` |
| 一审 `r1` | `codex/gpt-6.2-sol medium` | `B12_M6_FIRST_R1: FAIL/4`（F-01—F-04） |
| 整改 `r2`→一审 `r2` | `group/group high` / `gpt-6.2-sol medium` | `B12_M6_FIRST_R2_END: closed=2/4 fail=3`（F-01/F-04 闭，新检 F-05） |
| 整改 `r3`→一审 `r3` | 同上 | `B12_M6_FIRST_R3_END: closed=1/3 fail=3`（F-05 闭，新检 F-06） |
| 整改 `r4`→一审 `r4` | 同上 | `B12_M6_FIRST_R4_END: closed=2/3 fail=2`（F-03/F-06 闭，新检 F-07） |
| 整改 `r5`→一审 `r5` | 同上 | `B12_M6_FIRST_R5_END: closed=1/2 fail=1`（F-07 闭，余 F-02） |
| 整改 `r6`→一审 `r6` | 同上 | `B12_M6_FIRST_R6_END: closed=1/1 fail=0 warn=0`（PASS） |
| 二审 `r1` | `codex/gpt-6.2-sol xhigh` | `B12_M6_SECOND_R1: FAIL/6`（F-01—F-06，warn=2） |
| 整改 `r7`→一审 `r7` | `group/group high` / `group/group high` | `B12_M6_FIRST_R7_END: closed=6/6 fail=0 warn=1` |
| 二审 `r2` | `codex/gpt-6.2-sol xhigh` | `B12_M6_SECOND_R2_END: closed=5/6 fail=3`（F-01/02/03/04/06 闭；余 F-05，新检 F-07/F-08） |
| 整改 `r8`→一审 `r8` | `group/group high` | `B12_M6_FIRST_R8_END: closed=2/3 fail=1`（F-07/F-08 闭，余 F-05） |
| 整改 `r9`→一审 `r9` | `group/group high` | `B12_M6_FIRST_R9_END: closed=1/1 fail=0 warn=0` |
| 二审 `r3` | `codex/gpt-6.2-sol xhigh` | `B12_M6_SECOND_R3_END: closed=1/3 fail=2`（F-07 闭；余 F-05/F-08） |
| 整改 `r10`→一审 `r10` | `group/group high` | `B12_M6_FIRST_R10_END: closed=2/2 fail=0 warn=0` |
| 二审 `r4` | `codex/gpt-6.2-sol xhigh` | `B12_M6_SECOND_R4_END: closed=1/2 fail=1`（F-08 闭；F-05 触发 `REVIEW.md` §4.1 熔断） |
| 熔断重设计 `r11`→一审 `r11` | `group/group high` | `B12_M6_FIRST_R11_END: closed=1/1 fail=0 warn=0` |
| 二审 `r5` | `codex/gpt-6.2-sol xhigh` | **`B12_M6_SECOND_R5_END: closed=1/1 fail=0 warn=0`**（`PASS`） |

## 二、交付内容

- **SEQ 835（PF-007 / R-02 / R-10 / DEBT-07）**：
  - 新增 `src/server/identity/input-resolve.js`（12,989 B），统一接收八种等价输入（画师主页、作品链接、PID、UID、yid、Y 作者标签、D 作者标签、did）；`resolveWork`（`:60-70`）统一校验 `input.platform` 并按显式 `input.accountUid` 筛选候选集合（保留多作者 `weak` 人工确认语义，消除作者顺序依赖）；
  - `src/server/platform/source-url.js:229` 新增 `workLinkOf`；`src/server/platform/failure.js:57` 将 `2xx + cf-mitigated: challenge` 映射为临时 `http_403`（不触发登录失效、不覆盖 403/429 冷却）；`src/server/platform/adapters/{yandere,danbooru}.js` `fetchArtist` 严格精确名匹配；
  - 删除旧反向守卫 `tests/unit/b12/835-deny-work-pid-as-p-homepage.test.mjs`，新增/扩展 `835-input-kinds`、`835-multi-candidate`、`835-unresolved`、`835-homepage-evidence`、`835-short-link-work`、`835-work-challenge`、`835-declared-uid-conflict`、`835-homepage-work-endpoint`、`refresh-challenge`。
- **SEQ 920（PF-092 / R-04 / DEBT-08）**：
  - 新增 `src/web/shell/OperationNotice.vue`（视口底部固定提示条，取冻结原件 `:10037-10053` 与 Vuetify 2.7 构件）、`src/web/shell/operation-notice.js`（`@state-holder`、`2000ms` 自动消失、仅暴露 `currentOperationNotice`/`showOperationNotice`）、`src/web/shell/operation-labels.js`（唯一文案出处）；
  - 挂载于 `src/web/App.vue:22`（`</v-main>` 之后，与 `NewArtistToasts` 严格隔离）；接入 `CardContextMenu.vue`（配合 `cover-api.js`）与 `DpyAction.vue`（依 `result.results` 实际成败发提示）；
  - 覆盖用例 `tests/unit/web/920-operation-notice.test.mjs`、`tests/integration/waterfall/920-dpy-failed-notice.test.js`。
- **SEQ 946⑤（DEBT-11⑤ / R-07）**：
  - `src/server/main.js:82-88` 为 `createAccountHealthServices` 注入 `baseUrl: config.platformBaseUrl`；`src/server/platform/profile.js:8-24` 默认对 Pixiv 构造 `<base>/users/<uid>`；
  - 新增 `src/server/account-health/page-identity.js`（7,383 B，205 行）：r11 按 WHATWG HTML Standard §13.2.5 重设计为严格限定 ASCII 空白（TAB/LF/FF/CR/SPACE）的字符状态机（`readTag`/`skipRawText`/`metaAttributes`/`preloadData`），与唯一权威 `pixivUserVerdict` 双重核验同 UID 主页身份；`probe-verdict.js` 恢复夹具头 `pageKind === 'profile'` 严格门槛；
  - 覆盖用例 `tests/unit/b12/946-debt11-production-baseurl.test.mjs`、`tests/unit/b12/946-meta-attr-lexer.test.mjs`。

## 三、技术出口与指纹

- **全仓串行（r11 施工）**：`node --test --test-concurrency=1` → **2596 tests / 2595 pass / 0 fail / 1 skipped**；
- **二审 r5 独立复跑**：账号健康＋946 套件 **150 pass / 0 fail / 0 skipped**，21 格 Chrome `158.0.8127.88` `DOMParser` 对照探针全部一致；
- **前端构建**：`npm.cmd run build` exit 0（`747 modules`）；
- **单文件体积**：`CODE_COUNT=0`（`src/server/main.js = 19,763 B`，`page-identity.js = 7,383 B`）；
- **四校验器与包核查**：`PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`（**158 已实现 / 3 待依赖 / 1 未实现**）、`PASS ZERO-READER keys=1839`；
- **归属快照**：`SNAPSHOT modules=452 seq=256/3 missing=0 state=21`；
- **终态候选指纹**：`files=1392 totalBytes=6906200 fingerprint=28cbd76794b5ed0f7760083fef3d005a6e9b9af281a65e983dac39e52f5016c7`。

## 四、账目更新

- `835`（PF-007）、`920`（PF-092）转为 `已实现`；`946` 补齐 DEBT-11⑤ 实现与用例证据；`artifacts/B12/fill.json` 与 `artifacts/B12/rule-table.md` 逐字段同步（810 字段 `different=0`）。
