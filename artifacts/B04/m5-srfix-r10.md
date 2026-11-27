# B04 M5 整改 r10 — 二审 r5 FAIL/1（R5-B01：m5-env 转导 seedAccount 无真实消费者）

判据 = 项目最高要求（五项）：功能完整（可运行证据）/ 模块化（单文件 ≤20 KB）/ 禁止补丁套补丁 / 禁止给不存在的东西加判定校验 / 必须留下良好的修改空间。

## 一、R5-B01 现状

二审 r5 唯一阻断项，原文：

> `m3-env.js → m5-env.js:10 导入 seedAccount → m5-env.js:12 转导出 seedAccount → exception-filter.spec.js:7 导入 seedAccount → 无任何读取（AST 实测使用次数 = 0）`

主控 AST 实核（排除 import 语句自身后统计标识符引用）：

```
NO_CONSUMER tests/e2e/fixtures/m5-env.js :: seedAccount  (imported by tests/e2e/artist-panel/exception-filter.spec.js:0)
TOTAL_NO_CONSUMER=1
```

这是全测试层（`tests/**/*.js`，182 文件 / 20 个有导出文件 / 87 个导出符号）唯一的零消费者符号，属第 4 项「无调用方的公开面」：`m5-env.js` 把上游 `m3-env.js` 的 `seedAccount` 转导出成一个新公开面，`exception-filter.spec.js` 又导入它却零次读取；而 `m3-env.js` 自身的 `seedAccount` 有真实消费者（`m3-env.js:103` 内部调用、另 `account-buttons-interaction.spec.js`），故上游不能删、只有 `m5-env.js` 这一层转导是冗余。

## 二、三行改法（逐字，只改三处）

| # | 文件:行 | 现状 | 改为 |
|---|---|---|---|
| 1 | `tests/e2e/fixtures/m5-env.js:10` | `import { startM3Env, seedAccount, call } from './m3-env.js';` | `import { startM3Env, call } from './m3-env.js';` |
| 2 | `tests/e2e/fixtures/m5-env.js:12` | `export { test, expect, shot, startM3Env, seedAccount, call };` | `export { test, expect, shot, startM3Env, call };` |
| 3 | `tests/e2e/artist-panel/exception-filter.spec.js:7` | `import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, call, seedAccount } from '../fixtures/m5-env.js';` | `import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, call } from '../fixtures/m5-env.js';` |

`git diff` 范围核对：本次仅 `m5-env.js`（2 行）、`exception-filter.spec.js`（1 行）共 3 行变化，与逐字改法一致；未动 `m3-env.js`、未动 `call`（`callSelection` 内部消费者）、未给 `seedAccount` 找新消费者 / 加注释掩盖 / 保留兼容再导出 / 新增白名单，未动这三个文件的其它行。

## 三、红→绿对照（命令 + 实际输出）

证据文件：`artifacts/B04/evidence/m5-r10-seedaccount-before.txt`、`artifacts/B04/evidence/m5-r10-seedaccount-after.txt`。

### 红（改前）

命令 A（存在性）：`grep -n "seedAccount" tests/e2e/fixtures/m5-env.js tests/e2e/artist-panel/exception-filter.spec.js`

```
tests/e2e/fixtures/m5-env.js:10:import { startM3Env, seedAccount, call } from './m3-env.js';
tests/e2e/fixtures/m5-env.js:12:export { test, expect, shot, startM3Env, seedAccount, call };
tests/e2e/artist-panel/exception-filter.spec.js:7:import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, call, seedAccount } from '../fixtures/m5-env.js';
A_EXIT=0
```

→ `m5-env.js` 命中 2 行（`:10/:12`）、spec 命中 1 行（`:7`），公开面存在。

命令 B（AST 引用计数，排除 import 语句自身）：`node -e "const fs=require('fs'),p=require('@babel/parser');…console.log('USES='+(all-imp))"`

```
USES=0
B_EXIT=0
```

→ `USES=0` 正是缺陷：有公开面、spec 导入后零读取。

### 绿（改后）

命令 A（存在性）：

```
（无任何输出：两文件 0 命中）
A_EXIT=1
```

→ `grep exit=1` 一并记下，两文件内已无 `seedAccount` 字样，转导链彻底移除。

命令 B（AST 引用计数）：

```
USES=0
```

→ 改后 `all=0`、`imp=0`（连 import 都没有），`USES=0` 表示既无公开面也无悬挂导入；并非「仍有零读取的公开面」。

上游核对（证明未误删上游）：`grep -n "seedAccount" tests/e2e/fixtures/m3-env.js`

```
27:import { fakePlatform, profileReply, seedAccount, call } from '../../integration/account-health/_fixture.js';
29:export { profileReply, seedAccount, call };
81:    api: baseUrl, // seedAccount/call 消费的 api 基址（与集成夹具同形）
103:  const label = (uid, text) => seedAccount(env, { accountUid: `uid-${uid}`, displayName: text });
M3_EXIT=0
```

→ `:27/:29` 上游导出保持不动、`:103` 为 `m3-env.js` 内真实消费者，证明删除的仅是 `m5-env.js` 那层零消费者转导，上游权威实现与其消费者未动。

## 四、gate 汇总（全绿，实际汇总行）

1. `node --test`（spec reporter，汇总行为 `ℹ` 前缀）：
   ```
   ℹ tests 871
   ℹ pass 870
   ℹ fail 0
   ```
   `NODE_TEST_EXIT=0`（另 `skipped 1`），**0 fail**。
2. 四条校验器各自末行：
   ```
   PASS V1–V7
   PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
   PASS BATCH-TABLE B04
   PASS ZERO-READER keys=823
   ```
   四条 `EXIT=0`。
3. 代码扩展名 `>20000 B`：`SIZE_COUNT=0`（`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }`）。
4. `& "C:\Program Files\nodejs\npm.cmd" run build`：`✓ built in 15.52s`，`BUILD_EXIT=0`（e2e 吃 `dist/`，已重建；580 modules transformed）。
5. `npx.cmd playwright test`（全量）：`222 passed (1.2m)`，`E2E_EXIT=0`。

功能完整（最高要求 1）备注：本单删除的是零消费者的 import/export，不产出、不删除任何 seq 覆盖；`node --test` 871 例与 e2e 222 例全数保持通过，交付项可运行证据不丢。

## 五、第 2—5 项逐条表态

第2项：未违反，理由：改动只在两处测试夹具内删去一个冗余转导符号，依赖方向、职责分层、领域可脱离 UI 的结构均未变化；未新增文件、未新增层；`SIZE_COUNT=0` 全仓代码文件仍 ≤20 KB，`node --test`（领域/集成）与 e2e（UI）边界不受影响。

第3项：未违反，理由：删去的是「同一事实的重复表示」——`m5-env.js` 对 `m3-env.js:seedAccount` 的转导出；`seedAccount` 的权威实现仍唯一留在 `m3-env.js`（及其集成夹具），未被覆写、旁路、包装或建兼容层；未新建任何整改/装修文件，未加 `--no-verify`、未上调阈值、未用压缩/代码生成绕过。

第4项：未违反，理由：本单正是消除「无调用方的公开面」——`m5-env.js:12` 转导出与 `exception-filter.spec.js:7` 导入均删净，命令 A 改后 `exit=1`（0 命中）、命令 B `all=imp=0`；未新增任何判定/校验、未写不可达分支、未为「以后可能」留回退、未给 `seedAccount` 找新消费者或加白名单/注释掩盖。

第5项：未违反，理由：一个小改动只牵涉 3 行、集中在 2 个文件、无任何跨层波及；删掉冗余转导后 `seedAccount` 这一事实只在 `m3-env.js` 一处表示，符合「同一事实不多处重复表示」，后续改动面更小。

FINAL: 3/3 已关闭
