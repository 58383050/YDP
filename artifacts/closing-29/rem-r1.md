# CLOSING-29 整改 r1（B02 seq 9/88 + `POST /api/sources/...` 入口覆盖）

- 依据：`artifacts/closing-29/first-review-r1.md` F-01／F-02／F-03／F-04。
- 范围：`src/server/platform/adapters/konachan.js`、`src/server/platform/adapters/registry.js`、
  `src/server/wiring/platform-clients.js`、`tests/integration/platform/88-instance-registration.test.mjs`、
  新增 `tests/integration/platform/88-source-routes-http.test.mjs`、
  新增 `tests/integration/platform/60-source-toggle-http.test.mjs`、
  纠正 `tests/integration/settings/516-verified-source-joins-orders.test.mjs`。
- 结论：四项阻断已关闭；定向 19/19 pass；全量 `2854 tests / 2853 pass / 0 fail / 1 skipped`；
  四支校验器、需求包核查、`CODE_COUNT=0` 全 PASS。未提交 git。

## 1. 红态复现（先测，未改实现）

### 1.1 F-01 K 可注册为任意域名

命令与日志：`node --test tests/integration/platform/88-instance-registration.test.mjs`
→ `artifacts/closing-29/rem-r1-red-88.log`；`node --test tests/integration/platform/88-source-routes-http.test.mjs`
→ `artifacts/closing-29/rem-r1-red-88http.log`。

```text
✖ 88 K 不得作为自定义实例改写固定目标域（seq 9）
  AssertionError [ERR_ASSERTION]: Missing expected rejection.

✖ 88 HTTP POST /api/sources/instances 拒绝 K 改写固定目标域
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  200 !== 400
```

说明：整改前 `runVerification('K', 本地 Booru)` 返回 passed=true 并写入 `target_domain=本地 origin`；
HTTP 入口同样返回 200，复现 F-01。

### 1.2 F-02 认证阶段 429 被当作已拒绝

同一日志 `rem-r1-red-88.log`：

```text
✖ 88 认证阶段 429 只是限流，不得当作认证已拒绝
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  true !== false
```

说明：整改前 `http_429` 走认证通过分支，实例继续进入原图/全流程并置 active。

### 1.3 F-03 空作品列表跳过原图阶段

同一日志 `rem-r1-red-88.log`：

```text
✖ 88 空作品列表不得跳过原图获取阶段
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  true !== false
```

说明：整改前 `list.length === 0` 直接 `mark(original_image,'ok')`，从未取原图字节。

### 1.4 F-04 HTTP 入口覆盖

- `rem-r1-red-88http.log`：`POST /api/sources/instances` 的 K 反例红（200 !== 400）；
  验收通过回执 active 的正例绿（1/2）。
- `rem-r1-red-60http.log`：`POST /api/sources/X/disable|enable` 与 P/Y/D 拒绝 1/1 pass。
- `rem-r1-red-516.log`：516 用例纠正后 1/1 pass。

## 2. 实现（先红后绿）

### 2.1 F-01：K 固定目标域只有一个权威映射

- `src/server/platform/adapters/konachan.js:13-15` 新增 `fixedOriginFor(source)`：
  `K → KONACHAN_ORIGIN`，其余来源返回 `null`；常量仍只有 `:10` 一处。
- `src/server/platform/adapters/registry.js:101-105` 在六阶段探测前拒绝改写：
  `fixedOrigin !== null && origin !== fixedOrigin` → `400 fixed_source_origin`。
- `src/server/wiring/platform-clients.js:7,13-15` 的 `originOf` 改用同一 `fixedOriginFor`，
  删除原先的 `if (source === 'K') return KONACHAN_ORIGIN` 第二份映射。
- 反例用例：`tests/integration/platform/88-instance-registration.test.mjs:133`（registry 面）、
  `tests/integration/platform/88-source-routes-http.test.mjs:64`（HTTP 面）。

判定：K 的 `target_domain` 与客户端 origin 仍是同一事实；任意实例域名在登记入口即被拒，
不再产生第二个 K 目标权威。

### 2.2 F-02：认证阶段只接受 401/403

- `src/server/platform/adapters/registry.js:133-139`：通过分支仅 `http_401`／`http_403`；
  429 落到失败分支，`failedStage='auth'`、`outcome='http_429'`、
  `failed.auth.outcome='expected_rejection_got_http_429'`，不写 `source_adapter`。
- 反例用例：`tests/integration/platform/88-instance-registration.test.mjs:113`。

判定：429 只表示限流，不再冒充「无效凭据被拒」；调用方按 outcome 走冷却/重试。

### 2.3 F-03：空作品列表不得跳过原图阶段

- `src/server/platform/adapters/registry.js:140-153`：`list.length === 0` 直接返回
  `failedStage='original_image'`、`outcome='no_verifiable_post'`；非空列表才进入
  `file_url` 与真实字节获取。
- 反例用例：`tests/integration/platform/88-instance-registration.test.mjs:123`。

判定：没有任何可验证作品时，原图获取阶段明确失败，实例不置 active。

### 2.4 F-04：`POST /api/sources/...` HTTP 级用例

- `tests/integration/platform/88-source-routes-http.test.mjs:64`：K + 本地 origin →
  HTTP 400 `fixed_source_origin`，K 仍为 `pending_verification`／`https://konachan.com`。
- `tests/integration/platform/88-source-routes-http.test.mjs:74`：X 验收通过 →
  HTTP 200、`adapter.state='active'`，`GET /api/sources` 同步可见。
- `tests/integration/platform/60-source-toggle-http.test.mjs:34`：X 关闭/启用往返、
  P/Y/D 返回 400、未知源返回 404。

### 2.5 516 用例纠正

`tests/integration/settings/516-verified-source-joins-orders.test.mjs` 原先用 K + 本地 origin
验证「验收后进入三序队尾」，该前置本身违反 seq 9。现改用未登记来源 `Z` 验证同一规则；
矩阵锚点 `:26` 未移动。K 的固定域约束由 §2.1 的反例用例承担。

## 3. 绿态与门禁

### 3.1 定向

```text
node --test tests/integration/platform/88-instance-registration.test.mjs tests/integration/platform/88-source-routes-http.test.mjs tests/integration/platform/60-source-toggle-http.test.mjs tests/integration/platform/60-source-toggle.test.mjs tests/unit/platform/9-konachan-com-only.test.mjs tests/unit/platform/adapters-registry.test.js tests/integration/platform/registry-verify.test.js tests/integration/settings/516-verified-source-joins-orders.test.mjs
→ tests 19 / pass 19 / fail 0
```

日志：`artifacts/closing-29/rem-r1-green-targeted.log`。

### 3.2 全量

```text
node --test --test-concurrency=1
→ tests 2854 / pass 2853 / fail 0 / cancelled 0 / skipped 1 / todo 0
  duration_ms 930123.0711
```

日志：`artifacts/closing-29/rem-r1-full.log`（exit 0）。
计数相对一审的 2848 增加 6，恰为本单新增的 3 条 registry 反例 + 2 条 88 HTTP + 1 条 60 HTTP；
无隐藏条件注册用例（回应 O-04）。

### 3.3 门禁

| 项目 | 命令 | 实际输出 |
| --- | --- | --- |
| 分批计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| B02 批次表 | `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖） |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=2012` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（files=102、G=536、nonG=572、old_implementation_payloads=0） |
| 代码体积 | `src/`、`tests/` 按 pre-commit 12 后缀过滤，`Length -gt 20000` | `SCANNED=1473 CODE_COUNT=0` |

## 4. 账目与范围

- 未改 `fill.json`／`rule-table.md`／验收矩阵：本单只关闭 F-01—F-04，不改变 19 行的已实现状态。
- 矩阵现有锚点仍有效：G-CAND-09 `9-konachan-com-only.test.mjs:14,26`；
  G-CAND-94 `88-instance-registration.test.mjs:66,85,94`；G-CAND-65 `60-source-toggle.test.mjs:20,34,48`；
  G-CAND-537 `516-verified-source-joins-orders.test.mjs:26`。新增用例为追加证据。
- 未提交 git；未触碰需求包、冻结原件、旧工程与 `pre-redo-2026-11-03`。

## 5. 残余与分诊建议

- **O-01（已回应）**：本报告 §1 留下红态命令、日志与断言差异。
- **O-03（仍为候选）**：`registry.js` 同时承载来源状态与实例验收，是否拆分由主控按存量重审账分诊；
  本单不擅自改结构。
- **O-04（已解释）**：2848 + 本单 6 条新用例 = 2854；全量 0 fail。
- **O-05/O-06**：不在本单四项阻断内，未改动；仍按一审观察项挂账。

## 6. 最高要求逐条表态（报告末尾）

### 第 1 项 功能完整

不违反。F-01／F-02／F-03 各有红态复现与绿态用例（`88-instance-registration.test.mjs:113,123,133`），
F-04 有 HTTP 级正反例（`88-source-routes-http.test.mjs:64,74`、`60-source-toggle-http.test.mjs:34`）；
全量 0 fail。seq 9/88 的义务段现在都有可运行证据。

### 第 2 项 模块化（四子条 + 20 KB）

不违反。

- **依赖接口不依赖实现**：registry 只新增对 `konachan.js` 导出的 `fixedOriginFor` 的调用；
  source-routes 仍只经 `registry.runVerification/disable/enable/getState/listStates` 导出面。
- **单一职责**：`fixedOriginFor` 只回答「该来源是否有固定目标域」；registry 仍只回答
  「实例输入校验 + 六阶段验收」；未把来源状态或 HTTP 逻辑塞进验收模块。
- **组合优先于继承**：未新增 `extends`；复用为函数导出与既有组合根装配。
- **状态纪律**：未新增全局/模块级可变状态；`fixedOriginFor` 为纯函数。
- **20 KB**：`CODE_COUNT=0`（SCANNED=1473）；新增文件均 < 6 KB。

### 第 3 项 禁止补丁套补丁

不违反。K 的固定域只保留 `KONACHAN_ORIGIN` 一个常量，`fixedOriginFor` 是客户端构造与实例验收
共用的唯一映射；没有覆写层、旁路或兼容分支。认证/原图规则直接在原阶段条件上收紧，未另建后置修补。

### 第 4 项 禁止给不存在的东西加判定

不违反。`fixedOriginFor` 有两个真实调用方（platform-clients、registry）；429 与空列表都是
真实可达输入，失败结果如实返回实际 outcome，不伪造「已拒绝/已取原图」。未新增无调用方公开面。

### 第 5 项 必须留下良好的修改空间

不违反。K 的来源→域名事实从两处收敛为一处；新增行为集中在 registry 的三个条件分支，
改动面小；HTTP 入口回归由独立用例文件承担，不把 HTTP 细节耦合进领域模块。

CLOSING29_REM_R1: F-01 CLOSED / F-02 CLOSED / F-03 CLOSED / F-04 CLOSED
