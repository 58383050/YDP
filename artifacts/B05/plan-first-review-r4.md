# B05 施工方案 · 一审 r4（增量，续 `r275-b05-plan-review-i1`）

`MODE: READONLY-REVIEW`。未改仓库任何文件，临时产物只落 `D:/tmp/`。

**受审对象**：`artifacts/B05/construction-plan.md` — SHA-256 `1e3f31c89ff06254ada9d33b8f0f5db8ad48fd93a7fec73f49e4cc2a8ef97c64`、`126613 B`、`wc -l` 713（`split` 714，含末尾空行）✓
**整改报告**：`plan-remediation-r3.md` — `60d1c291…bde85`、`13166 B`、122 行、末行 `FIX: 1/1`。
**候选复算**：`COUNT 355 BYTES 23570 SHA de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe` — 与 r1/r2/r3 逐字相同，方案期仍零代码。
**r3 基线重建**：r2 重建文件（`9542b392…`）套用 r3 已审 diff → `6996a8db170110d9d8a92263b45bbc094d1778ae2980892b29fd413593eb83b3` / `125979 B`，**与 r3 受审值逐字节相同** → 本轮 diff 即真实改动集。

---

## 0. 结论速览

| 项 | 判定 | 机检痕迹 |
|---|---|---|
| **B05P-E11** | **闭合** | §2.4 增 `binding.js` 接线行（调既有写者）、§7 640 两条入口各一断言、四处口径一致、`唯一生产收录`／`13 处` 全 0 命中 |
| I1 改动完备性 | **PASS** | 申报 5 处 ↔ 实核 5 处（4 hunk／5 行替换），无未申报改动；§2.4 15 行（14+1）、§6.1 22、§7 153、§9 并集 153、§11 12 全对得上 |
| I2 红→绿复现 | **PASS** | 红证据 `binding.js:195` 无 `setSelection` 仍在，方案以「建后调 `repo.setSelection(artistId, true)`」消除；写者仍唯一 |
| I3 下游引用 | **PASS** | 640 五处自洽；693／128／41／1065／B05-R5 未被本轮触及；§9 六段 39/25/41/18/28/2 ↔ §6.1 22 文件 |
| I4 增量资格 | **PASS** | 无新增文件／表／迁移／判据变更；`denyCandidate` 签名与导出未变 → 不构成「改公开接口」（理由见 §5） |
| 五项 | **PASS** | 1—5 均成立 |

---

## 1. `B05P-E11` 四项逐条（自跑实产）

### 1.1 §2.4 接线行存在且只调既有写者

方案 `:116`（§2.4，插在 `routes.js` 不改行之后）：

> `| `src/server/identity/binding.js`（B03） | `denyCandidate` 的 `createIndependentArtist` 分支建后调既有写者 `repo.setSelection(artistId, true)` | `export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {` |`

自跑：

```text
$ grep -rn "setSelection(" src/server --include=*.js
src/server/identity/binding.js:22     repo.setSelection(artistId, selected);        ← 调用（setArtistSelection）
src/server/identity/repository.js:228 setSelection(artistId, selected) {            ← 唯一定义（写者）
src/server/identity/repository.js:245 repository.setSelection(artistId, true);      ← 调用（ensureArtistFromFolder）
$ grep -c "export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {" src/server/identity/binding.js
1
```
→ 只新增**调用点**，未新增写者；grep 字面在文件内唯一（`:188`）。

### 1.2 §7 640 两条入口＋两条用例，链路与实代码一致

方案 `:369`：

> 两条生产建档入口均落既有写者 `identity/repository.js#setSelection`：①`ensureArtistFromFolder`（`setSelection(artistId, true)`，入口链 `library/routes.js → scanner.js:86`）；②`denyCandidate` 的 `createIndependentArtist` 分支（入口链 `identity/routes.js:34-39 → binding.js:195`，本批补一行 `repo.setSelection(artistId, true)`）… | 乙：…（两条入口各一断言）… | `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链）；`T/I/binding.test.js::'640 否认后独立建档默认勾选'`

自跑逐链核对：

```text
src/server/identity/routes.js:34-39   { method:'POST', path:'/api/binding-candidates/:id/deny',
                                        handler: … denyCandidate(repo, requireId(params),
                                          { createIndependentArtist: body?.createIndependentArtist === true }) }
src/server/identity/binding.js:188    export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {
src/server/identity/binding.js:195      const artistId = repo.createArtist({ status: 'pending_identity' });   ← 分支内建档
src/server/library/routes.js:8        import { createScanner } from './scanner.js'
src/server/library/scanner.js:86      const artistId = identityRepo.ensureArtistFromFolder(name);
src/server/identity/repository.js:245       repository.setSelection(artistId, true);
```
建档入口穷举（`createArtist` 全部调用点）：`binding.js:47`（`registerArtist`，生产零调用方）、`binding.js:195`（deny）、`repository.js:243`（folder）；裸 SQL 仅 `repository.js:29` 一处（在 `createArtist` 内）→ **「两条生产建档入口」成立**。

### 1.3 四处口径一致＋旧串残留

```text
$ grep -n "唯一生产收录\|13 处" 方案            → 0 命中
:16  既有文件增量接线 14 处（§2.4）              ↔ §2.4 数据行 15（14 增量 + 1「不改」routes.js）✓
:123 …、`identity/*`（仅 `binding.js` 一行调用增量）。  ✓
:201 640 … 由两条生产建档入口（…）落既有写者 `identity/repository.js#setSelection`，落点／验法见 §2.4／§7  ✓
:369 640 …（两条入口各一断言）…                   ✓
$ grep -n "identity" 方案 → 82（既有目录树）／116／123／201／369（四处均本轮口径）
```
`§10.4`／`§11`（`:570—610`）扫 `identity|640|收录|不改` → **0 命中**（报告所称「第 6 处条件未成立」属实，无相反表述需同步）。

### 1.4 未把 B03 账改坏／未复活 `registerArtist`

- `:369` 明写「**不新建表/不改 B03 判定、不新建写者**」，`registerArtist()` 仍标「生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选**」；`defaultSelectOnFirstIngest` 全表 0 命中。
- B03 既有用例不受影响（自读）：`tests/integration/identity/binding.test.js:175-192`（549）只断言 `listArtists` 计数与账号数，不涉勾选；`tests/integration/identity/repository.test.js:22-26`（543）断言的 `isSelected === false` 走的是 `registerArtist` 路径，非 deny 路径。新增一行不破坏这两条。

---

## 2. I1 差异核（申报 5 处 vs 实核）

```bash
diff -u D:/tmp/recon-r3-out.md artifacts/B05/construction-plan.md
# 4 hunks；5 行替换（5 deletions / 5 additions），净 +1 行仅来自 §2.4 新增行
```

| # | 处（改后行号） | 实核 | 改后原文片段 |
|---|---|---|---|
| 1 | `:16` | ✓ | `既有文件增量接线 14 处（§2.4）` |
| 2 | `:116`（§2.4 新增行） | ✓ | 见 §1.1 |
| 3 | `:123` | ✓ | `…、`identity/*`（仅 `binding.js` 一行调用增量）。`ui_pref` 表（014）…` |
| 4 | `:201`（§4） | ✓ | 见 §1.3 |
| 5 | `:369`（§7 640） | ✓ | 见 §1.2 |

**计数复算**：

```text
§2.4 数据行 15（107—121；14 增量 + 1「不改」115 routes.js）  ✓ ↔ §0「14 处」
§6.1 数据行 22                                              ✓（未变）
§7 数据行 153 / UNIQ 153                                    ✓
§9 39/25/41/18/28/2、SUM 153、UNIQ 153、M_NOT_IN_S7 0、S7_NOT_IN_M 0  ✓
§11 条目 12                                                 ✓（未变）
§3.3 数据行 12                                              ✓（未变）
```
**未申报改动：0。** → **I1 PASS。**

---

## 3. I3 下游引用

| 对象 | 检查点 | 结果 |
|---|---|---|
| **640** | §0(16) ↔ §2.4(116,123) ↔ §4(201) ↔ §7(369) | ✓ 同一事实：两条入口、同一写者、验法指 §2.4／§7；§4 不重复描述实现 |
| 693 | 单验法 | ✓ 未触及（本轮 4 hunk 无该行） |
| 128 | 启动顺序 | ✓ 未触及 |
| 41 | 端点三处同名 | ✓ 未触及 |
| 1065 / B05-R5 | 8px 唯一令牌 | ✓ 未触及 |
| §9 ↔ §6.1 | 六段并集 153 ↔ 22 文件 | ✓ 未变 |

---

## 4. 五项逐条认定

1. **功能完整：成立** — 640 的两条生产建档入口各有落点与用例（`T/I/view.test.js::'640 首次收录默认勾选'`、`T/I/binding.test.js::'640 否认后独立建档默认勾选'`），链路逐跳对得上实代码（§1.2）；§7 仍 153/153，§9 并集 153。
2. **模块化：成立** — 新增的是 `identity` 域内对**本域仓库写者**的调用，不产生 `identity → waterfall` 反向边（§3.3 12 行 0 改动）；领域逻辑仍可脱离 UI 测试；20 KB 预估面未变（候选指纹不变）。
3. **禁止补丁套补丁：成立** — 唯一权威写者仍是 `identity/repository.js#setSelection`（`:228`），两条入口只是两个调用点；不新建写者／表／迁移／判定，无覆写、旁路、兼容层、后置迁移。
4. **禁止给不存在的东西加判定、校验：成立** — 补的调用落在**生产可达**入口（`routes.js:34-39 → binding.js:195`），非零调用方函数内新增；未新增端点／表／字段／公开面／不可达分支，§13 与 §5.1「没有端点」清单未动。
5. **必须留下良好的修改空间：成立** — 640 的事实只在 §4（数据所有权，只读引用）＋§7（落点/验法）两处表示，§2.4 一行接线、§0 一处计数；5 处局部替换、无章节增删。

---

## 5. I4 增量资格（对「跨批写入是否＝改公开接口」的明确判定）

**不构成改公开接口**，理由三条：
1. `denyCandidate` 的**签名与导出未变**（`binding.js:188` `export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {`），改动只在函数体内新增一次对既有仓库写者的调用；无新导出、无参数变更、无新模块。
2. 该文件本就在 §2.4「既有文件增量接线（全部为内容层，回一审）」机制内——B05 已按同一机制接线 B02 `admission.js`、B03 `SourceButtons.vue`／`PanelList.vue`，本次是同一类别的第 14 处。
3. 无新增文件（22 前端／20 服务端／3 迁移／1 数据文件不变）、无表/迁移变更、§7 153 行与 §13 甲族 25 条未动。

→ **增量资格保留，不需改跑全量。**

---

## 6. 观察项（不计入 n，建议下轮或施工期顺手处理）

- **B05-N13** `:201`「本批**不新增实现**」与 `:369`「本批**补一行** `repo.setSelection(artistId, true)`」在字面上有张力。按方案自身词汇（§2.4 标题「既有文件增量接线」、行内「调既有写者」）可解为「不新增实现点、只补一处接线」，但建议改为「不新增实现点（只补一处接线调用）」以免施工方误读为「不动代码」。
- **B05-N14** `T/I/binding.test.js` 展开为 `tests/integration/waterfall/binding.test.js`，而它测的是 `identity/binding.js#denyCandidate`；B03 同域用例在 `tests/integration/identity/binding.test.js`。建议放到 `tests/integration/identity/`（或直接扩展 B03 该文件），避免瀑布流目录承载身份域用例、并与 B03 同名文件混淆。不影响判据。
- **B05-N15** §9 M1 的「产物」列未列本轮的 `binding.js` 接线与 640 两条用例（M1 已列 `ui-prefs` 白名单增量、`posted_at` 采集增量）。与 §9 既有非穷举风格一致（`store.js` 增量同样未列），且 §7 验法为逐 seq 权威，故不阻断；若追求一致可在 M1 产物补一项。

---

## 7. 没验证到的

- 未跑 `node --test`/build/Playwright（方案期零代码、本席只读）；「新增一行不破坏 B03 用例」是按用例源码判定，非实跑。
- `T/I/binding.test.js` 尚不存在（B05 计划新建），只核了用例名与落位声明。
- 未验证施工期 `denyCandidate` 内插入点的具体顺序（`createArtist` 后、`writeBinding` 前/后均可回滚，事务内无差异），方案只写「建后调」，两种顺序都不违 640。
- 未逐条重读 153 条原文（沿用 r1 的 17/17 逐字命中；本轮补读 549/571/640/1065）。
- 未审 `plan-remediation-r3.md` 的结论本身（非受审对象），仅作 I1 对照物。

---

## 8. 沿用结论

E09／E10（r3 判绿）、E01／E02／E04—E08 与 C1 覆盖性、C3 规则抽查、C5 待依赖、C7 20 KB、C8 负向清单、C9 越权自检（r2 判绿）—— **沿用 r3／r2 结论，本轮未触及、未重跑**（本轮仅 4 hunk，均不落在上述判据面；§7 仍 153 行、§9 仍 39/25/41/18/28/2、§6.1 仍 22 文件）。

FINAL: PASS/0