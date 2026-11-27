FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审增量 r10

本轮基线为本会话一审增量 r9（`artifacts/B05/m2-first-review-r9.md`，`PASS/0`，观察 N1：`WaterfallPage.vue:216-217` 注释声称「相等＝同一版本重复提交，按幂等接收」，而该态在现契约下不可达），对象是整改 r8（`m2-fix-r8.md` ＋ `artifacts/B05/evidence/m2-fix-r8-{gate,fp,size}.txt`）。只判 N1 是否闭合、代码是否零改动、改动面是否只有这一处、gate、是否新引入；不重判 25 行全量表、不填 G 行终态、不审方案语义。

**结论**：N1 **闭合**。改后注释只剩两条可成立事实（版本由服务端单调分配；`payload.version < this.wf.version` ＝ 已被更新的刷新取代 → 整份丢弃、不提交、不清提示），「相等／幂等接收」措辞全文件零残留（`grep "相等\|幂等\|重复提交\|重复写入"` 无命中）。代码零改动：`:218` 与 `:223` 与 r9 时点逐字相同，判据行号未漂移；`src,tests` 04:30 后只有 `WaterfallPage.vue` 一件被写（12238 → 12133 B，−105 B ＝被删 35 字 ×3 字节）。gate 与 r9 基线一致（936/935/0/1、38 passed、四校验器同末行、`CODE_COUNT=0`），指纹开／收同为 `05e58b2e…3aca`。阻断 0，非阻断观察 2 条（§5）。

## §1 增量资格／指纹

- 增量资格：基线是本会话上一轮 `PASS/0` 的观察项（r9 §7 N1，报告 `:238` 起），对象是整改方按该观察自行收口的注释替换；不是整改自述，也不是新需求。
- 范围按派单限定五项：N1 闭合、代码零改动、改动面、gate、新引入。方案（`construction-plan.md` 147006 B）、账目（`m2-seq-table.md` 13224 B）、`m2-report.md`（§14 表述按 r9 N2 由主控另处理）本轮均未动。
- 指纹（开审），亲跑 `node D:/tmp/b05-fp.cjs`：

```text
FILE=398 BYTES=26348
SHA=05e58b2e2948bd16c3a26442d884f8e688bbedabdd3fd32bc6dfafb8d2f63aca
```

与 `m2-fix-r8.md` §4、`evidence/m2-fix-r8-fp.txt` 逐字一致；r9 基线为 `0b91ceb5…6762`。

## §2 N1 闭合

### 2.1 改前（r9 时点，`WaterfallPage.vue:216-217`）

```js
        // 快照版本由服务端单调分配：小于已提交版本＝已被更新的刷新取代，整份丢弃（不提交、
        // 不清提示）；相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退。
        if (payload.version < this.wf.version) return;
```

### 2.2 改后（现文件同位置，仍两行、行号不变）

```js
        // 快照版本由服务端单调分配：小于已提交版本＝已被更新的刷新取代，整份丢弃（不提交、
        // 不清提示）。
        if (payload.version < this.wf.version) return;
```

逐字复核（`repr` 输出）：`'        // 快照版本由服务端单调分配：小于已提交版本＝已被更新的刷新取代，整份丢弃（不提交、'` ／ `'        // 不清提示）。'`——句号已接在「不清提示）」后，无悬空标点、无第二句。

### 2.3 只陈述可成立事实

| 保留的陈述 | 可证来源 | 实测 |
|---|---|---|
| 版本由服务端单调分配 | `src/server/waterfall/snapshot.js:47` `version: (current?.version ?? 0) + 1`，唯一分配点 | 连续四次 `/refresh` 取到 2/3/4/5（r9 §2.4 实测） |
| 小于已提交版本＝已被更新的刷新取代 | `wf.version` 唯一写入点 `:137` 只接受已应用载荷的版本；`seek` 回显同一版本、从不推进 | r9 §2.1 B 场景：旧 v2 到达时 `wf.version=3` |
| 整份丢弃（不提交、不清提示） | `:218` 早退在 `:219` `applyView` 之前；`refreshError=''` 在 `:221`，只有走完 `applyView` 才到 | r9 §2.1：`version` 仍 3、`items` 40、`error` 空 |

### 2.4 不可达表述已清零

```text
$ grep -n "相等\|幂等\|重复提交\|重复写入" src/web/waterfall/WaterfallPage.vue
（无输出，RC=1）
```

`<` 与 `===` 之间的空档不再被注释声称已处理：注释止于 `<` 情形，代码也只处理 `<`（相等即落空、直入 `applyView`），二者一一对应。r9 N1 指出的「为不可达态出具处理承诺」已消除。

### 2.5 结论

N1 **闭合**。无新增承诺、无遗漏必要说明；「相等」语义不再由注释冒充已实现。

## §3 代码零改动与改动面

### 3.1 判据行逐字未动

派单指定的 grep（原文）：

```text
$ grep -n "payload.version\|ownerVersion" src/web/waterfall/WaterfallPage.vue
137:      setWaterfallView({ viewId: payload.viewId, version: payload.version, page: payload.page });
161:      const ownerVersion = this.wf.version;
170:        if (this.wf.version !== ownerVersion) return;
176:        if (this.wf.version !== ownerVersion) return;
206:      const ownerVersion = this.wf.version;
218:        if (payload.version < this.wf.version) return;
223:        if (this.wf.version !== ownerVersion) return;
```

`:137` 是 store 写入时把 `payload.version` 当值用（r8 报告 §2.2 的 grep 用四条精确模式，故未列出），不是第二处判据；版本判据仍只有 `:218`（成功）与 `:223`（失败），`seekTo` 的两条仍 `:170`／`:176`。

九处锚点逐行比对（现文件 vs r9 时点读取值），全部 `OK`：`:22` 模板末页入口、`:134` 唯一 items 写、`:137` 唯一 `setWaterfallView`、`:158` 在途锁、`:161`／`:170`／`:176`（`seekTo`）、`:218`／`:223`（`refreshView`）。行号未漂移 ⇒ 未插行、未删行（等行数替换）。

### 3.2 字节账

- 文件 `12238 → 12133 B`，差 **−105 B**。
- 被删文本 `；相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退`：`len=35` 字符，UTF-8 `len(encode)=105` 字节，与差值精确相等（实测脚本输出 `CHARS 35 BYTES 105`）。
- 结论：除该句删除与句号移位外没有其他可测差异。**局限**：本仓 `src/` 未跟踪、r9 时点整文件副本未留存，故无法对 r9 做整文件字节 diff；此处以「行号锚点全部未漂移＋字节差精确等于删除文本＋九处关键行逐字相同」三证替代。

### 3.3 改动面（独立核）

```text
$ find src tests -newermt "2026-11-16 04:30" -type f
src/web/waterfall/WaterfallPage.vue
```

- `WaterfallPage.vue` 12133 B @**04:41:18**（本轮唯一被写文件）。
- `tests/e2e/waterfall/paging.spec.js` 13403 B @**04:25:51**、sha16 `176d057ab1a5c844`、前 10408 B 前缀 `20480bef217c72da`——与 r9 记录同值，未写。
- `tests/e2e/waterfall/waterfall.spec.js` 14284 B @**02:57:31**，未写。
- `dist/web` 未重建（`index-Dx12Qgtr.js` 359528 B @04:26，仍含 `version<this.wf.version`；`grep -c "单调分配"` = 0，打包已剥注释），故 e2e 跑的是与 r9 同一份产物、行为面等价。

## §4 gate 原文

### 4.1 `node --test`

```text
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17629.8897
EXIT=0
```

### 4.2 waterfall E2E

```text
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r10pw
  ok 38 [chromium] › tests\e2e\waterfall\paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用 (2.1s)

  38 passed (20.5s)
EXIT=0
```

`--list`：`7/46/69/97/137/178/215` 共 7 例，行号与 r9 一致（测试未写）。

### 4.3 四支校验器

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=863
```

### 4.4 体积（钩子口径）

```text
388749  src\server\tag-cn.json
266981  src\server\pinyin-table.json
ALL_COUNT=2  CODE_COUNT=0
```

### 4.5 指纹（收尾）

```text
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=05e58b2e2948bd16c3a26442d884f8e688bbedabdd3fd32bc6dfafb8d2f63aca
```

与开审一致（本轮只新增本报告，未改源码／测试／记录层）。

## §5 自检

- **只读（口径）**：本轮开审后仓内新增的非截图文件只有本报告一件；`04:42` 起的同一时间窗内另有整改 r8 自己写入的 `m2-fix-r8.md` 与 `evidence/m2-fix-r8-{gate,fp,size}.txt`（04:43—04:44），不属本轮写入。E2E 按套件既定行为重写了 `artifacts/B03/screenshots/` 下的 38 张用例截图，这些路径在 HEAD 未跟踪（`git ls-files` 命中 0），不产生已跟踪文件的字节变更，也不进指纹清单（指纹只走 `src,tests`）。探针类脚本本轮未新建（只复跑 `D:/tmp/b05-fp.cjs`）；未 `git commit`／`checkout`／`stash`；未改 20 KB 阈值；未覆盖 r1—r9 既有报告；未改 `playwright.config.js`（E2E 统一 `--output=D:/tmp/b05-r10pw`）。
- **未做**：未重判 25 行全量表、未填 G 行终态、未审方案语义、未处理 r9 N2（`m2-report.md` §14 表述，派单未含）、未扩边到 M3。
- **亲跑清单**：指纹开／收各一次；`grep -n "payload.version\|ownerVersion"`；`grep "相等\|幂等\|重复提交\|重复写入"`；九处锚点逐行比对；被删文本字节计数；`find -newermt 04:30`；`stat` 三个文件；`paging.spec.js` sha16／前缀；`grep -c "单调分配" dist`；`node --test`；waterfall E2E 全量；`--list`；四校验器；体积机检；`m2-fix-r8-{gate,fp,size}.txt` 逐份核对。
- **非阻断观察（2 条）**：
  - O1（记录层）：`evidence/m2-fix-r8-size.txt` 为体积机检直出，带 UTF-8 BOM 且 CRLF 行尾（`b'\xef\xbb\xbfALL_COUNT=2\r\n'`）。内容与实测一致，不影响判读；若日后机读该文件需去 BOM。
  - O2（口径）：派单指定的 `grep -n "payload.version\|ownerVersion"` 会额外命中 `:137`（`setWaterfallView` 传值处），这是合法命中而非多余判据；判据本身仍只有 `:218`／`:223`（`refreshView`）与 `:170`／`:176`（`seekTo`）。
