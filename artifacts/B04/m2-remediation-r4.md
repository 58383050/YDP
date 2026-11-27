# B04 · M2 整改 r4（关闭一审 r5 观察项 O1：脱敏器列举集外两形态泄漏）

判据＝项目最高要求五项原文（照抄自派单，`AGENTS.md` 顶部，2026-11-04 定；PASS 须五项同时成立）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。单文件上限 20 KB。超限只能按功能边界拆分；禁止压缩、生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不得在多处重复表示。

> **r4 整改声明（2026-11-11）**：本轮只做一审 `m2-first-review-r5.md` O1（第 92—95 行、§8 第 217—218 行）一个已确认缺陷的整改，不扩范围。O1 是 r5（`FINAL: PASS/0`）唯一被点名的残留泄漏，主控裁定纳入 826 范围、必须修。**结论：O1 两形态整改后 0 泄漏；既有 826 全部断言未放宽未删除、复跑全绿；gate 全绿；826 判定不变（仍「已实现」）；本轮实测未发现残留泄漏，无需改判。** 逐项见 §1—§5。

---

## 1. 缺陷事实（前后实测输出）

缺陷载体：`src/server/logs/journal.js` 的 `SENSITIVE_PATTERNS`（整改前 `:17—31`）。根因两条：

- **多参数 Digest**：长式 `(?:basic|digest|ntlm)\s+\S+` 只吞 scheme 后首个非空白 token（`username="u",`），逗号后参数全留；`response`（Digest 凭据本体）、`nonce`（凭据材料）落库。
- **带引号且含空格的 Cookie 值**：值 token `[^\s;]+` 不认引号，在引号内第一个空格处截断，值片段残留。

### 1.1 整改前实测（`node --input-type=module`，直接 `import { redact }`，改前代码；与 r5 §8 第 217—218 行 LEAK 一致）

```
IN : Authorization: Digest username="u", realm="r", nonce="NONCEVAL", response="RESPVAL"
OUT: Authorization: [redacted] realm="r", nonce="NONCEVAL", response="RESPVAL"
IN : Cookie: sid="a b; c"; theme=x
OUT: Cookie: [redacted] b; c"; theme=x
IN : Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D
OUT: Cookie: [redacted] SYNTH_B; SYNTH_C"; theme=SYNTH_D
IN : Set-Cookie: sid="QUOTED VAL"; Path=/
OUT: Set-Cookie: [redacted] VAL"; Path=/
```

### 1.2 整改后实测（同一命令，`import { redact }` 最终代码，`src/server/logs/journal.js`）

```
Authorization: Digest username="u", realm="r", nonce="NONCEVAL", response="RESPVAL"
  -> Authorization: [redacted]
Cookie: sid="a b; c"; theme=x
  -> Cookie: [redacted]
Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D
  -> Cookie: [redacted]
Set-Cookie: sid="QUOTED VAL"; Path=/
  -> Set-Cookie: [redacted]
WWW-Authenticate: Digest realm="r", nonce="NNN", response="RRR"
  -> WWW-Authenticate: [redacted]
登录失败 password=hunter2 Cookie: SESSID=abc123; token=eyJhbGci proxy_auth=user:pass@10.0.0.1 Authorization: Bearer sk-live-xyz
  -> 登录失败 password: [redacted] Cookie: [redacted] proxy_auth: [redacted]
```

两形态（`RESPVAL`/`NONCEVAL`、`SYNTH_A`…`SYNTH_D`）全部 0 残留，且保留 `Authorization: [redacted]` / `Cookie: [redacted]`。

### 1.3 对派单 §2 字面 regex 的必要补齐（如实披露，含实测）

派单 §2 给出的合并字面 regex 为 `/((?:proxy[-_]?|www[-_]?)?authorization)\s*[:=][^\r\n]*/gi`。本轮**先按字面逐样本试跑再落地**，实测该字面式有两处不能成立（探针＝把字面式代入拟改模式表，命令与输出如下）：

```
826主用例 => 登录失败 password: [redacted] Cookie: [redacted] proxy_auth=user:pass@10.0.0.1 Authorization: [redacted]
  含 user:pass ? true                                     <<< 回归红：既有 826 主用例泄漏
WWW-Authenticate => WWW-Authenticate: Digest realm="r", nonce="NNN", response="RRR"
  含 RRR ? true  含 NNN ? true                             <<< §2 明文列出的头仍泄漏
```

- **① `proxy_auth` 缩写形态覆盖丢失**：原「generic 单值式」的 `proxy[-_]?auth(?:orization)?` 覆盖了 `proxy_auth`，字面合并式只认 `...authorization` 完整词，丢掉缩写 → 既有 826 主用例（`tests/unit/logs/journal.test.js:51`）的 `user:pass` 残留、`node --test` 会红。派单 §3-4／§6 明确要求「既有 826 用例必须仍全绿、断言不得放宽或删除」「不改测试断言来通过」，故**必须**在同一条内补回 `proxy[-_]?auth`，否则整改自身引入回归。
- **② §2 明文列出的 `WWW-Authenticate` 头无法命中**：`www[-_]?authorization` 只匹配 `www-authorization`（词尾 `authorization`），与 `WWW-Authenticate`（词尾 `authenticate`）不同词；字面式对该头 0 遮蔽。派单 §2 把它与 `Authorization`/`Proxy-Authorization` 并列为「认证头整体遮蔽」对象，故在同一条内补 `www[-_]?authenticate`。

两处均为**同一条合并式内的备选取舍**，不是新增层、不是第二脱敏器：合并后模式条数 **6 → 5**（减少，非新增），`redact()` 签名与导出路径不变，Bearer 条保留。§2 字面核心 `(?:proxy[-_]?|www[-_]?)?authorization` 逐字保留为第一备选；补齐仅服务于「§2 三种认证头整体遮蔽 + §3 回归全绿」两个硬约束。**未改动 `WWW-Authenticate` 在 detail 对象键路径的既有覆盖**（`SENSITIVE_KEY` 的 `auth` 分支，`journal.js:15`）。

---

## 2. 改法落点（`文件:行`）

| 落点 | 内容 |
|---|---|
| `src/server/logs/journal.js:18—32` | `SENSITIVE_PATTERNS` 唯一模式表（5 条，原 6 条）；顺序保持「先长后短」：Bearer → 认证头整行遮蔽 → Cookie 值段 → 键值形态 → URL 内嵌凭据 |
| `src/server/logs/journal.js:20` | Bearer 条**保留**（兜底非 `Authorization:` 键名文本里的令牌），未改 |
| `src/server/logs/journal.js:24` | 合并后的认证头整行遮蔽条：`/((?:proxy[-_]?|www[-_]?)?authorization\|proxy[-_]?auth\|www[-_]?authenticate)\s*[:=][^\r\n]*/gi` → `$1: [redacted]`。取代原 long 式（`:21`）＋generic 单值式（`:23`）两条；值到行尾（`[^\r\n]*`，不跨行、不吞后续行） |
| `src/server/logs/journal.js:27` | Cookie/Set-Cookie 值 token 改为 `(?:"[^"]*"\|[^\s;])+`，分号项 `(?:\s*;\s*(?:"[^"]*"\|[^\s;])+)*` 同理；引号串内空格/分号整体纳入值段，仍以分号＋非空白定界、不吞同行后续头 |
| `src/server/logs/journal.js:42` | `export function redact(value)` 签名、导出路径、`createJournal` 装配**未改**；全工程唯一脱敏实现仍是本文件（`diagnostics.js:13` 复用 `journal.redact`，无第二套） |
| `tests/unit/logs/journal.test.js:109—111` | O1 样本/标记常量（单一表示，四个用例共用） |
| `tests/unit/logs/journal.test.js:113 / :120 / :128 / :135` | 新增 4 个 `826 O1` 用例（Digest／Cookie／幂等／合并回归），详见 §3 |
| `tests/integration/logs/logs-domain.test.js:147—163` | 同一「落库＋导出两处 0 命中」用例内**加两种 O1 样本**（`:151—153`，`\n` 分行保证两形态各自经完整链路被独立遮蔽），两处 secret 数组各补 6 个 O1 标记（`:157`／`:162`）；原 5 个 E1 断言逐字保留 |

**未触碰**：`query.js`／`diagnostics.js`／`routes.js`（未加第二道脱敏）；`fill.json`／`rule-table.md`／`ledger/`／`construction-plan.md`；M2 之外任何域。（`git status` 中上述记账文件的 `M` 状态为 B04 M1/M2 前期既有改动，非本轮引入。）

---

## 3. 测试（反例＋回归，均有可运行证据）

| 用例名（含 `826`/`O1`） | 文件:行 | 断言要点 |
|---|---|---|
| `826 O1 反例：多参数 Digest 的 nonce/response 凭据不残留（认证头到行尾整体遮蔽）` | `journal.test.js:113` | 输出不含 `RESPVAL`、`NONCEVAL`；含 `Authorization: [redacted]` |
| `826 O1 反例：引号含空格与分号的 Cookie 值段整体遮蔽（四标记 0 残留）` | `journal.test.js:120` | 输入 `Cookie: sid="SYNTH_A SYNTH_B; SYNTH_C"; theme=SYNTH_D`，四标记全不残留；含 `Cookie: [redacted]` |
| `826 O1 幂等：两种 O1 形态连续脱敏两次结果不变` | `journal.test.js:128` | 两输入 `redact(redact(x)) === redact(x)` |
| `826 O1 回归：E1 列举形态与 O1 两形态合并多行样本仍 0 残留（既有 E1 断言不放宽）` | `journal.test.js:135` | 合并多行样本 5 个 E1 标记＋6 个 O1 标记全不残留；两个遮蔽标记保留 |
| `826 反例（E1）：多 Cookie 项+Basic+Proxy-Authorization 经 append 落库与 exportPackage 导出两处 0 命中原始凭据`（既有，本用例内加样本） | `logs-domain.test.js:147` | 落库 `dbWhole` 与导出 `exportWhole` **两处**均 0 命中 5＋6＝11 个标记 |

**回归口径**：既有 826 用例逐字保留、无放宽无删除——`journal.test.js:51`（主用例）、`journal.test.js:90`（E1 反例，断言 `Cookie: [redacted]`／`Authorization: [redacted]` 原样）、`journal.test.js:102`（幂等）、`logs-domain.test.js:147`（原 5 个 E1 断言原样）。四个新增用例与扩展后的集成用例实跑全绿（§4）。

---

## 4. 验证（命令＋实际输出）

证据原文：`artifacts/B04/evidence/m2-node.txt`（覆盖写，保留最新原文）、`artifacts/B04/evidence/m2-e2e.txt`（本轮重跑更新）。

**① `node --test`（全量发现口径，`m2-node.txt` 第 765—771 行）**

```
ℹ tests 744
ℹ pass 743
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

（r3 为 740/739/0/1；本轮 +4＝新增 4 个 `826 O1` 单测。`skipped 1` 为既有 `r5 B1 监听不过` 环境退化分支，非本 M 引入。）

**② 单文件体积机检（`m2-node.txt` 第 774—775 行；另以 PowerShell 原文口径实跑 `(Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000).Count` → `0`）**

```
==================== 单文件体积机检（机检口径：Length -gt 20000，count 必须 0） ====================
count=0
```

本轮三件改动文件实测字节：`journal.js` 4378→**4584**、`journal.test.js` 4975→**7313**、`logs-domain.test.js` 12602→**12894**，全部 ≤ 20000 B。

**③ 四支校验器（`m2-node.txt` 第 846／855／866 行及末行）**

```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B04
PASS ZERO-READER keys=674
```

**④ `npx playwright test tests/e2e/dashboard/logs-modal.spec.js`（`m2-e2e.txt`）**

```
  ok 1 … 827 顶栏「日志」按钮打开居中可搜索模态（非独立页面） (663ms)
  ok 2 … 828 模态内手动导出脱敏诊断包可用（导出动作落审计记录） (425ms)
  ok 3 … 828/1104 无独立运行错误日志/技术诊断页面：路由与导航枚举 0 命中 (512ms)
  3 passed (4.0s)
```

（本轮无 `src/web/*` 改动，dist/web 沿用现有构建；导出用例经服务端 `journal.redact` 真实链路走通。）

**⑤ O1 两形态与 E1 dispatch 集独立探针**（`node --input-type=module`，12 例，LEAK＝原始凭据仍在输出；本轮实跑）：两处 O1 形态由 LEAK 转 OK，`826主用例`/`826 E1`/dispatch Digest/NTLM/Bearer/token/Set-Cookie/URL/`WWW-Authenticate` 全部 OK；两种 O1 输入连续脱敏两次结果不变（幂等 OK）。前后对照原文见 §1.1／§1.2。

---

## 5. 五项逐条自证

| 项 | 自证 |
|---|---|
| **1 功能完整** | O1 两形态整改后 0 泄漏（§1.2 实测输出）；新增 4 个 `826 O1` 单测＋既有集成「落库＋导出两处 0 命中」用例加样本（§3，`文件:行`＋用例名）；gate 全绿（`node --test` 743 pass/0 fail、size count=0、四校验器 PASS、e2e 3 passed，§4）。826 仍「已实现」且**本轮实测无残留泄漏，不需按 §4 改判**；17 行判定不变。G 行终态按最高要求 1 第二段统一执行，本轮不做逐行终态判定。 |
| **2 模块化** | 改动只在日志域唯一脱敏器 `journal.js` 的模式表与其单测/集成测试；`redact` 可脱离 UI 独立调用（单测直 import，`journal.test.js:5`）；`logs/*` 依赖单向不变；三件改动文件 4584/7313/12894 B 全部 ≤ 20000 B，全仓 `>20000 B` count=0。 |
| **3 禁止补丁套补丁** | 没有第二脱敏器、没有新文件、`redact()` 签名与导出路径未改；认证头 long 式＋generic 单值式**合并为一条**（6→5 条，减少而非叠加），Cookie 只改本条值 token；Bearer 保留；`diagnostics`/`query`/`routes` 未加旁路。修法落在既有唯一职责内，非覆写/兼容层/后置修缮。 |
| **4 禁止给不存在的东西加判定** | 模式条按**实测存在**的形态补齐：① `proxy_auth` 是既有 826 主用例的真实输入（保留旧覆盖、防回归，非虚构分支）；② `WWW-Authenticate` 是 §2 明文列出的认证头、且实测字面式对其泄漏；③ 无引号的 Cookie 值仍走 `[^\s;]` 原分支，不为「以后可能」造回退。未新增公开面、未重复校验、未写不可达分支。 |
| **5 必须留下良好的修改空间** | 一个改动只动 `journal.js` 模式表（3 行＝顺序注释/认证条/Cookie 条）与两处测试；O1 样本与标记集中为 `journal.test.js:109—111` 三个常量，四个用例共用（同一事实单一表示）；集成侧只在既有 E1 用例内加样本、不新建更大的集成面；模式表由 6 条收敛为 5 条，后续再增认证头只需在一个备选里加词、不牵动其他层。 |

---

## 6. 判定与收口

- **17 行判定不变**：826 仍「已实现」，其余 16 行判定逐字不动（`m2-report.md` §2 表只更新 826 行证据用例名、§1 字节数、§3 gate 数字，以及因模式表 +1 行导致的 `文件:行` 指针校正；判定列零改动）。
- 若按 §4 复核发现仍有泄漏须如实改判——本轮实测（§1.2／§4⑤）**未发现残留泄漏**，故不改判、不放宽任何既有 826 断言。
- 本轮只关闭 O1 一项，不扩范围、不动 M2 之外任何域、不改 `fill.json`／`rule-table.md`／`ledger/`／`construction-plan.md`。
