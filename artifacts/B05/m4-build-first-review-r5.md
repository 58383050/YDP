M4_BUILD_FIRST_REVIEW_INC: PASS/1

# B05 M4 施工增量一审 r5（S-05 列数档／S-06 迟到译表）

日期：2026-11-17。对象＝整改 r4（`artifacts/B05/m4-build-remediation-r4.md`，自述 `S-05 CLOSED / S-06 CLOSED`）针对二审全量 r4（`artifacts/B05/m4-build-second-review-r4.md` §1.3／§1.4，`FAIL/2`）两条阻断的修复。

**本轮是增量一审：只判整改 r4 的改动面与已闭合项是否被破坏，不是全量基线重审。PASS 之后仍须二审增量＋二审全量；本报告不构成 M4 收口，也不构成功能已实现。**

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## §0 判定对象与候选一致性

整改 r4 声明的改动面为四个文件＋两份报告。本席逐字节核对：

| 文件 | 字节 | SHA-256 | 与整改 r4 §0 登记 | mtime |
|---|---:|---|---|---|
| `src/web/shell/SettingsDialog.vue` | 9438 | `6dce6faaaf5c448c6846b926790998ad6cdbb613a0c94c6105fa8307e65ec20d` | 一致 | 2026-11-17 04:35:34 |
| `src/web/main.js` | 4717 | `528d79b685f870a2eed3321862a1190fefc06c6507fecddce029fb768b26e116` | 一致 | 04:35:35 |
| `tests/e2e/waterfall/tag-display.spec.js` | 9667 | `798772db5d9ed2fef1773e31c139f9068d68bd9d738f71555697e406ccf78a9c` | 一致 | 04:35:45 |
| `tests/e2e/waterfall/waterfall.spec.js` | 19939 | `94ec932f0a34978268c1b36204157c4f4503797aa67d61c95dc8323cc0c7586a` | 一致 | 04:37:03 |
| `artifacts/B05/m4-build-report.md` | 27555 | `1012c6989ce2880cd801fd817a48b570458b13325c70c1e3c15f2dd98f330d50` | 一致 | 04:57:19 |

`src/`、`tests/` 下 2026-11-17 04:00 之后被写的文件只有上表前四件（扫描 `Get-ChildItem src,tests -Recurse -File | ? LastWriteTime -gt 04:00`），**无第五个产品文件**。方案 v3.2 未变：`63664 B / 443 行 / ccc746ce…104d29`，mtime 停在 02:51（§7 实算）。

`dist/web` 在 04:36 随本轮重建（`index-CMp_GXkN.js` 406061 B），属 `.gitignore:15` 的构建产物；e2e 静态根即 `tests/e2e/fixtures/waterfall-env.js:40-47`，本轮定向探针跑的就是这份产物（§2.4、§4.5）。

---

## §1 S-05：697 原有合法列数档是否恢复

### 1.1 原件核对

冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`：

- `:8751` `const allColList = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20];`
- `:8752` 只在 `settings.masonryLayout == "virtual"` 分支按窗口宽过滤；其余布局用全表。本工程已选单一 Grid 布局（`construction-plan.md:480/:599`），窗口过滤不适用，故固定档全部保留。
- `:8833-8835` 把 `col[0]` 直接写入 `settings.selectedColumn`，即这些值都是真实可选档，不是展示文案。

### 1.2 当前实现

- 单一控件、单一名单：`src/web/shell/SettingsDialog.vue:15-25` 只有一组 `input[name="wf-columns"]`；`:76` 的 `COLUMN_VALUES` 与原件 `:8751` 逐值一致；`:77-80` 由同一份值集派生选项（0＝自动，其余「N 列」）。
- 唯一权威仍是 `ui_pref`：`:131-139 loadColumns` 读 `/api/ui-prefs/waterfall_columns`，`Number.isInteger(n) && n >= 0` 时回填，>8 值不再被压回 0；`:146-162 saveColumns` PUT 同一键，**仅 `res.ok` 后**才 `bumpColumnsRevision()`（`:158`），失败分支只写如实文案并 return。
- 服务端上限未动：`src/server/waterfall/prefs.js:41-44` 仍接受所有 `>=0` 整数并原样落库，未加天花板。
- 消费方重读未变：`src/web/shell/store.js:301-307` 仍是无值计数信号；`src/web/waterfall/WaterfallPage.vue:132` 订阅后 `:179-185 fetchColumns` 重读同一偏好（0／缺失＝null＝断点表）。
- 无第二个列数控件：`rg -n "wf-columns|columnOptions|列数" src/web src/server` 只命中设置面这一组、模型注释与消费者，没有第二套单选项/滑块。

### 1.3 本席实跑（DOM 实际值集 vs 原件）

同一份探针读冻结原件 `:8751` 与页面真实 DOM，并链路走到最高档 20：

```text
COLUMNS_RANGE {"frozen":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"ui":[0,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20],"missing":[],"extra":[],"radioCount":16,"layoutControls":17}
COLUMNS_20 {"autoTracks":"repeat(3, 1fr)","msg":"列数已保存","applied":"repeat(20, 1fr)","afterReload":"repeat(20, 1fr)","backfillChecked":true,"backToAuto":"repeat(3, 1fr)"}
```

`missing=[] / extra=[]` 即二审 r4 §1.3 的 7 个缺失档（9、10、12、14、16、18、20）全部恢复。`layoutControls=17`＝16 个单选项＋`columns-save` 按钮（`data-testid^="columns-"` 的前缀计数），没有第二组控件。20 档：保存成功 → 即时 `repeat(20, 1fr)` → 刷新仍 20 → 重开设置回填选中 → 回自动恢复断点表 `repeat(3, 1fr)`。

### 1.4 测试核对

`tests/e2e/waterfall/waterfall.spec.js:335` 的期望值集与原件 `allColList` 相同；`:339-370` 用 `evaluateAll(...).toEqual(COLUMN_VALUES)` 做**整表逐值相等**（同时锁定个数、顺序与无重复），再走 `columns-12` 的选择 → 保存 → 即时 12 列 → reload 仍 12 列 → 重开设置 `columns-12` 已选中 → 回自动恢复 3 列。断言没有被放宽：整改删掉的是与值集相等重复的 `count` 断言，`toEqual` 本身已覆盖长度，属于减重复不是减强度。

本席实跑该文件（`697` 用例在内）为 `22 passed (14.0s)`，见 §4.3。

### 1.5 判定

**S-05 闭合。** 逐条回答派单 I1：

1. 单一控件内已恢复原件全部 16 档，差异为空；无需「删档」依据（因为没有删档）。
2. `0`＝自动、`ui_pref` 唯一权威、保存成功才发无值信号、消费方重读，四条都未变（§1.2）。
3. `loadColumns` 读回 20 时控件显示为选中项（`backfillChecked=true`）。
4. 服务端上限未改小、未删合法档、未新增第二个设置控件（§1.2、§1.3）。
5. 测试已把错误的「选项数=9」改为完整值集，并覆盖 >8 档的选择／即时渲染／刷新保持／回填（§1.4）。
6. 本席自己的比对与 >8 实跑见 §1.3。

---

## §2 S-06：迟到译表是否还会改写已选文本

### 2.1 契约

G-CAND-46（seq 41）要求「选择文本时不跳变」；方案 v3.2 `:253`、`:335` 要求启动预热完成后再渲染。二审 r4 §1.4 的解除判据是：在现有启动装配职责落实「预热完成后再创建可交互根实例」，迟到译表不能再改写已选标签／选区；失败仍显示原文、入口可用，不修成永久等待／永久不显示；不引入第二词典、后置选区修补或并行覆盖层。

### 2.2 当前实现

- `src/web/main.js:40-46`：`await loadTheme()` → `await initBindings()` → **`await ensureTags()`（:45）** → `new Vue(...)`（:46）。取表在根实例创建之前完成，挂载后不再有第二次换表。
- `src/web/waterfall/tag-cn.js:10-11` 是纯查表；`:15-24` 是唯一起点与唯一写点：`:18` 非 2xx 直接 return，`:20` 成功才整体换表，`:21-23` 异常吞掉保持空表。全仓 `state.map` 写入只有 `:20` 一处，`ensureTags` 的生产调用只有 `main.js:45` 一处。
- 消费面只有 `src/web/waterfall/PreviewToolbar.vue:94-95`（`tagRows` 读 `translate(tag)`），原文恒显、译名为空只显原文。
- 无第二词典：`rg -n "tag-cn|tagCN" src/server` 只有唯一只读端点 `src/server/waterfall/routes.js:81-83`；`rg -n "getSelection|selectionchange|selectionStart|selectionEnd|词典|dictionary" src/web src/server` 在 `src/web` 零命中（仅服务端拼音词典来源注释），说明没有后置选区修补。
- 无并行覆盖层：标签区仍是唯一展示位，没有第二个渲染层或后置替换逻辑。

### 2.3 失败即放行的判据

`ensureTags` 的三条可观测失败都 resolve 而非悬挂：非 2xx（`:18`）、fetch reject（`:21-23`）、`res.json()` reject（同 catch）。页面因此在失败后照常创建根实例、只显原文。本轮**没有新增超时**；连接被接受后永不响应属「挂死」而非「失败」，与既有启动合同（`loadTheme`／`initBindings` 的 await）同型，不为它新造回退分支（第 4 项）。500 分支已由独立用例实跑（§2.5）。

### 2.4 本席定向复现（挂起取表 → 交互边界 → 释放 → 选中）

探针跑 e2e 同一 `dist/web` 与进程内真服务，`tag-cn` 路由挂起，释放后再选中标签并等 600 ms：

```text
LATE_TAG_BOUNDARY {"whileHeld":{"items":0,"preview":0}}
LATE_TAG_SELECTION {"before":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"},"after":{"text":"touhou [ 东方 ]","selected":"touhou [ 东方 ]"},"unchanged":true}
```

挂起期间卡片与预览都不存在（没有「先选原文、后到译文」的窗口）；释放后首帧即含译名，选中后的文本与 `Selection` 在 600 ms 后逐字不变。

对同一服务产物的结构核对也成立：`dist/web/assets/index-CMp_GXkN.js` 中 `am` 即 `ensureTags`（定义处含 `fetch("/api/waterfall/tag-cn")` 与 `Ao.map=t`），启动函数为 `async function JC(){const e=await Hf();await Wh(),await am(),new w({...})}`——`await am()` 严格先于根实例构造 `new w(...)`；这不是只凭源码推断。

失败分支同探针另一页：`tag-cn` 固定 500。

```text
TAG_FAIL_BRANCH {"tagText":"touhou","opens":[["https://yande.re/post?tags=touhou","_blank","noopener"]],"interactive":true}
```

原文如实显示、无伪造译名、标签入口可点并打开平台标签页、页面可交互。

### 2.5 测试核对

- `tests/e2e/waterfall/tag-display.spec.js:70-108`：挂起取表 → 断言卡片/预览为 0 → 释放 → 首帧 `touhou [ 东方 ]` → 选中 → 等 300 ms → 文本与 `Selection` 逐字等于 `before`。时序被真实固定，不是「快速成功后的静置」。
- `:110-131`：独立失败用例，500 后仍可交互、原文无方括号、点击标签确有外链调用。
- 文件其余既有用例（`41 保留原文`、未映射、选文不跳变、51、1040、seq 2/5/6）在本轮 `11 passed (10.3s)` 中全绿；因 B05 目录未提交、无 git 基线可 diff，其正文是否逐字未改只能以整改 r4 §3 的记录为据，本席不把这一点当功能证据。

### 2.6 判定

**S-06 闭合。** 逐条回答派单 I2：

1. 启动装配已在 `main.js:45` 落实「预热完成后才 `new Vue`」；唯一换表点（`tag-cn.js:20`）因此必然早于任何标签渲染，迟到译表在结构上不存在。
2. 失败分支仍显示原文、入口可用、页面可交互；放行判据是非 2xx／fetch reject／JSON reject 三条（`:18`、`:21-23`），没有永久等待分支，也没有永久不显示。
3. 未引入第二词典、未做后置选区修补、未加并行覆盖层（§2.2 的零命中检索）。
4. 新用例真固定「挂起→边界→释放」时序并断言文本与 `Selection`；失败分支有独立用例（§2.5）。
5. 本席定向复现的 before/after 与失败分支见 §2.4。

---

## §3 I3：已闭合项是否被破坏

本轮四个改动文件不含下列文件；其 mtime（`PreviewDialog.vue` 03:25:42、`PreviewImage.vue` 03:26:44、`hd.js` 02:50:08、`preview-model.js` 01:53:53）全部早于 04:35 改动集，代码形态也逐一复核仍在：

| 已闭合项 | 当前落点 | 复核要点 |
|---|---|---|
| S-01 请求代次资格 | `src/web/waterfall/PreviewImage.vue:43`（`reqSeq`）、`:63`（销毁自增）、`:71-73`（`isCurrent` 唯一判定）、`:90`（领取代号）、`:94/:100/:103`（成功、blob、失败三路共判） | A→B→A 不复活；旧代成功不建 URL；关闭即失效 |
| S-02／S-03 内容权威、不缺页偷换 | `src/server/preview/hd.js:88-97`（先按字节定格式，再判动画）、`:108-111`（页索引）、`:122-125`（缺目标页＝候选不可用，不拿 p0 顶替） | HTTP 声明/扩展名不覆盖内容；缺页如实失败 |
| S-04 静默窗口＋无动作键也重设 | `src/web/waterfall/PreviewDialog.vue:164-171`（`passGate` 单点）、`:172-187`（`onKeyup`：`:181` 先重设门，`:182` 才过滤动作键） | 键/轮两通道各一门；q 等无动作键同样延窗；Esc 走关闭分支 |
| F-1 FitToPage 切图不改缩放态 | `src/web/waterfall/PreviewDialog.vue:142-149`（`step` 不写 `scaleOn/scaleMode`）、`:147-148` 注释与守卫 | 切图只换索引；放大非 FitToPage 仍由 `canNavigate` 拦下 |
| F-2 zoom-out 归零角度与位移 | `src/web/waterfall/PreviewDialog.vue:129-133`（`resetAngle`＋`resetOffset` 同一写点）、`src/web/waterfall/preview-model.js:33-36`、`src/web/waterfall/PreviewImage.vue:80-83` | 角度与位移都归零；无第二条归零入口 |

**I3 未被破坏。**

---

## §4 I4 与 gate 实输出

### 4.1 改动面

代码/测试改动只含 §0 表的前四件（两件产品＋两件 e2e），另有一件报告相关（`m4-build-report.md`，整改 r4 §0 登记为 697／B05-R3 相关行同步）；04:00 后无第五个 `src/`／`tests/` 文件。`dist/web` 是构建产物（`.gitignore:15`），仅作 e2e 静态根。除该报告文件外未改 `ledger/`、方案、其他既有报告，也未改 `prefs.js`、`layout-model.js`、`tag-cn.js`、`PreviewToolbar.vue`、`WaterfallPage.vue`。

### 4.2 `node --test`

```text
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
EXIT=0
```

### 4.3 两个指定单文件 e2e

```text
tests/e2e/waterfall/tag-display.spec.js => 11 passed (10.3s) | EXIT=0
tests/e2e/waterfall/waterfall.spec.js  => 22 passed (14.0s) | EXIT=0
```

运行形态：两个 spec 各自经 `waterfall-env.js` 起进程内服务、只用 `env.baseUrl`，不消费配置里的 `webServer`；本机 `taskkill` 权限受限会让全局 `webServer` 拆卸超时（整改 r4 §5.2 已如实登记），故本次用 `%TEMP%` 下的临时 Playwright 配置（同 `testDir`／同 chromium＋chrome 项目，仅去掉无人消费的 `webServer`）实跑，用例与断言未改。

### 4.4 单文件体积

```text
CODE_FILES=423
OVER_20000_COUNT=0
```

最大为 `tests/e2e/waterfall/waterfall.spec.js` 19939 B（观察 O-1）。

### 4.5 四校验器

```text
node tools/verify-batch-plan.mjs   => EXIT=0 | PASS V1–V7
node tools/verify-schedule.mjs     => EXIT=0 | PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 => EXIT=0 | PASS BATCH-TABLE B05
node tools/verify-readers.mjs      => EXIT=0 | PASS ZERO-READER keys=951
```

### 4.6 方案指纹

未变（§7 实算）。

---

## §5 观察

**O-1（本轮新增，非阻断）** `tests/e2e/waterfall/waterfall.spec.js` 现为 19939 B，距 20000 B 硬限仅 61 B。本轮把 697 的整表值集断言与 >8 链路加进来后已近满。当前 cap 满足（`OVER_20000_COUNT=0`）、不阻断；但下一次对该文件做功能增量时应按功能边界拆分（例如把 697 列数用例独立成 spec），不得压缩、代码生成或 `--no-verify` 绕过。

其余未见由本轮改动直接引出的新缺陷。

---

## §6 五项逐条表态

1. **功能完整 — 成立。** S-05、S-06 各有关闭证据：`SettingsDialog.vue:76-80` 与原件 `:8751` 逐值一致，实跑 `missing=[]` 且 20 档全链路生效；`main.js:45` 把唯一换表点排在挂载前，实跑挂起期无交互边界、释放后选中文本与 `Selection` 不变，失败分支原文可用。697 与 B05-R3 的交付行已同步（`m4-build-report.md:33/:52`），本轮 e2e 覆盖未减少（22＋11 全绿）。
2. **模块化 — 成立。** 未新建模块/文件、未新增 `extends`、未新增模块级可变状态持有者（列数信号仍是 `store.js`、词典状态仍是 `tag-cn.js` 已登记持有者）；消费方只经导出面（`bumpColumnsRevision`／`ensureTags`／`translate`）。全部文件 < 20000 B。
3. **禁止补丁套补丁 — 成立。** 697 只有一份选项值集与一条 PUT→无值信号→重读链路；译表只有一个写点（`tag-cn.js:20`）和一个起点（`main.js:45`）。无覆写、旁路、兼容层或后置修缮。
4. **禁止给不存在的东西加判定、校验 — 成立。** 未新增公开参数/导出/端点；失败放行复用 `tag-cn.js` 既有判据，未新增超时或「未来可能」回退；列数保存仍只在真实失败时显示失败。
5. **必须留下良好的修改空间 — 成立（附 1 条观察）。** 697 的改动是一个常量数组，S-06 的改动是一行 `await`；测试只改错误预期并补两条针对性用例。唯一余量提醒见 O-1。

---

## §7 指纹实算与收尾自检

方案指纹（本席重新计算，未读整改报告结论）：

```text
PATH  artifacts/B05/m4-plan.md
BYTES 63664
LINES 443
SHA256 ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29
```

与派单给出的 v3.2 指纹逐字一致；mtime 02:51:50，早于本轮改动集，方案未被改。

候选一致性：四个代码/测试文件与 `m4-build-report.md` 的 SHA-256 均与整改 r4 §0 登记逐字一致（§0 表），报告写出后无二次编辑。

写入自检：

- 本席唯一手工撰写/编辑的仓库文件是本报告。
- 为跑两个指定 e2e 使用了 `%TEMP%` 下的临时 Playwright 配置（不落仓库，只去掉无人消费的 `webServer`）。
- 两个 e2e 的 `proof.js` 夹具按其既有设计自动落图 33 张到 `artifacts/B03/screenshots/tag-display/`（11）与 `artifacts/B03/screenshots/waterfall/`（22），同名文件按夹具既定行为覆盖，是运行指定用例的机械副产物；本席未手工编辑任何文件。
- 未改 `src/`、`tests/`、`ledger/`、方案与既有报告；未提交；未连生产。

记录层提醒（非本轮观察、不计观察数）：`artifacts/B05/m4-build-report.md:63` 仍写「新增文件最大 `PreviewDialog.vue` 9414 B」，该文件当前为 10322 B（03:25:42 的 S-04 整改后变大）。不影响功能与 gate，建议下次回填时订正。

**本轮为增量一审。PASS 之后仍须二审增量＋二审全量；三者为 M4 收口的必要条件，本报告不得引作收口依据。**

结论：S-05、S-06 两条阻断闭合；I3 已闭合项未被破坏；gate 全绿；1 条观察不阻断。`M4_BUILD_FIRST_REVIEW_INC: PASS/1`（增量；不等于收口）。
