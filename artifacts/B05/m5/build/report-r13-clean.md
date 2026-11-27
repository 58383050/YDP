# B05 M5 整改报告 r13-clean：清掉指向已删除 store 字段的失效注释

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」，本单派单原文同）。

本单只改注释文字，未改任何可执行行、未新增 import 边、未新增文件。全部输出为实跑结果。

## ① 改前／改后注释原文

### 改前（`src/web/waterfall/similarity-session.js:158-159`）

```
    // 本文档顺序事实由「本次刷新」写入 store（WaterfallPage 刷新成功后才写），
    // 所以必须在 applyToViewers() 之后取，否则拿到的是上一次重建的结果（一审 r12 阻断 1）。
```

### 改后（`src/web/waterfall/similarity-session.js:158-160`）

```
    // 页面 items 由本次刷新更新（applyToViewers() → 订阅者重建视图），所以比较必须在
    // 该 await 之后取，否则拿到的是上一次重建的序；判定用 card-sequence.js 的 orderChanged，
    // 基线存本会话 baselines，不经 store（一审 r12 阻断 1）。
```

改后三条陈述逐条对得上现行代码：

- `applyToViewers()` 即视图重建入口：`src/web/waterfall/similarity-session.js:45-57`（订阅者逐个 `await cb()`，返回非 `true` 即整体未应用）。
- 判定点 `orderChanged`：`src/web/waterfall/card-sequence.js:12-15`；本文件第 13 行 import 同一函数。
- 基线存储 `baselines`：`src/web/waterfall/similarity-session.js:29`（`const baselines = new Map()`）、写入 `:222`（`similarity-started` 取基线）、读取与清除 `:161`／`:164`。

### 代码行未动的证据（改后原文，`src/web/waterfall/similarity-session.js:161-166`）

```
 161:     const before = baselines.get(artistId);
 162:     const after = sequenceProvider?.(artistId) ?? [];
 163:     const reordered = before ? orderChanged(before, after) : false;
 164:     baselines.delete(artistId);
 165:     const detail = { artistId, roundId, reordered, completedSeq: fact.completedSeq };
 166:     commitConsumption({ artistId, detail });
```

这六行与改动前读取到的同号内容逐字一致。补充说明取证口径：该文件在 git 中为未跟踪状态
（`git status --porcelain -- src/web/waterfall/similarity-session.js` 输出 `?? src/web/waterfall/similarity-session.js`），
故无 `git diff` 基线可比；改动前后对照以上方两段原文为准。改动由单次 `apply_patch` 作用于该文件的两行注释完成，
本次作业未编辑其他任何文件。

## ② 两条 `rg` 实际输出

### 2.1 `rg -n "setWaterfallOrderChanged|waterfallUi\.orderChanged" src tests`

改前：

```
（无输出）
EXIT=1
```

改后：

```
（无输出）
EXIT=1
```

`EXIT=1` 为 `rg` 的「无匹配」退出码。即：已删除的 store 字段/方法在 `src/`、`tests/` 中已无任何引用，
无需按「可执行代码命中即停手」分支上报。

### 2.2 `rg -n "store" src/web/waterfall/similarity-session.js`

改前：

```
158:    // 本文档顺序事实由「本次刷新」写入 store（WaterfallPage 刷新成功后才写），
EXIT=0
```

改后：

```
160:    // 基线存本会话 baselines，不经 store（一审 r12 阻断 1）。
EXIT=0
```

命中性质：唯一命中在**注释**，且改后表述为**否定**（「不经 store」），与现行实现一致；
该文件没有任何可执行代码引用 store。故不存在需主控裁定的「可执行代码命中」。

## ③ 两个 `node --test` 实际输出

### 3.1 四文件逐文件（tests / pass / fail / skipped / exit）

```
tests/unit/web/689-document-reorder.test.js | ℹ tests 4 | ℹ pass 4 | ℹ fail 0 | ℹ skipped 0 | exit=0
tests/unit/web/689-card-sequence.test.js | ℹ tests 3 | ℹ pass 3 | ℹ fail 0 | ℹ skipped 0 | exit=0
tests/unit/waterfall/similarity-session.test.js | ℹ tests 4 | ℹ pass 4 | ℹ fail 0 | ℹ skipped 0 | exit=0
tests/unit/waterfall/689-reorder-fact.test.js | ℹ tests 2 | ℹ pass 2 | ℹ fail 0 | ℹ skipped 0 | exit=0
```

四文件合并跑（同一批文件一次 `node --test`）的末段：

```
ℹ tests 13
ℹ suites 0
ℹ pass 13
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 317.0665
EXIT=0
```

### 3.2 全量 `node --test`

```
ℹ tests 1199
ℹ suites 0
ℹ pass 1198
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 37352.479
EXIT=0
```

## ④ 单文件体积

命令：

```powershell
$ext = @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html')
Get-ChildItem src,tests -Recurse -File | Where-Object { $ext -contains $_.Extension.ToLower() -and $_.Length -gt 20000 }
```

实际输出：

```
COUNT=0
```

扫描范围 `src`＋`tests` 共 572 个文件。`src/web/waterfall/similarity-session.js` 当前 13277 B。

## ⑤ 最高要求五项逐条自证

1. **功能完整**：本单是 B05 M5 的注释一致性整改（r13-clean），不新增/变更任何 seq 行为；其义务段
   「注释必须与现行实现相符」以 `src/web/waterfall/similarity-session.js:158-160`（改后原文）＋
   `rg -n "store" src/web/waterfall/similarity-session.js` 仅剩否定式一条为证；相关 seq（689/1068）行为未变，
   证据为 ③ 中四个用例文件 13/13 pass 与全量 1198 pass / 0 fail。
2. **模块化**：未新增 import 边（该文件 import 仍为 `src/web/waterfall/similarity-session.js:11-13` 三条：
   `similarity-model.js`、`similarity-api.js`、`card-sequence.js`），未新增 `extends`，未新增或读写任何模块级可变状态
   （`baselines` 为既有函数内闭包状态，本单未动其读写行 `:29/:161/:164/:222`）；
   单文件 13277 B ≤ 20000 B，`COUNT=0`。
3. **禁止补丁套补丁**：改的是原注释本身，未新建文件、未加旁路或兼容层；判定权威实现仍唯一在
   `src/web/waterfall/card-sequence.js:12` 的 `orderChanged`，注释只是指向它。
4. **禁止给不存在的东西加判定、校验**：本单删掉对已删除机制（store 写入顺序事实）的描述，属**减少**虚构表述；
   未新增分支、校验、公开面或回退路径，未新增任何可执行行（改动行全为 `//` 注释）。
5. **必须留下良好的修改空间**：同一事实（顺序基线从哪来、在哪比）现只在该处注释表述一次并与代码同源；
   后续再改判定位置只需同步这一处注释，不牵涉其他文件。

未新增 import 边、未新增可执行行：①改后代码区 `:161-166` 与改前逐字一致；②import 仍为 `:11-13` 三条；
③`rg` 未发现任何新增引用点；④全量用例数与 pass 数（1199/1198）与改动前基线同量级，无新增用例。
