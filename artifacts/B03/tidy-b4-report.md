# tidy 整改 B4 批执行报告（S3-b KIND 常量收拢，方案 §3.3 方案 a）

- 执行席：r275-b03-exec2（WB国内2 HY4 续办会话）；日期：2026-11-07。
- 方案：`artifacts/B03/tidy-remediation-plan.md` v1.6（§3.3）。
- 开工 HEAD：`aaf9a3b762e199619dba238e039ed76bc0e56f9d`（收工未变）。
- `src/web/artist-panel/SourceButtons.vue`：改前 SHA256 `204d025f0bf4260a84c0e09b9fe3e255f0d3438d6a77386288ee348b86d1bd71`（10550 B）
  → 改后 `ec2a1f41694254fdd17858bdaaf15d6c469cd7871e2901375f7e8c01d2e23244`（10667 B，+117 B）。

## 一、9 处替换逐处（行号为改后实测）

新增定义（:79，紧随既有常量区 `FAULT/IDENTITY/BORDER/DOT`，2 键无第 3 键）：

```js
const KIND = { homepageFault: 'homepage_404', identityPending: 'identity_pending' };
```

| # | 行 | 替换前 | 替换后 |
|---|---|---|---|
| 1 | :82 | `homepage_404: '账号主页/存在性故障',` | `[KIND.homepageFault]: '账号主页/存在性故障',` |
| 2 | :83 | `identity_pending: '账号关联/归属待确认',` | `[KIND.identityPending]: '账号关联/归属待确认',` |
| 3 | :121 | `kinds.includes('homepage_404')` | `kinds.includes(KIND.homepageFault)` |
| 4 | :122 | `kinds.includes('identity_pending')` | `kinds.includes(KIND.identityPending)` |
| 5 | :123 | `isFault ? 'homepage_404' : isIdentity ? 'identity_pending' : null` | `isFault ? KIND.homepageFault : isIdentity ? KIND.identityPending : null`（2 处） |
| 6 | :127 | `kind: isFault ? 'homepage_fault' : isIdentity ? 'identity_pending' : 'normal',` | 仅 `identity_pending` → `KIND.identityPending`；`'homepage_fault'`/`'normal'` 原样 |
| 7 | :144 | `if (item.kind === 'identity_pending') return IDENTITY;` | `if (item.kind === KIND.identityPending) return IDENTITY;` |
| 8 | :150 | `if (item.kind === 'identity_pending') return AB.dark.identityBackground;` | `if (item.kind === KIND.identityPending) return AB.dark.identityBackground;` |

计 :82/:83/:121/:122/:123(×2)/:127/:144/:150 = **9 处字面量替换** + 1 行 KIND 定义；`git diff` 仅此一个文件。

## 二、grep 恰 1 行证据

```
$ grep -n "homepage_404\|identity_pending" src/web/artist-panel/SourceButtons.vue
79:const KIND = { homepageFault: 'homepage_404', identityPending: 'identity_pending' };
hits: 1
```

`homepage_fault` / `normal` 未动（视图模型层事实，不入 KIND）：`:46 act('normal')`、`:128 kind: isFault ? 'homepage_fault' … : 'normal'`、`:144/:150 item.kind === 'homepage_fault'` 均原样。

## 三、项 a / 项 c 零改动自证

- **B4 编辑面**：本批全部编辑仅 `SourceButtons.vue` 一个文件（MultiEdit 单文件 6 次原子替换）；`tests/e2e/` 下拆分 spec（visual/interaction）与 smoke 在 B4 期间零触碰（工作区 git 状态与 B3 收工时一致，B4 未新增任何 tests/e2e 改动）。
- **项 a 内容仍在**：visual spec 色值/尺寸字面量 grep 计 15 处、interaction 1 处（`rgb(`/`#A54438`/`#66509B`/`2px`/`6px`），逐字未改（Q14：保留为独立判据）。
- **项 c 内容仍在**：`human-actions.js:19/:34`（`hideButton: true/false` 双产出）+ `human-actions.test.js:30`（`assert.equal(d.hideButton, true)`），逐字未改（Q14：分层事实）。

## 四、验收结果（§3.3）

| 项 | 结果 |
|---|---|
| grep 恰 1 行 | ✅ :79（KIND 定义行），见 §二 |
| vite build | exit 0（`b4-build.log`） |
| node --test | **276 pass / 0 fail**（`b4-node.log`） |
| e2e buttons 两份 | **20 passed**（`b4-buttons.log`，PowerShell 原生环境） |
| e2e smoke | **1 passed**（`b4-smoke.log`） |
| verify×3 + readers | PASS V1–V7 / PASS SCHEDULE（55 项 / 1120 条）/ PASS BATCH-TABLE B03 / **PASS ZERO-READER keys=308** |
| 授权面 | 本批 diff 仅 `SourceButtons.vue`（工作区其余 M/D 为 B1—B3 已验收既有改动，本批零触碰）；零新文件、零新分区、零跨层 import |
| seq 覆盖 | `ledger/`、`artifacts/B03/fill.json`、验收矩阵零改动（git status 无对应条目） |

## 五、五项最高要求逐条表态

1. **功能完整：不违反。** 纯字面量→常量引用的等值替换（右值逐字相同），276/20/1 与 verify×4 全绿、计数零变化；TYPE_LABEL 计算键语义不变；seq 覆盖零变动。
2. **模块化：不违反。** KIND 收拢在组件 `<script>` 内部常量区，与既有 FAULT/IDENTITY 同层同处；零新文件、零跨层 import、依赖方向零变化。
3. **禁止补丁套补丁：不违反。** `'homepage_404'`/`'identity_pending'` 从 9 处散落收敛为 1 处权威定义——是消除重复表示本身，非加旁路；`homepage_fault`/`normal` 按裁定不入 KIND，避免把视图模型层事实混入同一表示。
4. **禁止给不存在的东西加判定：不违反。** KIND 只有 2 个有真实消费者的键（9 处引用即消费者），无第 3 键、无预留位、无新校验面。
5. **良好修改空间：不违反。** 单文件 1 行定义 + 9 处引用替换；后续增改 kind 值只动 KIND 一行；TYPE_LABEL 计算键写法使映射表与 KIND 保持同一表示。

## 六、留痕

- 日志：`artifacts/B03/b4-build.log`、`b4-node.log`、`b4-buttons.log`、`b4-smoke.log`（UTF-8 无 BOM / LF；*.log 不入库）。
- 收工 git：HEAD `aaf9a3b7…` 未变；tracked M×16 + D×4（B1—B4 累计，本批仅 +SourceButtons.vue 一项）；untracked×34（10 份拆分文件、proof.js、tidy-evidence.md、readers.md、tools/verify-readers.mjs、b2—b4 日志、三批报告及既有 tidy 轮产物）。
