# B03 · AGENTS.md 精简后的校验工具适配报告

**日期**: 2026-12-19；契约复验收口。

**范围**: 仅校验工具、工具测试及本报告；不改 `src/`、业务测试、共享验收矩阵、`dist/`、运行/生产数据；不提交、不启动服务、不派子任务。

**结论**: 适配已落地并通过定向回归；真实候选未交付，未切换共享矩阵，结构校验不冒充语义审核。

## 1. 实际交付

| 文件 | 实际交付 |
|---|---|
| `tools/lib/highest.mjs` | 默认从现行 `AGENTS.md` 动态抽取 11 行最高要求；显式 `source: 'history'` 只读归档并校验 SHA256；`dispatchHead()` 只用现行头。关键位置：`tools/lib/highest.mjs:12`、`:30`、`:45`。 |
| `tools/check-dispatch.mjs` | 默认只认现行五项头；新增 `--history [--strict]` 历史复验，输出“仅比对旧派单五项头，不激活旧流程、不用于新派单”；禁止 `--history` 与生成入口同用；保留 `--strict` 范围三判与改法词检查。关键位置：`tools/check-dispatch.mjs:32`、`:38`、`:103`。 |
| `tools/lib/scope.mjs` | 保留单批判定、跨批拒绝、只读与仓库外保护；新增显式多批 `BATCH=B03,B04`，校验真实批次、真实 seq 锚点、路径归属及批准关联；`emitScope`/`deriveSeq` 支持多批。关键位置：`tools/lib/scope.mjs:85`、`:168`、`:315`、`:380`。 |
| `tools/lib/csv.mjs` | 新增可复用 CSV 解析器：BOM、带引号字段、字段内逗号/换行、双引号转义、CRLF，集中返回结构错误。关键位置：`tools/lib/csv.mjs:3`、`:86`。 |
| `tools/lib/effective-acceptance.mjs` | 新增有效矩阵结构校验核心：列契约、来源类别/处置、19 历史后发、1120 原始规则账、引用与替换去向、孤立条款检查，输出 E0–E8 与统计；明确只做结构校验。关键位置：`tools/lib/effective-acceptance.mjs:9`、`:100`。 |
| `tools/verify-effective-acceptance.mjs` | 新增独立矩阵校验 CLI；支持 `--effective`/`--coverage`/`--ledger`；缺参 2、结构失败 1，PASS 明确非语义审核。 |
| `tools/verify-schedule.mjs` | 保留 S1–S5 与历史 S6；默认模式明确“历史过渡，旧 555 行仅历史 S6，未验证有效矩阵”；候选模式保留 S1–S5、SKIP 旧 S6、执行 E0–E8。关键位置：`tools/verify-schedule.mjs:21`、`:121`、`:152`。 |
| `tests/tools/highest-history.test.mjs` | 5 例：现行 11 行抽取、历史归档 SHA/内容、旧头默认 FAIL、`--history` 复验、现行头不因 `--history` 放行、禁止历史模式生成新头、strict 改法词与引用区豁免。 |
| `tests/tools/scope-multibatch.test.mjs` | 10 例：合法多批、真实跨批、未声明批次/seq、单批锚点冒充、旧单批回归、只读保护、列表非法格式、emit/parse/derive、九份历史批准记录、多批批准关联。 |
| `tests/tools/verify-effective-acceptance.test.mjs` | 10 例：带引号/多行/BOM CSV、完整合成样本、CLI 输出、缺失/重复/坏引用/空状态/坏处置、全部覆盖/重复/元数据约束、19 后发缺失、孤立条款、缺列、旧 555 行矩阵 FAIL、合并表头与 `seq:` 兼容。 |
| `tests/tools/verify-schedule.test.mjs` | 3 例：默认历史过渡 S1–S6、候选模式合成样本 PASS、候选模式缺失覆盖与旧 555 行矩阵 FAIL。 |
| `tests/tools/helpers/effective-fixture.mjs` | 基于真实 `ledger/rules.jsonl` 1120 条与 19 历史后发生成合成有效矩阵/覆盖账，含多条款拆分、引号/逗号/多行、重复、非验收元数据、全部覆盖与最新裁决行。 |
| 本报告 | 记录交付、机读格式、CLI、负例、实测、未决边界及最终切换步骤。 |

**调用方核对**：`tools/mk-review-dispatch.mjs` 仍用 `requiredLines()`、`dispatchHead()`、`judgeScope()`、`parseScope()` 默认导出；`tests/tools/scope-gate.test.mjs` 24 个单批用例保持通过。无其他需同步改动的工具调用方。

## 2. 新机读格式与 CLI

### 2.1 五项头与历史复验

现行新派单只接受 `AGENTS.md` 当前「最高要求」段的 11 行原文。历史复验必须显式指定，且只读取归档旧原文：

- 归档路径：`artifacts/B03/circle-y123-20261218/AGENTS-history-before-cleanup-20261219.md`
- 固定 SHA256：`ea7b3767d2705489fe5096954dabd7de558f8844d2e7e817b4d42bc3e46dd83f`

```powershell
node tools/check-dispatch.mjs --emit
node tools/check-dispatch.mjs --strict <新派单.md>
node tools/check-dispatch.mjs --history <旧派单.md>
node tools/check-dispatch.mjs --history --strict <旧派单.md>
```

约束：

- 默认模式只比对现行头；旧头默认 FAIL。
- `--history` 只比对归档旧原文的五项头；`--strict` 下仍执行范围块三判与改法词扫描。
- `--history` 与 `--emit`/`--scope-emit` 同用直接退出 2，不能生成新派单头或范围块。
- 旧归档全文仅用于历史复验，不解析、不激活其中的旧工作流。

### 2.2 多批次范围块

机读格式保持 `BATCH=`／`SEQ=`／`MUTATE=` 三行，`BATCH` 可为显式逗号列表：

```text
BATCH=B03,B04
SEQ=84,1105,675-689
MUTATE=src/a/**,src/b/**,tools/lib/**
```

规则：

- `BATCH` 仅接受 `B<NN>` 的显式逗号列表；拒绝空项、重复、通配、区间和未出现在 `ledger/BATCH_PLAN.csv` 的批次。
- `SEQ` 仍按 `ledger/BATCH_PLAN.csv` 校验真实归属，所有 seq 必须属于声明批次。
- 多批次时，每个声明批次都必须有本批真实 seq 锚点，不能用单批 seq 冒充多批全范围；单批原有行为不变。
- `src/` 路径由测试引用反推 seq 再归属批次；路径实际归属批次必须全部落在声明批次内，未声明批次或跨批越权均 FAIL。
- `artifacts/B<NN>/` 仍按目录名归属批次，目录名必须是真实批次且已声明。
- `_intake/**`、`sources/frozen/**` 只读分区无条件拒绝。
- 无法推导归属的新文件/共享路径，必须由 `APPROVAL=<记录路径>` 提供精确路径授权：批准记录的 `BATCH` 必须是声明批次子集；多批时批准记录必须有非空 `SEQ` 且其 seq 包含在范围 `SEQ` 内；`MUTATE` 必须精确包含该路径。九份既有历史批准记录仍可核。

CLI：

```powershell
node tools/check-dispatch.mjs --scope-emit --batch B03,B04 --mutate "src/a/**,src/b/**"
node tools/check-dispatch.mjs --scope-emit --batch B03,B04 --seq 84,1105 --mutate "src/a/**,src/b/**"
```

### 2.3 有效验收矩阵与来源覆盖账

`effective-acceptance.csv` 约定 13 列（同时兼容合并表头 `规则ID/原始出处`，映射到 `规则ID` 与 `原始出处`）：

```text
验收条款ID,原始规则序号,规则ID,原始出处,需求模块,有效验收要求,后发裁决依据,验收计划,新工程实现位置,实际证据,历史验收状态,状态,当前阶段
```

`source-coverage.csv` 约定 6 列：

```text
来源ID,来源类别,处置,有效条款ID,替代条款ID,说明
```

枚举与引用：

- `来源类别`: `原始1120`、`历史后发`、`最新裁决`。
- `处置`: `映射`、`重复`、`非验收元数据`、`全部覆盖`。
- 原始规则账来源 ID 可为数字或 `seq:N`；两者都折叠前导零后按同一 seq 校验，前导零重复不能绕过唯一性。
- `原始规则序号` 可为单个 seq、范围（如 `3-5`）、`新增`、19 个历史后发 ID，或已在 `source-coverage.csv` 登记的“最新裁决”来源 ID。
- 19 个历史后发固定为 `SUP-01`…`SUP-15`、`REQ-D019-1`…`REQ-D019-4`。

结构检查 E0–E8：

| 检查 | 内容 |
|---|---|
| E0 | 真实 `ledger/rules.jsonl` 为 1120 条唯一 seq（1..1120）。 |
| E1 | 有效矩阵 CSV 解析无错、表头完整且无重复、字段数一致。 |
| E2 | 条款 ID 唯一、有效矩阵非空、独立 `状态` 与必填字段非空。 |
| E3 | 原始规则序号必须有有效引用；seq 存在；非数字引用仅限 `新增`、19 历史后发、覆盖账登记来源 ID。 |
| E4 | 来源覆盖 CSV 解析/表头/字段数正确，来源 ID 唯一，来源类别与处置合法，原始/历史来源类别一致。 |
| E5 | 1120 条原始 seq 全部在覆盖账出现。 |
| E6 | 19 项历史后发全部在覆盖账出现。 |
| E7 | 覆盖账的有效/替代条款 ID 均存在，且有效矩阵不存在未被覆盖账引用的孤立条款。 |
| E8 | `映射` 须有有效条款 ID；`重复` 须恰好一个有效条款 ID 且有说明；`非验收元数据` 不得挂有效/替代条款 ID 且有原因；`全部覆盖` 不得保留旧有效条款 ID 且须有替代条款 ID。 |

CLI：

```powershell
node tools/verify-effective-acceptance.mjs --effective <effective-acceptance.csv> --coverage <source-coverage.csv>
node tools/verify-effective-acceptance.mjs --effective <effective-acceptance.csv> --coverage <source-coverage.csv> --ledger <rules.jsonl>
node tools/verify-schedule.mjs
node tools/verify-schedule.mjs --effective <effective-acceptance.csv> --coverage <source-coverage.csv>
```

说明：

- `verify-effective-acceptance.mjs` 缺参退出 2，读取/结构失败退出 1，PASS 末行明确写“仅结构校验，不代表语义审核或验收通过”。
- `verify-schedule.mjs` 默认模式输出 `MODE 历史过渡`，保留 S1–S5 与历史 S6，末行明确“历史过渡模式，未验证有效矩阵”。
- `verify-schedule.mjs` 候选模式保留 S1–S5，明确 `SKIP S6 后发需求对应（历史过渡）`，执行 E0–E8；末行写“候选模式 + 有效矩阵结构校验通过，非语义审核”。
- 仅给 `--effective` 或仅给 `--coverage` 时退出 2。

## 3. 负例与回归覆盖

新增/保留定向测试共 52 例，全部通过：

- `tests/tools/highest-history.test.mjs`：5 例，覆盖现行头动态 11 行、历史 SHA/旧原文、旧头默认 FAIL、`--history` 正例、现行头在 `--history` 下 FAIL、禁止历史模式生成新派单、strict 改法词及引用区豁免。
- `tests/tools/scope-gate.test.mjs`：24 例既有单批回归，覆盖原单批批准、跨批拒绝、无用例引用路径、公共面、只读区、裸通配、`..`/大小写/越界等。
- `tests/tools/scope-multibatch.test.mjs`：10 例，覆盖多批合法路径与真实跨批、未声明批次/seq、单批 seq 锚点冒充、旧单批回归、只读保护、非法 BATCH 列表、多批 emit/parse/derive、九份历史批准记录及多批批准关联。
- `tests/tools/verify-effective-acceptance.test.mjs`：10 例，覆盖带引号/逗号/多行/BOM CSV、完整合成样本、CLI 明确仅结构校验、缺失覆盖、来源/条款重复（含前导零 `seq:02`）、空矩阵、空状态、空序号、坏引用、坏类别/处置、全部覆盖/重复/非验收元数据约束、19 后发缺失、孤立条款、缺列、旧 555 行矩阵不能冒充新矩阵、合并表头与 `seq:` 兼容。
- `tests/tools/verify-schedule.test.mjs`：3 例，覆盖默认历史过渡模式、候选模式合成样本 PASS、候选模式缺失覆盖及旧 555 行矩阵 FAIL。

## 4. 实测命令与结果

### 4.1 定向工具测试

命令：

```powershell
node --test tests/tools/highest-history.test.mjs tests/tools/scope-gate.test.mjs tests/tools/scope-multibatch.test.mjs tests/tools/verify-effective-acceptance.test.mjs tests/tools/verify-schedule.test.mjs
```

结果：`tests 52 / pass 52 / fail 0`，退出码 `0`。

### 4.2 派单头与范围

| 命令 | 退出码 | 实际输出摘要 |
|---|---|---|
| `node tools/check-dispatch.mjs --strict artifacts/B03/circle-y123-20261218/dispatch-group-agents-validator-alignment.md` | `0` | `PASS ... five-lines=11`；`PASS ... scope BATCH=B03 SEQ= MUTATE=8 条`；`PASS ... method-words=0` |
| `node tools/check-dispatch.mjs artifacts/B03/circle-y123-20261218/dispatch-group-full-grill-acceptance-rebuild.md` | `1` | `FAIL ... missing 8/11`（旧头默认不通过） |
| `node tools/check-dispatch.mjs --history --strict artifacts/B03/circle-y123-20261218/dispatch-group-full-grill-acceptance-rebuild.md` | `0` | `MODE 历史复验（...仅比对旧派单五项头，不激活旧流程、不用于新派单）`；五项、范围、`method-words=0` 均 PASS |

### 4.3 有效矩阵与排期入口

| 命令 | 退出码 | 实际输出摘要 |
|---|---|---|
| `node tools/verify-schedule.mjs` | `0` | `MODE 历史过渡（旧 555 行矩阵仅作历史 S6；未验证有效矩阵，不宣称新矩阵通过）`；S1–S6 PASS；末行 `PASS SCHEDULE（55 项 / 1120 条 / 历史后发 19；历史过渡模式，未验证有效矩阵）` |
| `node tools/verify-effective-acceptance.mjs --effective <合成样本>/effective-acceptance.csv --coverage <合成样本>/source-coverage.csv` | `0` | E0–E8 全 PASS；统计 `有效条款 1139 / 来源覆盖 1140 行 / 原始 1120/1120 / 历史后发 19/19 / 最新裁决 1 行`；末行 `PASS EFFECTIVE-ACCEPTANCE（仅结构校验，不代表语义审核或验收通过）` |
| `node tools/verify-schedule.mjs --effective <合成样本>/effective-acceptance.csv --coverage <合成样本>/source-coverage.csv` | `0` | S1–S5 PASS；`SKIP S6 后发需求对应（历史过渡）`；E0–E8 PASS；末行 `PASS SCHEDULE（55 项 / 1120 条；候选模式 + 有效矩阵结构校验通过，非语义审核）` |
| `node tools/verify-effective-acceptance.mjs --effective artifacts/acceptance/G_需求到新实现_验收矩阵.csv --coverage artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `1` | E1–E8 FAIL；明确提示缺新列；末行 `FAIL EFFECTIVE-ACCEPTANCE（8 项；仅结构校验）` |
| `node tools/verify-schedule.mjs --effective artifacts/acceptance/G_需求到新实现_验收矩阵.csv --coverage artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `1` | S1–S5 PASS、SKIP 历史 S6、E1–E8 FAIL；末行 `FAIL SCHEDULE（8 项）` |

合成样本仅写入系统临时目录，未写入共享验收矩阵或仓库；真实 `ledger/rules.jsonl` 只读加载，确认 1120 条唯一 seq。

### 4.4 既有校验器、体积与空白

| 命令/检查 | 退出码/结果 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `0`；`PASS V1–V7` |
| `node tools/verify-batch-table.mjs B03` | `0`；`PASS BATCH-TABLE B03` |
| 本轮 12 个工具/测试文件体积扫描 | `OVER=0`；最大 `tools/lib/scope.mjs` 为 17127 字节，均 `< 20000` |
| 本轮文件尾随空白与文件末尾换行扫描 | `WHITESPACE=0` |
| `git diff --check -- tools/check-dispatch.mjs tools/lib/highest.mjs tools/lib/scope.mjs tools/verify-schedule.mjs` | `0`；无输出 |

## 5. 九份历史批准记录兼容

以下记录均通过 `judgeScope(scope, [{ ...scope, record }])`：`problems=0` 且 `usedApprovals>0`：

1. `artifacts/B10/m3/shared-routes-change-declaration.md`
2. `artifacts/B02/refresh-account-uid/shared-login-change-declaration.md`
3. `artifacts/B10/m3/shared-login-change-declaration.md`
4. `artifacts/B10/m3/exit-chain-remediation-declaration.md`
5. `artifacts/B10/m3/ui-change-declaration.md`
6. `artifacts/B10/m3/settings-remediation-declaration.md`
7. `artifacts/B10/m3/settings-commit-boundary-declaration.md`
8. `artifacts/B10/m3/baseline-sse-declaration.md`
9. `artifacts/B10/m3/baseline-name-event-declaration.md`

同时验证了多批范围下批准记录须与声明批次、真实 seq 及精确 MUTATE 路径关联；缺失 seq、未声明批次均会 FAIL。

## 6. 尚未交付的 schema 边界与未决

1. **真实候选矩阵未交付**：`dispatch-group-full-grill-acceptance-rebuild.md` 约定的真实 `effective-acceptance.csv` 与 `source-coverage.csv` 尚未落盘；共享 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 未覆盖、未切换。当前工具只对合成样本和真实原始规则账验证通过，不能据此宣称新矩阵已覆盖 1120/1120 或 19/19 历史后发。
2. **仅结构校验**：E0–E8 检查列/ID/状态/枚举/覆盖/引用/处置约束，不读取或判断中文业务语义，不核“有效要求是否忠实原文/裁决”、不核“实际证据是否真实运行”、不核“实现位置是否完整”。结构 PASS 不能代替 Group/主控独立语义审核与运行验收。
3. **最新裁决清单无独立机读权威账**：当前校验能保证覆盖账中的 `最新裁决` 行格式合法、来源 ID 唯一、有效矩阵引用已在覆盖账登记；但无法独立证明 `pending-user-requirements-20261219.md` 的当前 16 项裁决、21 组维护项目和最新命名要求全部被覆盖。该完整性须在最终候选语义审核时按用户裁决逐项核对，不能猜测规则或把“最新裁决”泛化为任意放行。
4. **显式 schema 契约**：列名、来源类别和处置枚举是本次基于重建派单文字落下的机读契约，不是对未交付候选的既定事实。最终候选如使用不同列名/同义枚举，须显式映射或经主控确认后更新本契约，不得静默改写或靠猜测兼容。
5. **默认 `verify-schedule.mjs` 仍属历史过渡**：其 S6 只核对旧 555 行矩阵与 `SCHEDULE.md` 的历史对应关系，输出已明确标注，不得引用为有效矩阵通过。候选模式按约定跳过旧 S6，由 E6 覆盖 19 历史后发；正式切换前仍需保留旧矩阵历史复验路径。
6. **本轮未做**：未提交、未推送、未启动服务、未运行全仓业务测试、未修改共享矩阵或产品代码。

## 7. 候选矩阵最终切换步骤

1. 接收独立任务交付的真实 `effective-acceptance.csv` 与 `source-coverage.csv`；先只读保存/核对路径、版本与统计，不覆盖共享矩阵。
2. 执行：
   ```powershell
   node tools/verify-effective-acceptance.mjs --effective <候选>/effective-acceptance.csv --coverage <候选>/source-coverage.csv
   ```
   要求退出码 0 且 E0–E8 全 PASS；记录实际输出、条款数、覆盖行数、1120/1120、19/19、最新裁决行数和各处置统计。
3. 再执行：
   ```powershell
   node tools/verify-schedule.mjs --effective <候选>/effective-acceptance.csv --coverage <候选>/source-coverage.csv
   ```
   要求退出码 0 且 S1–S5、E0–E8 全 PASS，确认输出明确 `SKIP S6` 历史旧判据；不得把默认历史过渡模式的结果当作候选通过。
4. Group/主控按原始规则、全部后发裁决与 `pending-user-requirements-20261219.md` 独立语义审核：逐源核对 1120/1120、19 后发、最新裁决/21 组维护项/命名要求、条件/负例/例外、处置理由、无已撤销行为、位置与证据真实。结构 PASS 不替代此步。
5. 主控确认后按授权切换共享矩阵及 `AGENTS.md`/`SCHEDULE.md`/台账；保留旧 555 行历史复验入口与旧 S6 模式，更新正式命令和证据路径，避免双权威账。
6. 切换后复跑工具测试与真实候选校验，记录实际命令、退出码、输出和 diff/体积检查；仅在授权范围内选择性提交，禁止夹带无关改动。

## 8. 结论

- 现行头动态抽取、历史显式复验、旧头默认拒绝、strict 改法词保留均已实现并验证。
- 单批兼容与多批显式范围校验、真实批次/seq/路径归属、只读保护、批准记录关联均已实现并验证；九份历史批准记录仍可核。
- 有效矩阵结构校验入口与默认历史过渡标识已实现；合成完整样本 PASS，旧 555 行矩阵 FAIL，未覆盖共享矩阵、未伪造新矩阵通过。
- 剩余事项仅是按真实候选交付执行第 7 节复验、语义审核与主控切换；本报告不声称尚未交付的候选矩阵已通过。
