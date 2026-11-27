# B04 M6 施工二审 r2（codex `gpt-6.1-sol / ultra`，续同一只读会话）

> 来源：主控从 `D:/tmp/b04m6sr2.last` 逐字转写（codex 只读沙箱无仓库写权限）。
> 判决：`SECOND_REVIEW: FAIL/3`——E03（SR-B02 真实失败阶段未分类）、E06（50 行待依赖中 44 行缺承接点）、E14-b（`FAILURE_TYPE_LABELS` 零外部消费者）。
> 主控复现：`engine.js:112/:180` 两处均传 `'crawl'`；`grep FAILURE_TYPE_LABELS` 仅 `labels.js:207/:214` 自身。

# B04 M6 施工二审 r2

## §先判决

**结论：FAIL/3。** 三项阻断对应清单 **E03、E06、E14-b**：

1. **E03／SR-B02 未关闭**：真实封面失败仍被生产执行链写为 `crawl`，与抓取取数失败落同一标签。
2. **E06 未满足**：50 行“待依赖”中，44 行缺具体外批目标 seq；四行定向整改关闭，不能据此判整个 E06 通过。
3. **E14-b／新增问题**：`FAILURE_TYPE_LABELS` 是零外部消费者的模块导出。

本报告仅输出正文，未写仓库文件。判据取自 `D:/tmp/b04-m6-checklist.md`，不以一审或主控全绿替代下列复判。

| 编号 | 表态 | 机检痕迹 |
|---|---|---|
| F01 功能完整 | **不成立** | 真实阶段反例中，`crawl` 与 `cover` 两次实际失败均持久化为 `crawl`；E06 另有 44 行缺具体承接目标。 |
| F02 模块化 | **成立** | 337 个代码文件，超 20000 B 数量为 0；脱离 web 层的领域测试自跑 31/31。 |
| F03 禁止补丁套补丁 | **观察项** | 核到规则单一实现，没有发现第二套迁移、分页或汇总算法；但缺可复算的 r2b 开工前逐文件基线及净增行声明，不能填“r2b 越界 0／净增 0”。 |
| F04 禁止给不存在的东西加判定、校验 | **不成立** | AST 扫描 336 模块、558 个导出，确认 1 个零消费者公开面：`labels.js:207 FAILURE_TYPE_LABELS`。 |
| F05 良好修改空间 | **成立** | 展开身份、失败标签、历史页大小、汇总口径各有单一生产落点；出现次数见 E14-d。 |

## §逐项

### E01 候选一致性——观察项：候选一致，整改增量边界证据不足

按派单指定格式，两次独立读取 `src/`、`tests/` 全文件计算：

```text
开工：
FILES=354 BYTES=2590203
MANIFEST=7e3bf87338f4315db9cf96866c57e27d65c2e2b2d40f972694f66230ea4c3f39

收工：
FILES=354 BYTES=2590203
MANIFEST=7e3bf87338f4315db9cf96866c57e27d65c2e2b2d40f972694f66230ea4c3f39
```

候选数量及摘要匹配派单，审查期间候选未变。

独立执行完整状态命令：

```text
git --no-optional-locks -c core.quotepath=false status --porcelain=v1 --untracked-files=all
EXIT=0
STATUS_ROWS=1094
STATUS_SHA256=b6a8a17bf1951d113102ae2f82f91ba405f4177c79d35ceb11a11fd2333e2f06
```

按整改单 H 节的源码十文件、对应测试、sweep 和 r2b 报告路径机械求差：

```text
STATUS_IN_ALLOWED=86
STATUS_OUTSIDE_ALLOWED=1008
```

这个差集含历史截图、早先 B04 产物、`HANDOFF.md`、`PLAYBOOK.md`、`fill.json` 等累计工作区状态，**不能等同于本轮新增越界**。也不能据此声称本轮越界为 0。

具体证据限制：

- `D:/tmp/b04m6-manifest.txt` 已是最终候选，与当前逐文件差异为 0，不能充作 r1 前态。
- `D:/tmp/r13-negctl` 是测试负控副本，缺完整 `src/`，不能用来计算整个 M6 或 r2b 的源码增量。
- 整改单未给可核对的 r2b 净增行总数。

保护文件独立读取结果：

```text
fill.json              367673 B  UTC 2026-11-14T09:34:32.069Z
rule-table.md          912349 B  UTC 2026-11-14T09:34:32.180Z
m6-obligations.md      144220 B  UTC 2026-11-14T11:12:21.872Z
m6-obligations-nong.md  12724 B  UTC 2026-11-14T11:13:00.482Z
m6-obligations.json    211644 B  UTC 2026-11-14T11:12:21.874Z
```

时间均早于 r2b 整改窗口；时间戳只能作辅助，不能替代缺失的增量基线。

### E02 SR-B01／307 单开——PASS

权威实现：

- `task-state.js:142`：未合并事件使用事件键，已合并条目才使用链键。
- `:158`：新增事件后的展开键迁移。
- `TaskFailureTimeline.vue:114`：向该迁移函数传 `ordered`，没有复制迁移判定。

自跑：

```text
node --test tests/unit/web/task-state.test.js
EXIT=0
tests 21 / pass 21 / fail 0 / skipped 0
```

五条义务的断言原文：

| 义务 | 用例及断言位置 | 逐字断言 |
|---|---|---|
| 307-02 | `task-state.test.js:191`，`:209` | `assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');` |
| 307-07 | `:235`，`:244` | `assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');` |
| 307-08 | `:247`，`:258` | `assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');` |
| 307-09 | `:214`，`:229` | `assert.equal(open === timelineKey(ordered.find((e) => e.id === 4)), false, '点 A 时 B 不得同时展开');` |
| 307-09 | 同用例 `:231`、`:232` | `assert.equal(open, keyB, '点 B 新开旧关，只展开 B');`；`assert.equal(open === timelineKey(ordered.find((e) => e.id === 3)), false, '点 B 时 A 不得同时展开');` |
| 307-10 | `:276`，`:288`、`:289` | `assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');`；`assert.equal(eventAfterNewEvent(open, after), null, '收起后新增事件不自动展开');` |

独立同链反例：

```text
旧键：点3 → [4,3]
当前：点3 → [3]
当前：点4 → [4]
再次点当前条目 → []
```

实现允许展开数在 0、1 间变化，没有把结果硬编码为 1。

### E03 SR-B02／261 真实错误类型——FAIL，阻断 1

映射函数存在且文案互异，但生产失败阶段仍串位：

- `scheduler.js:94—105` 接受并持久化类型；
- `task-view.js:90` 投影类型；
- `labels.js:213` 是唯一标签函数；
- **`engine.js:112`、`:180` 两个生产失败调用均传 `'crawl'`**；
- `:180` 捕获范围包含 `processRecord()` 中 `:68` 的封面处理调用。

独立复现命令，没有手工构造原因字符串：

```powershell
@'
const {setupCrawl,createTestEngine,yRecord}=await import('./tests/unit/crawl/_crawl-fixture.js');
const {failureLabel}=await import('./src/web/dashboard/labels.js');
for(const stage of ['crawl','cover']){
  const c=setupCrawl(null);
  c.queue.submit(1);
  let phase='';
  const fail=async()=>{
    phase=stage;
    await fetch('http://127.0.0.1:1/unreachable.jpg');
  };
  const engine=createTestEngine(c,{
    accountsOf:()=>[{platform:'Y',accountUid:'u1',firstFullDone:1}],
    fetchRecords:stage==='crawl'?fail:async()=>[yRecord(8001)],
    pairs:{
      findRecord:()=>null,
      cover:stage==='cover'?fail:async()=>({ok:true}),
      similarity:async()=>({ok:true})
    }
  });
  await engine.enqueueRescan();
  const task=c.db.prepare('SELECT * FROM crawl_task ORDER BY id LIMIT 1').get();
  const events=c.repository.listTaskEvents(task.id).filter(e=>e.kind==='failure');
  console.log(JSON.stringify({
    realFailurePhase:phase,
    actualError:events[0]?.detail.reason,
    persistedType:events[0]?.detail.type,
    label:failureLabel(events[0]?.detail.type),
    events:events.length
  }));
  c.db.close();
}
'@ | node
```

本人输出：

```text
EXIT=0
{"realFailurePhase":"crawl","actualError":"fetch failed","persistedType":"crawl","label":"抓取收录失败","events":1}
{"realFailurePhase":"cover","actualError":"fetch failed","persistedType":"crawl","label":"抓取收录失败","events":1}
```

两条真实阶段错误落同一标签，符合 C2 的缺陷条件。封面阶段并非未来不可达场景：当前 `pairs.cover()` 已能触发这条错误路径。

纯映射全表另跑得到：

```text
crawl    → 抓取收录失败
cover    → 封面下载失败
original → 原图下载失败
save     → 写盘/保存失败
UNIQUE_LABELS=4
```

这个结果只能证明映射互异。`task-notes.spec.js:67—70` 四类事件均由测试手工赋 `type`，不能证明生产阶段正确分派。原件 seq261 对应 `G-CAND-275` 的真实类型义务仍缺漏，不能降为观察项。

### E04 SR-B03／历史分页——PASS

生产实现及调用方均存在：

| 位置 | 真实职责 |
|---|---|
| `task-state.js:204` | `HISTORY_PAGE_SIZE = 20` |
| `:205`、`:208` | 页数与页切片 |
| `:211` | 切任务回第 1 页 |
| `TaskHistory.vue:10` | 遍历 `pageRounds` |
| `:68`、`:77` | 页数大于 1 才渲染页码，点击实际调用 `goPage(p)` |
| `:138—143` | 切任务重置页码、展开轮次及低频子详情 |
| `:156—159` | 切页并收起轮次详情 |

独立真库与当前函数输出：

```text
{"historyRounds":45,"historyKeys":["confirmedEmpty","rounds"],
 "pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}
```

真实 Vue 模板内存渲染及页码事件重放：

```text
旧路径：first=45 pager=0
当前：first=20 pager=1
点第3页：third=5 page=3
切任务：page=1 open=[] count=20
单轮历史：pager=0 count=1
```

SUP-07/12/15 已改变为真翻页：

- `task-sup.spec.js:67—70`：第 3 页与第 1 页往返，断 5、20 轮，重复 10 次。
- `:100—104`：第 3→2→1 页，重复 5 次。
- `:155—158`：第 3→1 页，断 5、20 轮。
- 原零写请求、载荷逐字节相等、后台快照不变断言保留。

自跑：

```text
node --test tests/unit/web/task-state.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
EXIT=0
tests 25 / pass 25 / fail 0
```

### E05 SR-B04／SUP-08 返回不跳顶——PASS

`ResultsPage.vue:154—155` 在组件创建时建立会话内滚动记录；`:354—357` 保存离开位置并区分已访问页；`:237—245` 在数据重新渲染后的 `$nextTick` 才恢复位置。

独立重放真实 `goPage/load/created`，包括 loading 塌陷：

```text
旧实现：leftAt=260 unvisited=0 returned=0 open=[]
当前：leftAt=260 unvisited=0 returned=260 open=[]
当前记录：{"1":260,"2":180}
组件重建：positions=[] pending=null
```

`results-artist-groups.spec.js:138` 用例保留并增加：

```js
expect(leftAt, 'SUP-08：离开前滚动位置须非 0（否则断言无意义）').toBeGreaterThan(0);
expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);
```

未访问页仍置顶；返回已访问页恢复离开位置；画师展开组仍清空。记录未写 `ui_pref`，组件重建后为空。SUP-09 的重启第 1 页及偏好键不存在断言仍在。

### E06 E 表 88 行分类——FAIL，阻断 2

四行定向整改是真关闭：

| seq | 当前终态 | 实际依据 |
|---:|---|---|
| 199 | 未实现 | 无“本轮取得有效详情”事实载体及对应可运行实现 |
| 622 | 未实现 | 本轮并未判已实现；封面阻塞失败状态 UI 与点名证据缺位 |
| 625 | 未实现 | 无 web rescan 发起方，右键入口及确认 UI 未交付 |
| 1033 | 未实现 | 准入编排、配对本体、复用三段分判，未以编排冒充本体完成 |

与改前快照比较，其他 84 行**分类**变化为 0。

但清单要求逐行核具体目标 seq，不能只核四行及分布。完整结果：

```text
DEPENDENT_ROWS=50
CONCRETE_FOREIGN_TARGET_ROWS=6
NO_CONCRETE_FOREIGN_TARGET=44
```

六行可从方案补足目标：

- 635 → 747/748/749，计划归属 B06；
- 636、637、638、639 → 674，计划归属 B05；
- 1067 跟随 636—639。

其余 44 行没有具体外批目标。138 虽提到 199，但计划中 199 归 **B04**，且当前已判本批欠账，不能充当 B05/B06 承接目标。

88 行逐条归属判定如下。“载体在场”仅指分类核对，不替代对应 E 项的功能结论。

| seq | 当前终态 | 本轮分类核对 |
|---:|---|---|
| 133 | 已实现 | 详情投影、时间线载体在场 |
| 135 | 待依赖 | 缺具体外批目标，应未实现 |
| 136 | 待依赖 | 缺具体外批目标，应未实现 |
| 137 | 待依赖 | 缺具体外批目标，应未实现 |
| 138 | 待依赖 | 所引199归B04且未实现，应未实现 |
| 139 | 待依赖 | 缺具体外批目标，应未实现 |
| 140 | 待依赖 | 缺具体外批目标，应未实现 |
| 141 | 待依赖 | 缺具体外批目标，应未实现 |
| 142 | 待依赖 | 缺具体外批目标，应未实现 |
| 197 | 待依赖 | 缺具体外批目标，应未实现 |
| 198 | 待依赖 | 缺具体外批目标，应未实现 |
| 199 | 未实现 | 分类正确 |
| 200 | 待依赖 | 缺具体外批目标，应未实现 |
| 201 | 待依赖 | 缺具体外批目标，应未实现 |
| 202 | 待依赖 | 缺具体外批目标，应未实现 |
| 203 | 待依赖 | 缺具体外批目标，应未实现 |
| 204 | 待依赖 | 缺具体外批目标，应未实现 |
| 205 | 待依赖 | 缺具体外批目标，应未实现 |
| 206 | 待依赖 | 缺具体外批目标，应未实现 |
| 207 | 待依赖 | 缺具体外批目标，应未实现 |
| 209 | 待依赖 | 缺具体外批目标，应未实现 |
| 210 | 待依赖 | 缺具体外批目标，应未实现 |
| 211 | 待依赖 | 缺具体外批目标，应未实现 |
| 243 | 已实现 | 三字段及未知态由E07实测成立 |
| 244 | 已实现 | 历史分页由E04实测成立 |
| 248 | 待依赖 | 缺具体外批目标，应未实现 |
| 249 | 已实现 | 历史分页由E04实测成立 |
| 250 | 已实现 | 四内页挂载及首次进入载体在场 |
| 253 | 已实现 | 登记义务成立，差异本体仍开放 |
| 256 | 已实现 | 门控顺序登记在场 |
| 257 | 已实现 | 交付物负向清单在场 |
| 259 | 待依赖 | 缺具体外批目标，应未实现 |
| 261 | 已实现 | **E03真实阶段反例否定完整实现** |
| 264 | 已实现 | 四提示载体及逐项断言在场 |
| 265 | 已实现 | 覆盖确认登记在场 |
| 266 | 已实现 | 分页方向登记在场 |
| 267 | 已实现 | 四内页分离及固定顺序载体在场 |
| 277 | 已实现 | 会话滚动记忆载体在场 |
| 284 | 已实现 | 比例及窄屏纯函数通过 |
| 285 | 已实现 | 高度比例、留白具体断言在场 |
| 291 | 已实现 | 异常优先纯函数通过 |
| 294 | 已实现 | 手动查看不抢占纯函数通过 |
| 295 | 已实现 | 全收起后异常展开纯函数通过 |
| 296 | 已实现 | 时间线排序及呈现载体在场 |
| 297 | 已实现 | 切画师继承纯函数通过 |
| 298 | 已实现 | 原来源缺失收起纯函数通过 |
| 304 | 已实现 | UID及未知字段断言在场 |
| 305 | 已实现 | 详情单开纯函数通过 |
| 307 | 已实现 | 五条边界由E02实测成立 |
| 311 | 已实现 | 排序及任务切换纯函数通过 |
| 312 | 已实现 | 首次失败、恢复时间纯函数通过 |
| 314 | 已实现 | 详情单开及最近轮载体在场 |
| 319 | 已实现 | 最近轮来源继承纯函数通过 |
| 320 | 待依赖 | 缺具体外批目标，应未实现 |
| 323 | 已实现 | KPI未知保位纯函数通过 |
| 433 | 待依赖 | 缺具体外批目标，应未实现 |
| 435 | 待依赖 | 缺具体外批目标，应未实现 |
| 615 | 待依赖 | 缺具体外批目标，应未实现 |
| 616 | 待依赖 | 缺具体外批目标，应未实现 |
| 617 | 待依赖 | 缺具体外批目标，应未实现 |
| 618 | 已实现 | 负向UI载体在场 |
| 620 | 待依赖 | 缺具体外批目标，应未实现 |
| 621 | 待依赖 | 缺具体外批目标，应未实现 |
| 622 | 未实现 | 分类正确 |
| 623 | 待依赖 | 缺具体外批目标，应未实现 |
| 624 | 待依赖 | 缺具体外批目标，应未实现 |
| 625 | 未实现 | 分类正确 |
| 626 | 待依赖 | 缺具体外批目标，应未实现 |
| 627 | 待依赖 | 缺具体外批目标，应未实现 |
| 628 | 待依赖 | 缺具体外批目标，应未实现 |
| 629 | 已实现 | 四态行内呈现及文字断言在场 |
| 630 | 待依赖 | 缺具体外批目标，应未实现 |
| 631 | 待依赖 | 缺具体外批目标，应未实现 |
| 632 | 待依赖 | 缺具体外批目标，应未实现 |
| 633 | 待依赖 | 缺具体外批目标，应未实现 |
| 634 | 待依赖 | 缺具体外批目标，应未实现 |
| 635 | 待依赖 | 目标747/748/749归B06，可核 |
| 636 | 待依赖 | 目标674归B05，可核 |
| 637 | 待依赖 | 目标674归B05，可核 |
| 638 | 待依赖 | 目标674归B05，可核 |
| 639 | 待依赖 | 目标674归B05，可核 |
| 1017 | 已实现 | 跟随133互认 |
| 1032 | 待依赖 | 缺具体外批目标，应未实现 |
| 1033 | 未实现 | 三段未实现分类正确 |
| 1038 | 待依赖 | 缺具体外批目标，应未实现 |
| 1067 | 待依赖 | 跟随636—639至674，可核 |
| 1092 | 已实现 | 入口及四内容面载体在场 |
| 1104 | 待依赖 | 缺具体外批目标，应未实现 |

仅按 E06 的目标规则重分，结果应为：

```text
已实现34 / 待依赖6 / 未实现48
```

这是分类核对结果，尚未扣除 E03 对261的否定。**本结论不要求本轮清零欠账，只要求不能用无具体承接目标的“待依赖”代替未实现。**

### E07 SR-B06／243 汇总三要素——PASS

独立核到：

- `results.js:87` 读取真实参与记录；
- `:96—104` 从实际批次轮次、参与记录派生范围和来源；
- `:145—147` 输出三字段；
- `:81` 空批次三字段为 `null/null/[]`；
- `BatchKpiCards.vue:67—78` 呈现真实值及未知态。

自跑原集成命令：

```text
node --test tests/integration/crawl/results-routes.test.js
EXIT=0
tests 8 / pass 8 / fail 0
```

具体断言位于 `:219—224`：

```js
assert.ok(body.overview.scope, '243-05：overview 须给出真实任务范围 scope');
assert.equal(body.overview.scope.batchId, batchId, '243-05：scope.batchId 与真实批次一致');
assert.equal(body.overview.scope.roundId, round.id, '243-05：轮次边界＝该批次唯一真实轮次');
assert.equal(body.overview.scope.taskScopes, 2, '243-05：覆盖任务边界＝真实参与记录数');
assert.deepEqual(body.overview.sources, ['Y', 'P'], '243-05：sources 与参与来源一致');
```

真库及实际组件方法输出：

```text
scope={"batchId":"batch-243","roundId":1,"taskScopes":2}
sources=["Y","P"]
caliber="按批次可信去重的新增 PID／新增图片；不含原图下载量、HTTP 请求次数、缓存使用数"

空数据：
{"kpis":[],"verifiedAt":null,"scope":null,"caliber":null,"sources":[]}

空数据呈现：
范围：统计范围不足/未知 · 口径：统计口径未知 · 来源：未知/无参与
```

三种语义可区分且有真实值。“范围／口径”字面缩写不构成功能缺漏；本条 PASS 来自上述复算，不来自主控裁定。

### E08 B04-R1…R6——观察项：断言齐全，浏览器原命令复跑受只读边界限制

| 项 | 用例全名及位置 | 断言原文 |
|---|---|---|
| R1 | `dashboard-shell.spec.js:189`：`B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();`；`expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);` |
| R2 | `b04-r2-seq90-gate.test.js:17`：`B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');`；`:53` 另断观测集合非空 |
| R3 | 同一完整命名用例 `:17`，补扫断言 `:40`、`:57` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');` |
| R4 | `pool-coexistence.test.js:17`：`B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | `assert.equal(settled, false, 'B04-R4：被压后台任务留队列（wait 未兑现）');`；`assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` |
| R5 | `dashboard-shell.spec.js:208`：`B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');`；`assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` |
| R6 | 与R2/R3同一完整命名用例，`:58` 登记互认 | 使用同一门控断言及运行证据，不另计测试数 |

本人执行：

```text
node --test --test-name-pattern="B04-R" tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
EXIT=0
tests 2 / pass 2 / fail 0
```

R1/R5 的 Playwright 原命令会经固定截图设施写盘，本轮未执行。已有浏览器运行记录可以核对，但不能冒称本轮独立浏览器复跑。严格的“全部原命令复跑完成”条件，本轮没有据此宣告成立。

### E09 五条登记——PASS

独立回原件 `G-CAND-266/269/270/279/280`，再核实际登记：

| seq | 落点 | 具体核对结果 |
|---:|---|---|
| 253 | `evidence/open-deferred.md:1`、`:37—51` | `OPEN_DEFERRED` 5处；`已达标/PASS/RESOLVED` 0命中；三项复检条件及延后授权边界在场 |
| 256 | `evidence/m6-closeout.md:102` | 功能内容→分页排布→整体验收三阶段，以及现阶段禁止就布局细节发问 |
| 257 | 同文件 `:119` | 整页HTML、比例截图、可操作模拟的负向交付清单；历史演示稿不作批准依据 |
| 265 | `:139` | 24+5+17+4+3＝53；明确需求覆盖确认不等于实现验收 |
| 266 | `:165` | 方向C为框架，最终四内页与顺序依G283/G284 |

只读登记核对输出：

```text
253 FORBIDDEN_TERMS=0 OPEN_DEFERRED=5
REGISTER 256 LINE=102
REGISTER 257 LINE=119
REGISTER 265 LINE=139
REGISTER 266 LINE=165
REGISTRATION_CHECK_EXIT=0
```

253 的“登记完成”与差异本体保持开放没有混同。

### E10 SUP 十项——PASS；浏览器原命令限制同 E08

逐项回 `DECISION_LEDGER.md` §2 核义务及当前断言：

| SUP | 当前证据位置 | 具体断言 |
|---|---|---|
| 03 | `task-sup.spec.js:30`；`task-routes.test.js` 确证历史用例 | `await expect(head).toBeDisabled();`；`await expect(page.getByTestId('task-history')).toHaveCount(0);` |
| 04 | `results-paging.spec.js:19`；`results-routes.test.js:157` | `expect(routes.requests).toEqual([{ page: 3, q: '', sources: '' }]);`；末页5位及真实首尾画师 |
| 05 | `scheduler.test.js:6/:30/:49`；`engine.test.js:165/:228` | `assert.equal(second.tier, 2, '降档持久化');`；`assert.equal(resumed.id, low.id, '高档结束后立即接续让位任务');` |
| 07 | `task-sup.spec.js:58`；`sup-07-paging-no-side-effect.test.js:78` | 真点3↔1页；`expect(rec.writes).toEqual([]);`；后台全表快照相同 |
| 08 | `results-artist-groups.spec.js:138` | `expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);` |
| 09 | `results-restart.spec.js:8`；`task-routes.test.js`偏好用例 | `expect(pref.status()).toBe(404);`；重载后 `data-page='1'` |
| 10 | `results-paging.spec.js:36`；`results-routes.test.js:157` | `assert.equal(over.page, 3, 'SUP-10：越界页号钳到末页');`；无第0页、空页及假画师 |
| 12 | `task-sup.spec.js:90`；集成同名用例 | 真点3→2→1；身份数组相等，后台状态、开始时间及全表快照相等 |
| 14 | `task-sup.spec.js:124`；集成同名用例 | `expect(new Set(bodiesOf(id)).size).toBe(1);`；真实任务身份、轮次及快照相等 |
| 15 | `task-sup.spec.js:144`；集成 `:143` | `assert.deepEqual(taskSnapshot(), beforeTasks, 'SUP-15：任务 ID 列表、进度、状态、开始时间、最近更新时间逐项相等');` |

本人运行：

```text
node --test --test-name-pattern="SUP-05" tests/unit/crawl/scheduler.test.js tests/unit/crawl/engine.test.js
EXIT=0
tests 5 / pass 5 / fail 0

node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/results-routes.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
EXIT=0
tests 21 / pass 21 / fail 0
```

SUP-07/12/15 的浏览器动作不再只是切任务。浏览器原命令未在本轮执行，不将上述领域结果冒充浏览器运行结果。

### E11 E 表覆盖——PASS

独立解析两份义务表：

```text
G段：790 itemId / 57 seq
非G段：62 itemId / 31 seq
合计：852 unique itemId / 88 unique seq
sweep：88 rows / 88 unique seq
MISSING=0
EXTRA=0
空终态=0
非法终态=0
当前登记分布=34/50/4
```

覆盖性成立不代表分类正确；E06、E03 的否定不被这个 PASS 抵消。

### E12 单文件体积——PASS

按清单十二种扩展名独立遍历：

```text
CODE_FILES=337
GT20000=0
MAX=src/server/main.js 19946 B
```

`pinyin-table.json` 不属于该代码扩展名集合，没有用它虚增代码超限数。

### E13 gate 四段——观察项：记录为绿，未冒称本人全量重跑

| 段 | 本轮独立执行 | 既有正式输出及来源 |
|---|---|---|
| Node全量 | 未执行会写临时文件的全量命令；执行了上述内存库及纯函数测试 | 主控 `m6-fix-r2b-gate.txt`：880/879/0/1，EXIT=0 |
| 四校验器 | **全部自跑，EXIT=0** | `PASS V1–V7`；`PASS SCHEDULE（55/1120/后发19）`；`PASS BATCH-TABLE B04`；`PASS ZERO-READER keys=823` |
| build | 原命令写 `dist/`，未执行 | 主控：13.80s，BUILD_EXIT=0 |
| 全量e2e | 原命令写截图、测试结果等，未执行 | 主控：232 passed（1.1m），E2E_EXIT=0 |

这四段记录没有被写成“本人全量自跑”。本轮已用真实阶段反例证明：即使现有 gate 全绿，也不能证明 E03 成立。

另：主控 gate 的候选节写 `BYTES=23497`，与独立实算的 **2590203 B** 不符。派单未给总字节数，给定文件数和摘要匹配；该字节数记载错误列观察项，不据此虚报候选字节变化。

### E14 结构自证——FAIL，阻断 3

#### a. 单权威及旁路

| 规则 | 权威实现 | 消费方 |
|---|---|---|
| 307展开键、承接 | `task-state.js:142/:158` | Timeline组件调用 |
| 261失败标签 | `labels.js:213` | Timeline组件调用 |
| 历史分页 | `task-state.js:204—212` | TaskHistory调用 |
| SUP-08页间滚动 | `ResultsPage.vue:354—361`及load后的落位 | 组件内部 |
| 汇总三字段 | `results.js:86—104/:145—147` | ResultsPage透传、BatchKpiCards呈现 |

未发现第二套规则实现。r2b 新增文件数、净增行与开工前边界缺完整基线，按 E01/F03 记录，不填 0。

#### b. 零消费者导出——FAIL

使用 AST 排除 ImportDeclaration 子树，区分命名导入、namespace 属性读取、同文件读取和外部消费。首次命名导入扫描出现的 ownership 四项，经 namespace 实际调用消除后：

```text
AST_MODULES=336
SYMBOLS=558
TEST_SYMBOLS=86
NO_CONSUMER=1

src/web/dashboard/labels.js#FAILURE_TYPE_LABELS
```

可直接复算：

```text
rg -n "FAILURE_TYPE_LABELS" src tests
```

本人输出：

```text
src/web/dashboard/labels.js:207:export const FAILURE_TYPE_LABELS = Object.freeze({
src/web/dashboard/labels.js:214:  return FAILURE_TYPE_LABELS[type] ?? TASK_UNKNOWN;
```

只有同文件读取；`task-notes.spec.js` 的 namespace 实际读取的是 `failureLabel`，没有读取这个常量。审核临时探针不算工程消费者。

因此它应是内部事实，却新增为无调用方公开面，违反 F04。`verify-readers` 的属性键扫描通过不能替代模块级导出扫描。

重复校验及分支方面，汇总未知态对应实际空数据，页码隐藏对应实际一页历史，未发现需要另列阻断的重复校验。

#### c. 领域脱 UI——PASS

本人执行：

```text
node --test tests/unit/crawl/engine.test.js tests/unit/crawl/scheduler.test.js tests/unit/crawl/gates.test.js tests/unit/crawl/queue.test.js
EXIT=0
tests 31 / pass 31 / fail 0 / skipped 0
```

使用真实 SQLite `:memory:`，没有 web 层参与。

#### d. 同一事实出现次数

| 事实 | 生产出现次数 | 位置 |
|---|---:|---|
| `timelineKey` 定义 | 1 | `task-state.js:142` |
| 展开键迁移定义 | 1 | `task-state.js:158` |
| 失败类型映射 | 1 | `labels.js:207` |
| `failureLabel` 定义 | 1 | `labels.js:213` |
| “封面下载失败”字面 | 1 | `labels.js:190` |
| 历史每页20轮 | 1 | `task-state.js:204` |
| 成果每页20画师 | 1 | `results.js:10`，与历史分页为不同规则 |
| 完整统计口径文字 | 1 | `results.js:14` |
| 汇总三项固定词对象 | 1 | `labels.js:365` |
| 真实范围、来源派生 | 1 | `results.js:86—104` |

## §红→绿逐条复跑

以下区分**施工方原命令**与**本人只读复跑形式**。原 Playwright/build 会写盘，未原样执行；内存重建旧语义不等同于逐字节恢复完整旧候选。

### B01：关闭

原命令：

```text
node --test tests/unit/web/task-state.test.js
```

本人内存还原旧链键规则、执行当前测试体：

```text
BEFORE_MEMORY tests=21 pass=18 fail=3
失败：307-09、307-07、307-08
actual=chain:c9 / expected=event:3
```

本人当前原文件执行：

```text
AFTER_CURRENT tests=21 pass=21 fail=0 EXIT=0
```

独立只读探针：

```text
node D:/tmp/r3-b01-red.mjs
EXIT=0
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
```

### B02：表面关闭，真实功能仍红

施工方原命令为 `task-notes.spec.js` 的 Playwright 用例。本轮在内存移除映射区复现旧缺位，再运行当前映射：

```text
B02_BEFORE typeof failureLabel=undefined EXPECTED=function RESULT=FAIL
B02_MAPPING_AFTER [["crawl","抓取收录失败"],["cover","封面下载失败"],
["original","原图下载失败"],["save","写盘/保存失败"]] UNIQUE_LABELS=4
```

但 E03 所列真实失败阶段命令再次得到：

```text
crawl阶段 → persistedType=crawl → 抓取收录失败
cover阶段 → persistedType=crawl → 抓取收录失败
```

所以不能用映射四词互异宣布该条关闭。

### B03：关闭

施工方原命令包含 `task-sup.spec.js` Playwright 及 Node 组。本轮真实 Vue 模板内存重放：

```text
BEFORE_MEMORY first=45 pager=0
AFTER_MEMORY first=20 pager=1 third=5 page=3
RESET page=1 open=[] count=20
ONE_PAGE pager=0
```

本人执行 Node 原组：

```text
node --test tests/unit/web/task-state.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
EXIT=0
tests 25 / pass 25 / fail 0
```

另执行已读明为只读的真库探针：

```text
node D:/tmp/r3-b03-probe.mjs
EXIT=0
historyRounds=45 pageSize=20 pageCount=3 page1=20 page3=5
```

### B04：关闭

施工方原命令为 `results-artist-groups.spec.js -g "SUP-08"`。

本人提取真实组件方法及创建逻辑，重放加载塌陷和 `$nextTick`：

```text
BEFORE_MEMORY leftAt=260 returned=0
AFTER_MEMORY leftAt=260 unvisited=0 returned=260 open=[]
AFTER_RECREATE positions=[] pending=null
```

返回已访问页恢复原位置；首次访问页置顶；重建组件不继承页间滚动表。没有把同步 `goPage()` 未写 0 错当成异步加载后恢复成功。

### B05：四行定向整改关闭

先读检查脚本，确认只有读取及 stdout，再独立执行施工方原命令：

```text
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
EXIT=1
逐行表行数: 88
逐行表终态分布: 已实现34 / 待依赖54 / 未实现0
199/622/625/1033：待依赖 @B05/B06
其余84行分类改动0
SR-B05-CHECK: FAIL
```

```text
node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
EXIT=0
逐行表行数: 88
逐行表终态分布: 已实现34 / 待依赖50 / 未实现4
199/622/625/1033：未实现
其余84行分类改动0
SR-B05-CHECK: PASS
```

该脚本硬编码核四行及34/50/4，没有具体承接目标核验，因此不覆盖 E06 的44行问题。

### B06：关闭

本人只在 Node `registerHooks.load` 中删除旧 overview 缺失的三字段，执行原集成测试，未改文件：

```text
BEFORE_MEMORY
EXIT=1
tests 8 / pass 7 / fail 1
243-05：overview 须给出真实任务范围 scope
actual: undefined
expected: true
at results-routes.test.js:219
```

当前原命令：

```text
node --test tests/integration/crawl/results-routes.test.js
EXIT=0
tests 8 / pass 8 / fail 0
```

实际组件方法另得到真实范围、Y/P来源及空数据未知文案，见 E07。没有以邻号或只读报告自述补证243-05。

## §观察项

1. **不存在本候选把103改成102或移动 `slice(2)` 来过测试的证据。**  
   `results-session.spec.js` 与既存测试副本对应文件逐字节相等：

   ```text
   BYTE_EQUAL=true
   SHA256=2dd5325455c0a869e39f36be80322934e1ca0941e5acfbfe1066b5be0e5280ed
   ```

   当前 `:62` 仍为 `makeDataset(20).slice(2)`；`:64` 仍要求恢复同一身份，`:67`、`:70` 的滚动距离约束保留。103→102是布局改变可能造成的运行时锚点变化，不能描述成当前测试硬改期望。

2. **274用例未通过改断言过关。**

   ```text
   274_BLOCK_BYTE_EQUAL=true
   SHA256=3d9c18a33bf4dcefc6154eb9bb31d8bcbaf00ecd4a3e124561b1e4fb5c516604
   ```

   本轮没有独立证明“并发负载”就是偶发失败根因，只能记录曾失败、后续记录通过；不能把该根因写成确定事实。

3. **C5扫描命中未被写成零。**

   ```text
   TEST_JS=185 EXPECT_CALLS=1486 ASSERT_CALLS=3605
   CONDITIONAL_ASSERTIONS=16
   toBeTruthy=1
   ```

   其中本次历史分页集成 `browse()` 的 `:59/:61/:62/:63/:64` 位于 `if (flipPages && rounds.length > 0)` 内，按共用口径不单独计为分页闭合证据。E04采用非条件的20/5页数断言、纯函数测试和真实模板动态结果；副作用快照断言在守卫外。

   `task-notes.spec.js:92` 以同一 `failureLabel` 产生期望，只能证明UI复用映射，不能证明真实阶段类型正确；E03没有采它补证生产分发。

4. E07的标签缩写是措辞观察；三项真实值与未知态已自行复算成立。

5. 主控 gate 的 `BYTES=23497`、r2b前态基线及净增行声明缺失，按 E01/E13 如实保留；未将未知值填写为0。

## §阻断清单与结论

| 编号 | 对应清单 | 阻断事实 |
|---|---|---|
| M6-R2-B01 | E03／F01 | 当前真实封面失败被生产执行链标成crawl，与取数失败串同标签；SR-B02未关闭 |
| M6-R2-B02 | E06／F01 | 44行待依赖缺具体外批目标seq，不能满足共用清单的逐行分类要求 |
| M6-R2-B03 | E14-b／F04 | 新增 `FAILURE_TYPE_LABELS` 模块导出零外部消费者 |

原六条定向整改：**B01、B03、B04、B05、B06关闭；B02未关闭。** 完整清单复判另发现 E06 的分类缺口及 E14-b 的新增公开面问题。

会写盘的原 build、全量 Node、Playwright 命令未执行；上文明确列出了自跑命令、只读语义重放与引用运行记录的边界，不宣称完成了全部原命令的独立复跑。

SECOND_REVIEW: FAIL/3