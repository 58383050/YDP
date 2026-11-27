# B05 施工 M2 · 整改 r8（注释措辞，一处）

判据 = 项目最高要求（五项原文，`AGENTS.md` 顶部）：① 功能完整（每条规则落地且有可运行证据，不丢 seq）；② 模块化（单向依赖、20 KB 单文件硬限）；③ 禁止补丁套补丁（同一规则唯一权威实现）；④ 禁止给不存在的东西加判定（不放无调用方公开面、不重复校验上层已保证的不变量、不写不可达分支）；⑤ 必须留下良好的修改空间（改动不外溢、同一事实不重复表示）。

触发：一审增量 r9 `PASS/0` 观察 N1（`artifacts/B05/m2-first-review-r9.md:238`）——`WaterfallPage.vue:216-217` 注释声称「相等＝同一版本重复提交，按幂等接收」，但该相等态在现契约下不可达（`/refresh` 每次新建版本号，成功响应版本恒大于发起时版本；同一响应不会被应用两次）。与 M2R7-01 同类（注释描述不可达情形），本轮自行收口。

---

## §1 改前 / 改后原文

**改前**（`src/web/waterfall/WaterfallPage.vue:216-217`）

```js
        // 快照版本由服务端单调分配：小于已提交版本＝已被更新的刷新取代，整份丢弃（不提交、
        // 不清提示）；相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退。
        if (payload.version < this.wf.version) return;
```

**改后**（同位置，仍为两行，行号不变）

```js
        // 快照版本由服务端单调分配：小于已提交版本＝已被更新的刷新取代，整份丢弃（不提交、
        // 不清提示）。
        if (payload.version < this.wf.version) return;
```

删去的是「；相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退」及其句末句号（新句号接在「不清提示）」后）。保留的两条事实均可由代码与 `snapshot.js` 单独证实：版本由服务端单调分配（`src/server/waterfall/snapshot.js` 唯一分配点）；`payload.version < this.wf.version` → 整份丢弃、不提交、不清提示（`if` 早退，不经 `applyView`、不改 `refreshError`）。不再保留任何「相等」态描述，`<` 与 `===` 之间的空档不再被注释声称已处理。

---

## §2 代码零改动

1. 唯一改动是 `Edit` 工具对上述两行注释的**等行数替换**（2 行 → 2 行），无插入/删除行。
2. 代码行逐字未动，行号与 r7 报告一致：

```
$ grep -n "const ownerVersion = this.wf.version;\|if (this.wf.version !== ownerVersion) return;\|if (payload.version < this.wf.version) return;\|this.applyView(payload);" src/web/waterfall/WaterfallPage.vue
103:        this.applyView(payload);
161:      const ownerVersion = this.wf.version;
170:        if (this.wf.version !== ownerVersion) return;
176:        if (this.wf.version !== ownerVersion) return;
206:      const ownerVersion = this.wf.version;
218:        if (payload.version < this.wf.version) return;
219:        this.applyView(payload);
223:        if (this.wf.version !== ownerVersion) return;
```

`refreshView` 内 `ownerVersion`＝`:206`、版本守卫＝`:218`、`applyView`＝`:219`、失败归属守卫＝`:223`，与 `m2-fix-r7.md` §1 记录的 `:206/:218/:223` 完全一致（行号未漂移即无行增删）。

3. 字节账闭合到单个差值：r7 报告记录该文件 **12238 B**，本轮后 `wc -c` = **12133 B**，差 **−105 B**；被删文本 35 个字符（`；相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退`）全为 3 字节 UTF-8，35 × 3 = 105。文件其余字节无变化。
4. 语义面无改动：`grep -n "相等\|幂等"` 在改后全文件零命中（旧措辞仅此两行，已清零）。
5. `dist/web` 未重建：生产打包已剥除注释（`grep -rl "单调分配" dist/web/assets` 零命中），故注释改动对产物字节无影响；e2e 跑的仍是 r7 重建的同一份 bundle，行为面等价。

---

## §3 gate 原文（`artifacts/B05/evidence/m2-fix-r8-gate.txt`）

```
== 1) node --test ==
ℹ tests 936
ℹ pass 935
ℹ fail 0
ℹ skipped 1

== 2) playwright tests/e2e/waterfall ==
  ok 38 [chromium] › tests\e2e\waterfall\paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用 (1.7s)

  38 passed (20.2s)

== 3) four validators ==
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=863
```

体积（`Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000`，原文见 `artifacts/B05/evidence/m2-fix-r8-size.txt`）：`ALL_COUNT=2`、`CODE_COUNT=0`——两件均为 `.json` 数据文件（`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B），不在钩子扩展名内。

与 r7 基线一致：936/935/0/1、38 passed、四校验器同末行。注释改动不触碰可运行面。

---

## §4 新指纹（`artifacts/B05/evidence/m2-fix-r8-fp.txt`）

```
FILE=398 BYTES=26348
SHA=05e58b2e2948bd16c3a26442d884f8e688bbedabdd3fd32bc6dfafb8d2f63aca
```

r7 基线 `SHA=0b91ceb51288ec070330e4a758b0a1dac4fbb2b6623626d18014f9d81f6762`；变化来源单一：`WaterfallPage.vue` 12238 → **12133 B**（−105 B，见 §2.3）。文件数 398 与清单字节 26348 未变（无增删文件；清单行宽按 8 位右补，字节位数不变故清单长度不变）。

---

## §5 五项自证

**① 功能完整**：本轮零功能改动，只删一句不可达描述。M2 的交付 seq 证据不动：`node --test` 936/935/0/1（与 r7 同）、waterfall e2e 38 passed（含 seq 118/119、121/122 四例：`paging.spec.js:7/46/69/97/137/178/215`）、四校验器 PASS。不新增、不撤销任何 seq 归属；`m2-seq-table.md` 未动（25 行状态不变）。

**② 模块化**：改动落在既有 `src/web/waterfall/WaterfallPage.vue` 既有方法的注释，依赖方向、分层均未变；文件 12133 B 「≤20000」，`CODE_COUNT=0`；无新文件、无新目录、未改阈值、未用 `--no-verify`。

**③ 禁止补丁套补丁**：不新增实现、不覆写、不加旁路层。`refreshView` 的版本守卫仍是 `:218` 唯一一处，`applyView` 仍是唯一提交点（`:129` 定义、`:219` 调用），删注释不制造第二套语义来源。

**④ 禁止给不存在的东西加判定（本轮重点）**：正是本条驱动本轮。原文「相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退」为**不可达情形**出具了处理承诺：`/api/waterfall/refresh` 每次 POST 由服务端 `snapshot.js` 新建版本号并立即提交，成功响应的 `payload.version` 恒等于「该次刷新产生的版本」＞ 发起时读到的 `wf.version`；同一响应只被 `await` 一次，不存在重放路径。故 `payload.version === this.wf.version` 分支永不可触发，注释所述「幂等接收」既无调用路径也无测试可覆盖——与本项目明令禁止的「为不存在的分支写判定/回退」同形。改后注释只陈述可成立的两条：版本单调分配、`<` 即被更新的刷新取代。`if` 条件本身未改（代码本就只处理 `<`，注释此前却额外声称处理 `===`，属注释越权，收窄后注释与代码一一对应）。

**⑤ 必须留下良好的修改空间**：一处注释、两行内等行数替换、零外部影响（测试、方案、账目、`dist` 均未动）；「刷新版本单调性」这一事实在代码里仍只有 `snapshot.js` 分配 + `:218` 判定两处必要表示，注释不再复述第三遍语义（原「幂等」句即冗余的第三份表述，已删）。

---

## 范围声明

本轮只改 `src/web/waterfall/WaterfallPage.vue` 的 `refreshView` 注释两行，加本报告与 `artifacts/B05/evidence/m2-fix-r8-gate.txt`、`m2-fix-r8-fp.txt`、`m2-fix-r8-size.txt`（体积项补一份原生输出，避免手工转录）。**未动**：测试（含 `paging.spec.js`、`tag-display.spec.js`、`waterfall.spec.js`）、`src/` 其余文件、`src/server/main.js`、`m2-report.md`（§14 表述按一审 N2 由主控另处理）、`m2-seq-table.md`、B04/B05 方案、`fill.json`、`rule-table.md`、`sources/frozen/`、既有审核报告、20 KB 阈值、`playwright.config.js`。未执行 `git commit`／`checkout`／`stash`。
