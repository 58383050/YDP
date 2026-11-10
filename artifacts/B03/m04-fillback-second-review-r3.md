# B03 M4 回填 · 二审 r3（复核整改 r2 终态）

> 主控落盘：codex 会话 01a1b9f7-053c-7391-9fa3-9f333c3595b2，2026-11-09 16:56 输出正文，原文未改（仅去首部标题重复）。候选哈希与一审 r6 同批。

结论：**PASS／0 阻断**。

R2-B01 已闭合，O-R2-01 已补齐。实算计数为 **61／23／112**，勾选表已勾 **46**。本结论表示本次账目整改审核通过，不代表未实现功能或 B03 整批已经收口。

本轮只读，未新建或修改文件，未运行导出器。

## §0 哈希复算

| 文件 | 实算 SHA256 | 字节 | 核对 |
|---|---|---:|---|
| `artifacts/B03/fill.json` | `b6755c494a9fffaa242ff8f6e8b9d46f0f5781521b5787f884c4b0a8ee4bb429` | 290070 | 匹配送审值 |
| `artifacts/B03/fillback-196-classification.csv` | `c36416f706244e634b577eb906b311da6e26291e75bc93c084b0f35cbf24888c` | 97156 | 匹配送审值 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `b4e5fae55b98a8d30ad531411c34a175aee9cd39ffc7e1033bc96f3cda4532d2` | 242532 | 匹配送审值 |
| `artifacts/B03/rule-table.md` | `e2bc077b09a00232d94294d1e7ba68e68d9e8e3c21dd5a9679166c8fc89a7dc7` | 459695 | 匹配送审值 |
| `artifacts/B03/m04-fillback-fix-report-r2.md` | `7edf900fba28cfa45628e1b1c9e395ffcb1eb58a4c9066f1de6e3d588b5ce7c6` | 10775 | 字节匹配；登记新文件哈希 |

`fill.json` 实算196行：已实现61、待依赖23、未实现112。

## §1 R2-B01 闭合判定

**闭合。**

### 原件与实际职责

独立读取 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 index474：

- 第1段要求独立社团与个人画师共享现有 **F17画师列表**，社团条目持续显示类型标识。
- 第2段限定500px画师侧栏作用域，并明确不自动在全局七入口／S04四内页增设社团独立页。
- 实际方案 `artifacts/B03/candidates/m04-plan.3e99fd4f.3.md:13` 为：

```text
474｜1092；474 行内标识渲染｜B04；B03/M5
```

- `src/server/identity/societies.js:79` 明确“行内渲染留 M5”。
- `societies.js:80—85` 当前提供的是社团读面，其中`:83`返回 `type:'society'`，不是行内标识渲染。

因此，本批读面交付成立，缺失渲染由本批M5承担，原B04渲染依赖不成立。

### 当前账目

| 检查项 | 当前字节及位置 | 判定 |
|---|---|---|
| status | `fill.json:616` 起的474行，值为“未实现” | 正确 |
| depends | 474对象中已删除该键 | 正确 |
| loc | `fill.json:618` 保留真实读面链；尾段改为“未交付……本批 M5 画师列表渲染” | 正确 |
| ev | `fill.json:620` 分别说明(a)归属成立、(b)运行读面成立、(c)他批承接不成立，并撤销原虚构渲染依赖 | 正确 |
| 归类表 | 第86行 `status_now=未实现`，无跨批依赖，明确读面不能证明行内渲染 | 一致 |
| 矩阵 | 第475行 G-CAND-495 保持未勾，位置和证据明确“只证读面，不证行内渲染” | 一致 |
| 派生表 | `rule-table.md:96` 与权威账目四字段一致 | 一致 |

四载体全文件检索结果：

| 模式 | fill | 归类表 | 矩阵 | rule-table |
|---|---:|---:|---:|---:|
| `S04 侧栏视图` | 0 | 0 | 0 | 0 |
| `行内类型标识渲染.*B04` | 0 | 0 | 0 | 0 |

ev 中仍保留“撤销原B04依赖”的历史说明，语义明确为撤销记录，不再作为当前依赖证据。

## §2 O-R2-01

**已补齐。**

`fill.json:609` 起的seq473对象，其ev现含完整组合：

1. **2026-11-09 主控裁定**；
2. plan第17行是 **479行**，归属列含 **B03/M5**；
3. 本条plan是 **第12行**，归属列为 **B04；B03**；
4. **B05共153条内没有承载按主作者归属渲染前台作品视图的条款**；
5. 因承载方是本批自身，不能判待依赖，整条维持未实现。

实际plan第12／17行与上述记录吻合。此次只改seq473的ev，**status、loc、plan均未改变**。

## §3 改动面与矩阵

### 字节级改动范围

没有将整改报告的“守卫通过”作为证据。

本轮在内存中将当前474对象恢复为上轮已核实的四项旧值，并逆向撤销473的ev补记，再按既有JSON格式序列化，得到：

```text
字节：289463
SHA256：21656d8930db176c7be62467093e6ab9f63fa1d350f6c40aee23185a338c98e1
```

该结果精确匹配上轮送审 `fill.json` 的完整哈希。由此确认当前相对上轮的实际变化只有：

```text
473：ev
474：loc、ev、status、删除 depends
```

因此：

- 其余 **194行逐字节不变**；
- 473／484／486的status均未改变；
- 493全字段未改变；
- 474的plan未改变；
- 196行覆盖未减少。

### 矩阵状态

| 规则ID | 物理行 | 当前状态 |
|---|---:|---|
| G-CAND-494 | 474 | 未设计／未实现／未验收 |
| G-CAND-495 | 475 | 未设计／未实现／未验收 |
| G-CAND-505 | 485 | 未设计／未实现／未验收 |
| G-CAND-507 | 487 | 未设计／未实现／未验收 |

已勾数仍为46，没有把474的部分读面交付改记成整条完成。

## §4 24条待依赖抽核

原24条中474已退出，当前为23条。全量结构实查：

- 全部归属B03；
- 全部具有非空数组 `depends`；
- 无数组包含B03；
- 本轮未改变其余23条。

以下六条重新读取原件、批次映射及实际生产承载；不是仅复述整改报告。

| seq／账目位置 | 原件与本批实际交付 | 承接批核对及排除边界 | 裁定 |
|---|---|---|---|
| **10**／`fill.json:15` | `G_CURRENT_EFFECTIVE_CLEAN.json` index10要求无批量粘贴入口，同时保留单次URL／编号核验入库。`identity/routes.js:31/:45` 分别调用确认及绑定写链；`platform/profile.js:22` 的URL解析规格本身不算完成。 | `BATCH_PLAN.csv` 中3、144均属B03，未被误认成B02规则。账目最终登记明确写“目标144归属批B03／最终验收证据批B02”；`BATCH_PLAN.md:233` 的第三列正是证据批。B02承担来源适配接缝，原件未排除该分工。 | **待依赖成立**；证据批不等于规则归属批，也不表示URL接线已完成。 |
| **587**／`fill.json:1273` | `GM_F02.json` index23明确禁止软件内删除原图，外部删除后核实缺失并保留记录，重新下载由用户主动发起。`presence.js:19—27` 仅标记存在性；生产调用来自 `main.js:183`／`library/routes.js:49`。 | CSV确认585／586属B03，是同批引用；796／738属B06。原件显式引用GM-264／317，分别承载手动补回、重下成功后的下载状态更新。禁止的是软件内删除及自动补回，不是B06的用户主动重下。 | **待依赖成立**；没有B03自依赖。 |
| **145**／`fill.json:176` | G原件index145要求人工停用后隐藏具体账号按钮并进入主页探活。`account-health/routes.js:39` → `human-actions.js:16/:39` 已接停用持久化；`SourceButtons.vue:99` 起过滤停用账号。 | 未将测试驱动的runProbe记为运行期交付：`account-health/routes.js:12` 创建runner，`:23`的实际路由未消费runner。未交付部分是B04后台调度接缝，批次范围见 `BATCH_PLAN.md:38`；原件没有“由本批M5承担探活调度”的约束。 | **待依赖成立**；不能据此声称探活轮询已运行。 |
| **478**／`fill.json:644` | G原件index478要求右侧重要区入口，明确不是画师侧栏搜索、普通筛选、第八快捷按钮或S04内页。`attribution/routes.js:30` → `review.js:96—97` 已接可信社团受理边界，`:20`已有集合查询。 | CSV确认1052／G28、1103／S10-2均属B08，承载右侧重要区及F13通知入口。当前depends是B08，未把原件排除的S04作为缺失入口承接者。 | **待依赖成立**。 |
| **499**／`fill.json:794` | G原件index499要求右区提醒直达现有审核页并定位，跳转不得修改审核结论。`web/main.js:23/:34` → `App.vue:8`；`ReviewWorkbench.vue:137—170`执行精确定位及未找到处理。 | CSV确认1052、1103属B08；缺口是F13提醒卡片入口本体。plan卷三`:20`也列B08接缝。审核页定位器已交付，不把提醒卡片制作转嫁给本批作品视图M5。 | **待依赖成立**。 |
| **568**／`fill.json:1115` | `GM_F02.json` index4要求勾选只影响瀑布流显示、不决定后台抓取。`identity/routes.js:26` → `binding.js:19—23`，只写选择面。 | CSV确认640／GM-016、649／GM-047、654／GM-081均属B05，分别涉及默认勾选、重启保留、改变勾选后的瀑布流行为；B05瀑布流范围见 `BATCH_PLAN.md:39/:83`。原件没有排除这一承接。 | **待依赖成立**。 |

此外，对现存待依赖行中包含“M5／S04”表述的172、478、499、583作了复查：

- 172的他批缺口是B08的F13另一入口；
- 583原件同时要求列表及瀑布流移除展示，B05瀑布流侧缺口真实存在；
- 478／499中S04为历史接缝引用，当前depends并非B04。

**未发现第二条“全部缺口落本批M5，却仅靠他批名义维持待依赖”的同型问题。** 同时，没有把“数组不含B03”直接当成语义通过。

## §5 派生表与结构

### 派生表

未执行导出器。按 `export-batch-table.mjs:33—36` 的转义规则，在内存中读取并逐行比对：

| 检查 | 结果 |
|---|---|
| rule-table数据行 | 196 |
| status差异 | 0 |
| loc差异 | 0 |
| plan差异 | 0 |
| ev差异 | 0 |
| 归类表行数 | 196 |
| 归类表status_now与fill差异 | 0 |

### 勾选表

| 检查 | 实算 |
|---|---:|
| 数据行 | 555 |
| 含表头行数 | 556 |
| 非10列行 | 0 |
| CRLF | 556 |
| 裸LF | 0 |
| 重复ID | 0 |
| 已勾 | 46 |
| 已勾行实现位置／实际证据为空 | 0 |

### 可复跑只读命令

以下代码核对哈希、当前状态、23条依赖结构、派生表四字段、矩阵结构及旧表述残留，不执行任何导出或写入：

```powershell
@'
from pathlib import Path
import csv, json, hashlib, re, collections

p = Path(".")
mp = next((p/"artifacts/acceptance").glob("G_*.csv"))
paths = [
    p/"artifacts/B03/fill.json",
    p/"artifacts/B03/fillback-196-classification.csv",
    mp,
    p/"artifacts/B03/rule-table.md",
    p/"artifacts/B03/m04-fillback-fix-report-r2.md"
]
for x in paths:
    b = x.read_bytes()
    print(x, len(b), hashlib.sha256(b).hexdigest())

f = json.loads(paths[0].read_text("utf-8"))["rows"]
assert len(f) == 196
print("STATUS", collections.Counter(v["status"] for v in f.values()))
assert f["474"]["status"] == "\u672a\u5b9e\u73b0"
assert "depends" not in f["474"]

with (p/"ledger/BATCH_PLAN.csv").open(
        encoding="utf-8-sig", newline="") as q:
    bp = {r["seq"]:r for r in csv.DictReader(q)}
deps = {k:v for k,v in f.items()
        if v["status"] == "\u5f85\u4f9d\u8d56"}
assert len(deps) == 23
assert all(bp[k]["batch"]=="B03"
           and isinstance(v.get("depends"),list)
           and v["depends"] and "B03" not in v["depends"]
           for k,v in deps.items())

esc = lambda s: re.sub(r"\r?\n","<br>",s.replace("|",r"\|"))
n = 0
for line in paths[3].read_text("utf-8").splitlines():
    if re.match(r"^\| \d+ \|",line):
        n += 1
        c = [x.strip() for x in re.split(r"(?<!\\)\|",line)[1:-1]]
        for key,i in [("loc",6),("plan",7),("ev",8),("status",9)]:
            assert c[i] == esc(f[c[1]][key]), (c[1],key)
assert n == 196

with paths[1].open(encoding="utf-8-sig",newline="") as q:
    classification = list(csv.DictReader(q))
assert len(classification) == 196
assert all(r["status_now"] == f[r["seq"]]["status"]
           for r in classification)

b = mp.read_bytes()
rows = list(csv.reader(b.decode("utf-8-sig").splitlines()))
assert len(rows)==556 and all(len(r)==10 for r in rows)
assert b.count(b"\n")==b.count(b"\r\n")==556
assert len({r[0] for r in rows[1:]})==555
checked = [r for r in rows[1:]
           if r[9]=="\u5df2\u5b9e\u73b0/\u5df2\u9a8c\u6536"]
assert len(checked)==46 and all(r[6] and r[8] for r in checked)
byid = {r[0]:r for r in rows[1:]}
for rid in ["G-CAND-494","G-CAND-495","G-CAND-505","G-CAND-507"]:
    assert byid[rid][9]=="\u672a\u8bbe\u8ba1/\u672a\u5b9e\u73b0/\u672a\u9a8c\u6536"

for x in paths[:4]:
    s = x.read_text("utf-8-sig")
    assert "\u0053\u0030\u0034 \u4fa7\u680f\u89c6\u56fe" not in s
    assert not re.search("\u884c\u5185\u7c7b\u578b\u6807\u8bc6\u6e32\u67d3.*B04",s)
print("PASS READ-ONLY STRUCTURE AND DERIVED COMPARISON")
'@ | python -X utf8 -
```

原件与批次承接可复跑读取方式：

```python
ledger = {
    r["seq"]: r
    for r in map(json.loads, Path("ledger/rules.jsonl").read_text("utf-8").splitlines())
    if r
}
root = next(Path("_intake/extracted/R275_D018").rglob(
    "G_CURRENT_EFFECTIVE_CLEAN.json")).parent
for seq in [10,145,474,478,499,568,587,738,796,1052,1103,640,649,654]:
    r = ledger[seq]
    original = json.loads(
        (root/r["file"]).read_text("utf-8-sig"))[r["index"]-1]
    print(seq, r["file"], r["index"], original)
```

生产接线检索：

```powershell
rg -n 'confirmCandidate|writeBinding|setArtistSelection' src/server/identity/routes.js
rg -n 'verifyPresence' src/server/main.js src/server/library/routes.js
rg -n 'trustedSocietyAttribution' src/server/attribution/review.js
rg -n 'hashchange|parseHash' src/web/main.js
rg -n 'locateById|locateByIssue|selectedId|notFound' src/web/review/ReviewWorkbench.vue
```

## §6 阻断清单

**无阻断，0项。**

R2-B01已撤销虚构依赖、按未实现如实记账；O-R2-01已补齐，不再保留。

### 非阻断观察

整改报告 `m04-fillback-fix-report-r2.md:92` 的“473／484／486／493零触碰”措辞过宽。实算结果是：

- 473仅ev改变，其他字段不变；
- 484／486／493全字段不变。

该报告`:3/:40`已给出正确范围，实际候选也没有越界修改，因此作为文案精度观察，不升级为阻断。

## §7 五项表态

1. **功能完整**：每条已勾行必须能指向原件 index 段落，且「新工程实现位置／实际证据／状态」可独立回查；缺一不可。  
   本轮符合。474未交付渲染已如实改判，矩阵未勾；196行覆盖、61／23／112计数及46勾均核实，不把部分交付写成整条完成。

2. **模块化**：职责分层清楚，不为过审把 UI 职责挪进领域层，不虚构跨批依赖。  
   本轮符合。撤销474→B04的虚构渲染依赖，读面与本批M5渲染职责分开；指定六条依赖抽核未发现同型转嫁。

3. **禁止补丁套补丁**：同一业务事实只有一份权威实现；账目改回唯一权威账目（`fill.json`），派生表由脚本重生成后再比对，不得手改派生表或旁路记录。  
   当前内容符合。改判位于权威账目，派生表196行四字段零差异，未发现旁路事实。终态一致性已实证，不以执行方的生成过程自述代替核验。

4. **禁止给不存在的东西加判定**：无生产调用方的规格函数、只在测试里被调用的实现，不得判已实现。  
   本轮符合。474读面未冒充渲染；145运行期探活、10的URL接线均未被当作已实现；587的同批引用与真实B06依赖已区分。

5. **必须留下良好的修改空间**：一处事实只有一种表示，不重复、不残留旧锚。  
   本轮符合。四载体旧渲染归属表述零残留；473补齐出处；493全字段未变；其余194行不变已由上轮完整哈希认证的内存逆向还原结果确认。

FINAL: PASS / 0