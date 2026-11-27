# B05 M6 批次收口登记 · 一审 r1

> 审期：2026-11-23　席位：一审（与作者不同会话）　写入范围：仅本文件。
> 判据 = 项目最高要求之①功能完整 ＋ ②模块化四子条（2026-11-23 放宽裁定：本轮只看功能＋模块化，记录层散文微瑕挂账不阻断，仅本次有效）；3—5 挂账不阻断。
> 审核方式：逐项亲跑命令、亲读代码与原件；不采信登记自述，不重开 M1—M5 已判事项。

## §0 审核对象与指纹（SHA-256 实测）

| 对象 | 字节 | SHA-256 |
|---|---|---|
| `artifacts/B05/m6-stage1-closeout.md` | 4287 | `16561C8EB98EF0D7E40C81144CB1530C8FAD741AD6A2DAF9B9B80A6F7E9606FE` |
| `artifacts/B05/fill.json` | 100109 | `7C1A17E2CE6E9CB495529B62044F7CAD0735390556C31C9C23EE51D25C2B0C47` |
| `artifacts/B05/rule-table.md` | 175836 | `6C4A2E2089FCCE85BA3F5468246B42D62A417095D48BE6A1239D734F433FE5B6` |
| `artifacts/B05/m6/rows-m6-sweep.csv` | 14396 | `2833F7BD5163141E2E8924C9CFF85B3398736825275D4AAE65B7F288FF1EE03E` |
| `artifacts/B05/m6/report-m6-sweep.md` | 1152 | `C997A6895618BE63A06746CF02F4C72AA2C5672740F1BF0881AF01397A6E805C` |

运行环境：Windows / PowerShell 7 / Node v24.21.0。全程只跑不改，未提交、未改阈值。

## §1 E01—E06 逐条核法与实测

### E01 三条件证据亲核 —— **通过（计数项另计入 F-03）**

四校验器末行（本席亲跑）：

```text
PASS V1–V7                                              # node tools/verify-batch-plan.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）               # node tools/verify-schedule.mjs
统计：已实现 112 / 待依赖 29 / 不涉及 3 / 未实现 9
PASS BATCH-TABLE B05                                    # node tools/verify-batch-table.mjs B05
PASS ZERO-READER keys=1214                              # node tools/verify-readers.mjs
```

fill.json 自行重算（不经校验器）：

```text
keys 153
{"已实现":112,"待依赖":29,"不涉及":3,"未实现":9}
```

全量测试（本席亲跑，只跑不改）：

```text
node --test --test-timeout=60000
ℹ tests 1456  ℹ pass 1455  ℹ fail 0  ℹ skipped 1  ℹ duration_ms 35869
```

单文件体积（钩子扩展名口径）：

```text
CODE_COUNT=0
```

结论：①的两项机检（测试 0 fail、体积 0）与②的 gate 与登记一致；③的计数与指针见 F-03。

### E02 CSV ↔ fill 一致性 —— **结构一致；两行证据归属不成立（F-01、F-02）**

- 41 行逐行机检（status＋depends 对 fill）：`DIFF_COUNT 0`，`ROW_COUNT 41`，CSV 分布 `{"已实现":32,"未实现":9}`。
- 41 行 `loc` 引用的文件全部存在（含 `src/server/tag-cn.json`，388749 B）；`test` 列引用的用例文件全部存在。
- 抽查 ≥8 行打开看行内容并核对语义：`WaterfallPage.vue:285-299`（653）、`ArtistPanel.vue:321-370`＋`panel-model.js:64`（669）、`server/waterfall/sort-key.js:55`（643）、`web/waterfall/layout-model.js:65`（664）、`unit/waterfall/sort-key.test.js:117`（674）、`layout-model.js:10`（656）、`integration/waterfall/view.test.js:199`（645）、`e2e/shell/topbar.spec.js:20`（665）、`e2e/waterfall/tag-display.spec.js:152`（1040）。
- 但「文件存在」不等于「证据承载义务」：653、669 两行的 test 列指向的用例正文均未断言本行义务段（见 §2）。

### E03 status 判定抽核 —— **6 行成立，653 / 669 不成立**

抽样并实跑（只跑不改）：

| seq | 义务（`ledger/rules.jsonl` 原文） | 实跑命令 | 结果 |
|---|---|---|---|
| 4 | 黑名单只隐藏不删数据 | `node --test tests/unit/waterfall/filter.test.js` | 12 pass / 0 fail（与 647/656 同批） |
| 643 | 展示来源按 P>Y>D 取时间 | `node --test tests/integration/waterfall/sort-key.test.js` | `✔ 643 展示来源PYD` |
| 647 | p0→p1 连续与簇优先 | 同上 | `✔ 647 p0p1连续与簇优先` |
| 656 | 固有比例跨度 | `node --test tests/unit/waterfall/layout-model.test.js` | pass |
| 674 | 漏抓/补录不临时置顶 | `node --test tests/unit/waterfall/sort-key.test.js` | `✔ 674 不置顶` |
| 85 | 默认键位＋冲突校验后可改（预览键生效） | `node --test tests/unit/web/hotkeys.test.js` | 5 pass / 0 fail |

653、669 的义务段没有断言承载，见 F-01、F-02。

### E04 未实现 9 行归属 —— **8 行相符，1 个本批死指针未清零（F-03）**

9 行逐行核对（fill.json）：

```text
652→@B06（下载成功事件→角标即时更新链）      655→@B06（封面图/封面缓存）
673→@B06（逐页单独下载执行体）                1034→@B06（独立下载执行体）
654→@B12（勾选变化触发瀑布流重建/回顶，行为缺口）
657/662/670/671→@B12（构件已缺席、缺负向断言，随全产品回扫补证）
```

依赖点描述与缺口实质相符。全账检索：

```text
rg -n "@B05/M[0-9]" artifacts/B05/fill.json
artifacts/B05/fill.json:186:        "@B05/M4"
```

该行 seq 85 为**活跃 depends 指针**（非历史注记），详情见 F-03。

### E05 登记陈述与事实 —— **4 行相符，M2 行引用状态失真（O-01）；§4 挂账与 m5-closeout 一致**

| 登记 §0 引用 | 实读结论 |
|---|---|
| `m1-second-review-r4.md` | 末行 `SECOND_REVIEW: PASS/0` ✔ |
| `m2-stage1-closeout.md` | 存在；表内「终局审核」写 `二审 r13 §2 逐行实跑`，而 r13 首行/末行为 `SECOND_REVIEW_FULL: FAIL/2`（O-01） |
| `m3-plan-second-review-r7.md` / `m3-build-second-review-r1.md` | `M3_PLAN_SECOND_REVIEW: PASS/0` / `M3_BUILD_SECOND_REVIEW: PASS/17` ✔ |
| `m4-build-second-review-r8.md` | 末行 `M4_BUILD_SECOND_REVIEW_FULL: PASS/27` ✔ |
| `m5-closeout.md`＋`review-m5/B05M5-b751-second-r4.md` / `B05M5-build-first-r43.md` / `B05M5-build-second-r23.md` | `PASS/0` / `PASS/0` / `FAIL/2`（记录层 2 条）✔ 与登记一致 |

§4 挂账（S22-1、S23-1；b751 G1—G21；存量整改 14 条）与 `m5-closeout.md` 逐句一致。

### E06 越界检查 —— **通过**

按 mtime 实查（登记落盘 17:28—17:30）：

```text
17:28 m6/rows-m6-sweep.csv     17:28 m6/report-m6-sweep.md
17:29 fill.json                17:29 rule-table.md
17:30 m6-stage1-closeout.md
```

`src/**`、`tests/**` 当日最后写入为 16:02（M5 fix3 `runner.js`），均在 sweep 之前；`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 仍为 2026-11-10 22:36，未动；`ledger/**` 当日无写入。未发现越界写入。

## §2 缺陷清单

### F-01（阻断）seq 653 标「已实现」但「浏览位置回到顶部」无任何断言承载

- 义务原文（`ledger/rules.jsonl` seq 653 / GM-071）：「主动切换瀑布流严格/宽松筛选模式时，浏览位置回到顶部。」
- 登记自认缺证：`artifacts/B05/m6/rows-m6-sweep.csv` seq 653 note＝「切换入口实测执行window.scrollTo(0,0)；**回顶效果无独立scrollY断言（观察项）**」；fill.json 同。
- 所引两条"证据"都不承载该义务：
  - `tests/e2e/waterfall/restart-strict.spec.js:14` 用例正文断言的是重启后 `strict` 恢复、`items` 40、控件选中态（见 :80—:81），无滚动位置；
  - `tests/e2e/waterfall/paging.spec.js:171` 实为用例 `121/122 旧视图在途页不得回滚新筛选`（:199 的 `page: 1` 是视图数据，不是滚动位置），与 653 义务无关。
- 机检佐证：

```text
rg -n "scrollY" tests/e2e/waterfall/restart-strict.spec.js tests/e2e/waterfall/paging.spec.js
（无匹配，exit=1）
```

影响：①「本批交付的每个 seq 有可运行证据」对该行不成立；「已实现 112」中含 1 行无义务级证据。

### F-02（阻断）seq 669 标「已实现」但「当前瀑布流作品范围不变」零断言，勾选范围仅计数级

- 义务原文（`ledger/rules.jsonl` seq 669 / GM-224）：「画师搜索只筛选画师列表，不改变已勾选画师范围或当前瀑布流作品范围。」
- 所引 `tests/e2e/artist-panel/panel-shell.spec.js:270`（用例名 `66 平台+稳定账号 UID 精确检索并定位…`）正文只断言：命中行数、`/api/artist-panel` 读面 artists/accounts 前后相等（:291—:292）；不涉及勾选集合，更不涉及瀑布流。
- 登记自认缺证：rows CSV seq 669 note＝「**勾选集合未逐字段断言（观察项）**」；且 `rg -n "waterfall" tests/e2e/artist-panel/panel-shell.spec.js` 无匹配（exit=1），即"瀑布流作品范围不变"没有任何断言。
- 旁证（未被本行引用）：`:219` 的 `510 双计数` 在 :234 断言检索后 `已选总数 1`（只证数量，不证身份）；其余勾选断言（如 `selection.spec.js`、`row-state.spec.js`）均不覆盖本义务。

影响：同 F-01，①对该行不成立。

### F-03（阻断）seq 85 已落地未记账：`depends=["@B05/M4"]` 死指针仍在，登记「失效指针清零」为假

- 登记 §1 ③ 明写「**失效指针 `@B05/Mx` 清零**」；实查未清零：

```text
rg -n "@B05/M[0-9]" artifacts/B05/fill.json
artifacts/B05/fill.json:186:        "@B05/M4"

fill.json seq 85 = {"id":"G-CAND-91","status":"待依赖","depends":["@B05/M4"]}
ev: 缺：预览键实际生效 → @B05/M4（DEFAULT_BINDINGS 已登记，resolveKey 不开 preview 分支）
```

- 现行代码已交付该缺段：`src/web/waterfall/PreviewDialog.vue:173` 调用 `resolveKey('preview', event).action`；`src/web/shell/hotkeys.js:141` `resolveKey` 按默认表前缀推导作用域（:14—:16 登记 `preview.prev/next/close`）。
- 现行用例已断言并实跑通过：`tests/unit/web/hotkeys.test.js:39`「85 作用域解析：…preview 由默认表前缀推导（M4 生效）」，:48—:50 断言三个 `preview.*` action；`node --test tests/unit/web/hotkeys.test.js` = 5 pass / 0 fail。
- 与 sweep 自身的判定口径矛盾：sweep 正是把「已落地未记账」的 32 行改判 `已实现`；seq 85 属同一类但不在其 41 行清单内，导致 112／29 的计数各错 1（按同口径应为 113／28）。

影响：E04 未过；登记 §1 ③ 与 §2 的计数陈述失真；待依赖行指向已收口里程碑，归属无效。

## §3 观察项（非阻断）

- **O-01** 登记 §0 的 M2 行把 `m2-second-review-r13.md` 写入「终局审核」列；该文件首行/末行为 `SECOND_REVIEW_FULL: FAIL/2`，并明言「本轮 FAIL/2 不构成 M2 收口」。M2 是依第一段三项收口的（`m2-stage1-closeout.md` §1 有明述理由），建议在登记列中标注「FAIL/2（结构项）＋第一段收口」，避免被读成二审 PASS。
- **O-02** 29 行待依赖中，695/699/704/705/706 五行无 `depends` 字段（依赖点写在 ev 文本「→ @B06（依赖点：…）」）；另有 482/484→`@B12`、642→`@B02`。登记 §1 ③「29 待依赖行 depends 指向 @B06／@B08」为概括失准，实质「各行写明依赖点」仍成立。
- **O-03** 32 行已实现中有 8 行没有以本 seq 开头的用例名（653、658、660、661、665、669、1069、1073）。658/660/661/665 有跨 seq 的实质断言（`2 无新增搜索模块`、`名称排序`、`openHome首屏可交互`、`恰七项全序`）；1069 仅以 `674 不置顶`＋675/676 簇序＋752 DPY 独立职责承载；1073 引的 `paging.spec.js:101` 落在用例 `664 长图跨屏` 内（Q197 分层段确由 664 断言、Q319 由 688 断言覆盖，但 688 未列）。不影响本次判定，建议后续批次把 seq→用例名映射补成一一对应。
- **O-04** `fill.json` notes（如 :1179、:1183、:1184）与 `rule-table.md` 注记中的 `@B05/M2—M5` 是历史记述，不是指针，不计入 E04 的死指针统计（本轮死指针只算 seq 85 的 `depends`）。

## §4 结论

登记的三项中，②（gate 全绿）与①的两项机检成立；①在 653、669 两行缺义务级断言，③在 seq 85 有未清零死指针且计数失真。缺陷 3 条均属功能／账目层，不属放宽裁定覆盖的「记录层散文微瑕」，故本轮不通过。

M6_CLOSEOUT_FIRST_REVIEW_R1: FAIL/3
