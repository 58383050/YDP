# CLOSING-29 一审 r1（B01 1 行 + B02 18 行）

- 审核对象：`artifacts/closing-29/exec-report.md`、`artifacts/closing-29/dispatch-exec.md`、`artifacts/acceptance-final/gap-scan-report.md`
- 审核日期：2026-12-07
- 审核范围：B01 的 1 行（536）与 B02 的 18 行（9、49、60、76、88、90、92、93、94、95、96、97、98、99、100、101、1087、1088），另核 1086 的账目同步
- 结论：**FAIL**（门禁全绿，但 seq 9/88 存在可复现的功能缺口）

## 1. 审核方法

1. 逐行读取 19 行在 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 中的原文义务、实现坐标、证据与状态，并回原件 `ledger/rules.jsonl` 核对规则原文（G-CAND-09/54/65/82/94/96/98/99/100/101/102/103/104/105/106/107/108/109/110/557）。
2. 读取 `src/` 与 `tests/` 中对应的 20 个 seq 前缀用例，核对测试是否真正断言义务段，而不是只断言锚点存在。
3. 独立复跑定向用例、全量串行测试、体积检查、四支校验器与需求包核查。
4. 对 seq 88 的六阶段验收流水线做额外反例复现（K 作为自定义实例、429 认证响应、空作品列表），命令与输出见 §4。

## 2. 账目同步（通过）

| 项目 | 实际结果 |
| --- | --- |
| 矩阵行数 | 555 行 = 536 G-CAND + 19 后发；10 列；状态分布 447 已实现 / 102 未实现 / 6 不涉及 |
| 本单变更 | 恰好 19 行由未实现/待依赖改为已实现（428→447、121→102），无越界改写 |
| B01 `fill.json` | 536：`未实现` → `已实现`，loc/ev 与矩阵一致 |
| B02 `fill.json` | 18 行缺口 + 1086 共 19 行改为 `已实现`；`node tools/verify-batch-table.mjs B02` 末行 `PASS BATCH-TABLE B02`（46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖） |
| `rule-table.md` | 由 fill 再生，B01/B02 两载体分布一致 |
| 锚点 | 19 行 loc/ev 的 `path:line` 均落在现存文件行号内；抽查 `pending-queue.js:8-78`、`detail-queue.js:11-129`、`cache.js:68`、`registry.js:95` 等均有效 |

## 3. 门禁复核（通过）

| 命令 | 实际输出 |
| --- | --- |
| 定向 20 个 seq 用例（`node --test --test-concurrency=1 ...`） | `tests 39 / pass 39 / fail 0 / skipped 0`，exit 0 |
| 全量 `node --test --test-concurrency=1` | `tests 2848 / pass 2847 / fail 0 / cancelled 0 / skipped 1 / todo 0`，duration 857,683.95 ms |
| 代码文件体积（`src/`、`tests/`，>20000 B） | `COUNT=0` |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01`（1 已实现 / 8 未实现 / 1 不涉及） |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（46 / 18 / 4 / 7） |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=2012` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（files=102、G=536、nonG=572、old_implementation_payloads=0） |

说明：全量复跑计数为 2848/2847，与执行报告写的 2849/2848 相差 1 个用例；两次均 `fail 0`，门禁结论不变，但报告中的精确计数不可逐字复现（见 §5 O-04）。

## 4. 阻断问题（FAIL 依据）

### F-01（P0，seq 9 + seq 88）K 可被注册为任意域名的自定义实例，形成第二个 K 目标权威

规则原文：

- `G-CAND-09`（seq 9）：「新版K（Konachan）来源目标仅使用konachan.com，不提供konachan.net安全域名作为自动或手动备用/辅助站点来源。」
- `G-CAND-94`（seq 88）：「允许用户主动添加……Booru 站点实例域名……验证通过后才能作为正式可用来源；未通过不得显示为已支持或默认开启。」

实现事实：

- `src/server/platform/adapters/registry.js:95` 只拒绝 `baseOrder('image')`（P/Y/D），不拒绝内置 K；`runVerification` 接受任意 `source` 字符串（正则仅限制字符集）。
- `src/server/platform/source-routes.js:39` 将 `body.source` / `body.origin` 原样转发给 `registry.runVerification`，即 `POST /api/sources/instances` 可提交 `source: "K"`。
- `src/server/platform/adapters/konachan.js:10` 与 `src/server/wiring/platform-clients.js:14` 将 K 客户端 origin 固定为 `https://konachan.com`，但注册流程可把 `source_adapter(K).target_domain` 写成任意 origin。

独立复现（本地 Booru 服务，`source: "K"`）：

```text
K_AS_CUSTOM {"passed":true,"state":"active","target":"http://127.0.0.1:5074","originOfK":"https://konachan.com","isActiveK":true}
```

判定：K 的 `target_domain` 与 `originOf('K')` 成为两个不一致的事实；`GET /api/sources` 会显示注册的任意域名，违反 seq 9「K 目标仅 konachan.com」与最高要求第 3、5 项（同一规则/同一事实只能有一个权威表示）。现有 `tests/unit/platform/9-konachan-com-only.test.mjs` 只断言 `originOf('K')` 与 `src/` 无 `.net`，未覆盖注册入口；`tests/integration/platform/88-instance-registration.test.mjs` 只测 P 作为基础源被拒，未测 K。

### F-02（P0，seq 88）认证阶段把 429 当作「认证已拒绝」，未验证认证权限即置 active

规则原文（`G-CAND-94`）：「实例级合法访问、实际协议兼容性、身份/账号隔离、认证权限、原图获取、作品/画师信息及抓取下载全流程验证，验证通过后才能作为正式可用来源。」

实现事实：`src/server/platform/adapters/registry.js:129` 将 `http_429` 与 401/403 一并视为认证阶段通过：

```js
if (outcome !== 'http_401' && outcome !== 'http_403' && outcome !== 'http_429') {
  return { ... failedStage: STAGES.auth, ... };
}
```

429 只证明请求被限流，不能证明「无效凭据被拒绝」。独立复现（无效登录返回 429、其余端点正常）：

```text
AUTH_429 {"passed":true,"failedStage":null,"failed":[{"stage":"protocol_compat","outcome":"ok"},{"stage":"identity_isolation","outcome":"ok"},{"stage":"auth","outcome":"ok"},{"stage":"original_image","outcome":"ok"},{"stage":"full_pipeline","outcome":"ok"}],"state":"active"}
```

判定：认证权限未真正验证即被标记 `auth: ok` 并 active，违反 `G-CAND-94` 与最高要求第 4 项（不得给不存在的事实加判定）。`tests/integration/platform/88-instance-registration.test.mjs:97` 只覆盖 `rejectInvalidLogin: false`（200）这一反例，未覆盖 429。

### F-03（P0，seq 88）空作品列表跳过原图获取阶段但仍标记通过并置 active

规则原文（`G-CAND-94`）：「……原图获取……验证通过后才能作为正式可用来源；未通过不得显示为已支持或默认开启。」

实现事实：`src/server/platform/adapters/registry.js:134` 仅在 `list.length > 0` 时检查 `file_url` 并取原图字节；列表为空时直接落到 `mark(failed, STAGES.originalImage, 'ok')`，未做任何原图获取。独立复现（无效登录 403、作品列表为空）：

```text
EMPTY_POSTS_403 {"passed":true,"failedStage":null,"failed":[{"stage":"protocol_compat","outcome":"ok"},{"stage":"identity_isolation","outcome":"ok"},{"stage":"auth","outcome":"ok"},{"stage":"original_image","outcome":"ok"},{"stage":"full_pipeline","outcome":"ok"}],"state":"active","domain":"http://127.0.0.1:3381"}
```

判定：一个没有任何作品、从未取过原图的实例被标为 `original_image: ok` 并 active；「原图获取」阶段实际未执行。违反 `G-CAND-94` 与最高要求第 1、4 项。`tests/integration/platform/88-instance-registration.test.mjs:98` 只覆盖「有作品但缺 `file_url`」，未覆盖空列表。

## 5. 非阻断观察

- **O-01（流程，P2）**：执行报告 §2 只有绿态用例名与结果，没有「用例（红）→ 实现（绿）」的红态复现记录。AGENTS.md「测试先行」要求审核核「红态可复现」；本单新增模块若不存在，测试会在 import 处失败，但报告未留红态输出。
- **O-02（入口覆盖，P2）**：seq 60/88 的用户入口 `POST /api/sources/:source/disable|enable` 与 `POST /api/sources/instances` 没有 HTTP 级用例；`60-source-toggle.test.mjs` 与 `88-instance-registration.test.mjs` 都直接调用 `registry`。F-01 正是通过未测的 `POST /api/sources/instances` 可达。
- **O-03（单一职责候选，P2）**：`src/server/platform/adapters/registry.js` 同时承载「来源状态 enable/disable」与「实例输入校验/六阶段验收」两组输出。`60-source-toggle.test.mjs` 只测前者、`88-instance-registration.test.mjs` 只测后者；移走任一组，另一组仍工作，未满足「移走该问题则全部输出一起失效」的共灭判据。建议主控按存量重审账登记，决定是否按功能边界拆为来源状态与实例验收两个模块。
- **O-04（计数可复现性，P3）**：全量复跑 `tests 2848 / pass 2847`，报告写 `2849 / 2848`；两次 `fail 0`，但精确计数差 1，需执行席说明是否有一个条件注册用例。
- **O-05（seq 88 义务段，P2）**：`full_pipeline` 阶段只检查 `/artist.json` 与 `/tag.json`，未走适配器 `fetchPosts` 或正式下载落盘链；规则原文的「抓取下载全流程验证」目前只有端点级证据，建议补一条真实适配器/下载链的联合用例，或明确该段的验收边界。
- **O-06（seq 94 可观测性，P3）**：规则原文要求「等待中的前台高清预览与正式下载要有可观测的队列状态和进度」；当前端口池无等待队列读面，下载面板只有 `waiting` 卡片态。该段未在 19 行证据中单独取证。

## 6. 逐行判定

| seq | 账目/用例 | 功能判定 | 说明 |
| ---: | --- | --- | --- |
| 536 | 已实现；3/3 pass | 通过 | 五字段、重复编号、追加 resolve、HTTP 面均有证据 |
| 9 | 已实现；2/2 pass | **不通过** | 固定 origin 成立，但 F-01 的 K 注册入口可写入第二个目标域 |
| 49 | 已实现；2/2 pass | 通过 | 真实会话换线、403 停线、不额外探测 |
| 60 | 已实现；3/3 pass | 通过（入口覆盖见 O-02） | 单源关闭/启用、基础源拒绝、枚举过滤 |
| 76 | 已实现；3/3 pass | 通过 | 默认序 P>Y>D、Y>D>P，子序列校验、只含 active |
| 88 | 已实现；3/3 pass | **不通过** | F-01/F-02/F-03：K 注册、429 认证、空列表原图阶段 |
| 90 | 已实现；2/2 pass | 通过 | 缓存先行、逐账号核验、同轮去重、仅启动编排调用 |
| 92 | 已实现；1/1 pass | 通过 | 四类消费方 + 详情 8 口；4 备口由 switchPort 上限保证 |
| 93 | 已实现；1/1 pass | 通过 | 同池实例、每口 3 槽合计 |
| 94 | 已实现；2/2 pass | 通过（可观测性见 O-06） | preview 优先、download 公平晋升、已开始不中断 |
| 95 | 已实现；3/3 pass | 通过 | 当前详情先于后台、8 口、429/403 停 |
| 96 | 已实现；2/2 pass | 通过 | 不调用 acquire/run、候选仍 8 口且账号过滤 |
| 97 | 已实现；1/1 pass | 通过 | 受控并行 2、已开始不取消 |
| 98 | 已实现；1/1 pass | 通过 | 严格 LIFO、无年龄晋升 |
| 99 | 已实现；2/2 pass | 通过 | 只入实际打开页、重复打开复用、预取不入队 |
| 100 | 已实现；1/1 pass | 通过 | clear 清等待项与在途跟踪、新进程不重建 |
| 101 | 已实现；1/1 pass | 通过 | 24h TTL、到期重取、不影响正式原图/封面 |
| 1086 | 已实现；2/2 pass | 通过 | 从成功写入起算、命中不续期、替换重置 |
| 1087 | 已实现；2/2 pass | 通过 | 退出丢在途字节、leave 不清缓存 |
| 1088 | 已实现；2/2 pass | 通过 | 作用域/版本失效、失败不入缓存 |

## 7. 结论

账目同步、19 行用例覆盖、体积门禁、四支校验器、需求包核查与全量 0 fail 均成立；但 seq 9/88 存在三个可复现的功能缺口（F-01/F-02/F-03），其中任一都足以否定「本批负责的每条规则都落地且有可运行证据」。因此本单不能判 PASS。

建议整改顺序：

1. 在 `registry.runVerification` 拒绝内置源（至少 K；建议按 `source_adapter` 种子/内置清单统一判定），或在注册入口强制 K 的 origin 只能为 `KONACHAN_ORIGIN`；补 K 注册反例用例。
2. 认证阶段移除 `http_429` 的通过分支；429 只登记冷却/重试，不得作为认证已拒绝的证据；补 429 反例用例。
3. 空作品列表不得跳过原图阶段；应返回 `original_image` 失败或明确「无可验证作品」并拒绝 active；补空列表反例用例。
4. 补 `POST /api/sources/...` 的 HTTP 级用例，使 F-01 的入口面有回归保护。
5. 对 O-01/O-03/O-04 由主控分诊：红态证据、registry 单一职责候选、全量计数差异。

CLOSING29_FIRST_R1: FAIL
