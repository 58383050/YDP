# B03 M4 回填 · 二审 r2（复核对整改 r1 终态）

> 主控落盘：codex 会话 01a1b9f7-053c-7391-9fa3-9f333c3595b2，2026-11-09 16:36 输出正文，原文未改（仅去首部标题重复）。

结论：**FAIL / 1 项阻断**。

前次 B-1、B-2 均已闭合。本轮独立抽查发现：seq474 将本批 M5 的社团列表类型标识渲染，错误登记为依赖 B04/S04，不满足“待依赖”第三条件。

本次仅执行读取、哈希计算、文本检索和内存比对，未写文件，未运行导出器、测试或构建。

## §0 哈希复算

审核开始和结束时均复算，五个文件字节一致，全部匹配送审值。

| 文件 | 实算 SHA256 | 字节 | 判定 |
|---|---|---:|---|
| `artifacts/B03/fill.json` | `21656d8930db176c7be62467093e6ab9f63fa1d350f6c40aee23185a338c98e1` | 289463 | 一致 |
| `artifacts/B03/fillback-196-classification.csv` | `da78385daeafe547acf44fda4f0b2c86eea924b5889bbf878f4e1b8b514cde39` | 97161 | 一致 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `94a92e1f871c9281a4e523d2f48c00bf945f12f74e5cb4920f27db9ae64319f4` | 242155 | 一致 |
| `artifacts/B03/rule-table.md` | `d7f26ab22e6a641c18c31038818e9b1ec716d084f5855dbafbf8265e42346a89` | 459046 | 一致 |
| `artifacts/B03/m04-fillback-fix-report-r1.md` | `0a57493aa6472659c398bb5b05fedc096a0dea6ea7b1758594bd11e48adc8c73` | 16987 | 一致 |

状态实算：

- `fill.json`：196 行，已实现 **61**、待依赖 **24**、未实现 **111**。
- 归类表：196 行，逐条 `status_now` 与 `fill.json.status` 相同。
- 勾选表：已勾 **46**，其中 G-CAND **44**、REQ-D019 **2**。
- G-CAND-494、505、507 均为“未设计/未实现/未验收”。

## §1 前次 2 项阻断逐条闭合判定

### B-1：局部交付误记整条已实现

| 对象 | 原件义务与当前实证 | 当前账目 | 闭合判定 |
|---|---|---|---|
| seq473／G-CAND-494 | 原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4266`，index473，第1段要求主作者作品视图及其他参与者关联入口。`repository.js:72` 的 `listAttributionsByMainArtist` 在 `src/` 仅定义；`:89` 的 `listParticipantWorks` 仅被 `ownership.js:129` 的规格函数消费，未形成作品视图入口。实际写链为 `main.js:166` → `attribution/routes.js:43` → `review.js:185` → `ownership.js:11`，其中 `ownership.js:19—21` 写归属和参与事实；该写链真实，但不能证明视图交付。 | `fill.json:609` 起，整条为未实现；归类表第85行明确区分已交付段与未交付视图；矩阵第474行撤勾。 | **闭合** |
| seq484／G-CAND-505 | 原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4376`，index484。人工绑定存在生产链：`routes.js:43` → `review.js:267—281` → `writeBinding`，`:279` 明确 `origin:'manual'`。`effectiveOwnership` 在 `src/` 只有 `ownership.js:72` 定义，没有生产调用。第二段不凭作品关系升级账号身份属于甲；第三段继承门控属于乙，测试直接调用不能替代运行期接线。 | `fill.json:692` 起为未实现，ev 明确分开甲／乙；矩阵第485行撤勾。 | **闭合** |
| seq486／G-CAND-507 | 原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4396`，index486，第1段明确要求前台不得将争议 P 关联展示为可信来源。`review.js:253/:260` 仅写 disputed／linked；检索 `p_link_state/pLinkState`，命中限于迁移、仓储和归属状态投影，没有前台渲染消费。原错误结论仅作为“已删除错误判断”的转述留痕，不再作为完成证据。 | `fill.json:706` 起为未实现；矩阵第487行撤勾。ev 已承认首段前台义务未交付，并保留实际写链证据。 | **闭合** |

生产检索命令及结果：

```powershell
rg -n 'listAttributionsByMainArtist|listParticipantWorks|effectiveOwnership|p_link_state|pLinkState' src
```

关键结果：

```text
repository.js:72  listAttributionsByMainArtist 定义
repository.js:89  listParticipantWorks 定义
ownership.js:129  listParticipantWorks 内部规格消费
ownership.js:72  effectiveOwnership 定义
```

未发现上述三个读面进入前台作品视图的生产消费链。因此三条撤销“已实现”符合当前字节。

### B-2：seq493 挂载锚不精确

**闭合。**

`fill.json:757` 已改用：

```html
<ReviewWorkbench v-if="route.page === 'review'" :route="route" />
```

通过 `rg -n -F` 精确检索，唯一命中 `src/web/App.vue:8`。

三个 UI 承载文件逐项回查成立：

| 文件 | 已核实承载行 |
|---|---|
| `ReviewWorkbench.vue` | `:2` 根容器；`:6/:11/:18` 三筛选；`:23` 刷新；`:24` 导出；`:25/:27` 导入；`:29` 计数；`:47` 列表；`:54` 卡片刷新事件 |
| `ReviewItem.vue` | `:7` 卡片；`:26` 保存备注；`:37` 结论下拉；`:97` 撤销；`:103` 修复执行按钮 |
| `EvidencePanel.vue` | `:11` 作者 UID；`:24` 来源链接 |

`src/web/main.js:23` 注册 hashchange，`:34` 调用 `parseHash`；挂载与路由不是仅有文档描述。

对 `fill.json`、`rule-table.md`、工作勾选表执行“内容槽”检索，**三者均为0命中**。`App.vue` 自身的布局注释不属于本次要求清理的账目锚。

## §2 本轮更正 5 项

| 项目 | 独立核验结果 | 判定 |
|---|---|---|
| 1．B05 153 条及无相关视图承载义务 | `BATCH_PLAN.csv` 实取153条；`BATCH_SUMMARY.json:67/:77` 记录 B05／153；`BATCH_PLAN.md:39` 同为153。按每条的原件文件和 index 读取原始记录，153条均与索引记录一致，未找到承载“按主作者归属／争议状态渲染前台作品视图”的规则。 | **更正成立** |
| 2．整改报告终值表 | 整改报告`:11—14` 的四个“改后”哈希、字节全部等于本次实算。`:16` 明确将中间态标为作废，没有将其作为终态交付值。报告自身哈希也匹配送审值。 | **成立** |
| 3．O-1：seq499 中间 hop | `fill.json:801` 使用 App.vue 精确挂载字面；该字面在实际 App.vue 唯一命中。全 `fill.json`“内容槽”为0。 | **成立** |
| 4．O-2：seq486／473 裁定依据及 plan 行事实 | 实际方案位于 `artifacts/B03/candidates/m04-plan.3e99fd4f.3.md`。第12行归属列确为 `B04；B03`；第17行含 `B03/M5`；第18行确为 `B05（判定面本批取证）`。seq486 ev 已写主控裁定及 B05 153 条无承载；seq473 ev 仅补了 plan 第12／17行事实，未出现“主控裁定”和153条无承载的完整出处组合。 | **事实核对成立；seq473 留非阻断观察 O-R2-01** |
| 5．O-3：G-CAND-514 原词删除 | 工作矩阵第494行无“内容槽”，当前实现位置使用精确挂载字面，实际证据保留更正经过。 | **成立** |

B05 原件核验范围不是把153条都错误地套进 G 文件，而是按真实来源读取：

| 原件文件 | 条数 |
|---|---:|
| `G_CURRENT_EFFECTIVE_CLEAN.json` | 53 |
| `GM_F05.json` | 35 |
| `GM_F07.json` | 18 |
| `GM_F06.json` | 15 |
| `UI_CHOICES_EFFECTIVE.json` | 15 |
| `GM_F10.json` | 11 |
| `GENERAL_LOCKED.json` | 3 |
| `DOMAIN_LOCKED.json` | 3 |
| 合计 | **153** |

相关词检索命中的 seq111、463、464、646，分别涉及页码、来源按钮瞬时状态／持续选中边界、同 PID 各页卡片管理，均未承载本次两类作品归属／争议渲染义务。

第17行直接规定的是479接缝；将其用于473、486时，还须结合本轮用户明确裁定与原件核对，不能仅凭邻行推定归属。

## §3 独立抽查

### 3.1 已实现61条：分类与生产消费方抽查

全量定位清单已检查。归类表中61条构成为：

- 甲：12条。
- 乙：44条。
- 甲＋乙：5条。

甲类按缺席证明和保留载体判断，没有将其一律要求为新增生产调用。乙类按实际 `src/` 链检查，以下列出超过12条的具体抽查证据。

公共装配证据：`src/server/main.js:159/:160/:163/:164/:166` 注册身份、图库、侧栏、账号健康、归属审核路由，`:179` 将 routes 交给实际 HTTP handler。路由装配本身可作为入口，不再要求另一个产品调用方调用路由工厂。

| seq | 实际生产链或消费位置 | 核验结果 |
|---:|---|---|
| 58 | `identity/routes.js:66` → `conflicts.js:5 detectConflicts`；绑定写链另在 `binding.js:114/:136/:143` 调用 | 有生产消费 |
| 146 | `account-health/routes.js:39` → `human-actions.js:39/:16` → `probe-plan.js:40/:18` | 间隔算法进入人工停用写链 |
| 147 | 同上，消费固定30天换算 | 有生产消费 |
| 154 | `account-health/routes.js:39—40` 传入确认时间 → `human-actions.js:16` | 非仅测试传参 |
| 162 | `account-health/routes.js:39/:53` → `human-actions.js:43—47`，先保存再返回生效 | 有生产消费 |
| 174 | `SourceButtons.vue:14` → `buttonStyle:142` → `mainColor:132`、`background:137` → `FAULT/IDENTITY:64—65` | token进入真实模板 |
| 179 | `SourceButtons.vue:66` 的 BORDER 被 `:146` 消费，再由模板`:14`使用 | 并非仅常量定义 |
| 182 | `SourceButtons.vue:67` 的 DOT → `dotStyle:148—149` → 模板`:23` | 有生产消费 |
| 472 | `main.js:166` → `attribution/routes.js:84` → `societies.js:27`；`:28` 执行证据门 | 独立社团建档有入口 |
| 475 | `attribution/routes.js:30` → `review.js:73/:108`；查询由 `routes.js:20` → `review.js:439` 返回工作台 | 有受理与查询链 |
| 476 | `attribution/routes.js:90` → `societies.js:55/:63/:71` | join／leave／rejoin进入生产 |
| 477 | 同一路由 → `societies.js:58` 消费两类关系枚举，退出置状态而不删历史 | 非未消费规格 |
| 481 | `attribution/routes.js:43` → `review.js:170—190` → `ownership.js:11` | 整PID确认写链成立 |
| 483 | 同一路由 → `review.js:198—221` → `applyOwnerDecision` | 正确归属／仅屏蔽均有分支 |
| 485 | 同一路由 → `review.js:137—148`，备注非空、持久化、保持待核 | 有生产消费 |
| 489 | 同一路由 → `review.js:267—281` → `binding.js:84` | 人工账号绑定有入口 |
| 490 | `review.js:143` → `ai-proposals.js:8 createTask` | AI任务函数有生产调用 |
| 491 | `attribution/routes.js:59/:65` → `ai-proposals.js:20/:43`；批准`:54`回同一结论路径 | 没有另建归属写入口 |
| 492 | `attribution/routes.js:43/:53` → `review.applyDecision/undoDecision`；UI结论控件 `ReviewItem.vue:37—39` | 有生产入口与UI消费 |
| 493 | `App.vue:8` → `ReviewWorkbench.vue:47—54` → `ReviewItem.vue:15` → `EvidencePanel` | 三层UI均实际挂载 |
| 494 | `review.js:125—131` 保持待办；`:455` 返回计数 → `ReviewWorkbench.vue:29` | 有数据与显示消费 |
| 495 | `review.js:91` 证据前提，归属确认进入 `assertNotGated`；`ownership.js:65` 为闸门 | 非孤立谓词 |
| 497 | `review.js:105` 生成清单，`:320` 校验所见摘要；`library/routes.js:75—77` 读取批准、执行并记回执 | 真实调用链成立 |
| 498 | `attribution/routes.js:78` → `review.js:483/:506/:511—517`；导出 `routes.js:71` → `review.js:469` | 历史参考隔离且可再导出 |
| 537 | `identity/routes.js:45` → `binding.js:84/:125—130` | 人工绑定优先路径可达 |
| 549 | `identity/routes.js:37` → `binding.js:188` | 拒绝候选有生产调用 |
| 557 | `identity/routes.js:56` → `binding.js:271` → `ACCOUNT_CHANGES:264—269` | 状态操作通过实际分派 |
| 571 | `library/routes.js:49` → `scanner.js:66/:86` → `ensureArtistFromFolder` | 新目录收录有入口 |
| 572 | 同一扫描链 → `scanner.js:41—43` | 目录／文件名归属判定实际执行 |
| 577 | 同一扫描链 → `scanner.js:69—73` | 路径不可用时冻结分支可达 |
| 578 | `library/routes.js:38—42` → `path-config.js:72` | 路径切换有入口 |
| 585 | `main.js:183` 及 `library/routes.js:49` → `presence.js:35` | 后台核验具有生产调用 |

本次未将无生产消费的 `effectiveOwnership`、作品视图规格函数计入完成证明。

### 3.2 24条待依赖逐条核对

结构检查结果：

- 24条全部归属 B03。
- `depends` 全部为非空结构化数组。
- 数组中没有 B03。
- **结构正确不等于依赖语义成立；seq474 的第三条件不成立。**

下表“成立”表示本批交付及真实他批缺口均可回查，不表示完整功能已经实现。

| seq／fill起始行 | depends | 本批运行交付 → 他批缺口 | 判定 |
|---|---|---|---|
| 3／4 | B02、B12 | `App.vue:10` 挂载来源按钮 → 真实主页URL来源及清单回扫 | 成立 |
| 10／15 | B02 | `identity/routes.js:31/:45` 确认／入库 → URL输入识别接线 | 成立 |
| 144／165 | B02、B12 | `SourceButtons.vue:164` → `account-health/routes.js:39`，账号处置可运行 → 真实主页跳转 | 成立 |
| 145／176 | B04 | 人工停用持久化和隐藏、初始计划 → 运行期轮询触发 | 成立 |
| 166／326 | B04、B08 | `account-health/routes.js:79` 故障查询 → 新可信事件来源及F13呈现 | 成立 |
| 172／372 | B08 | `account-health/routes.js:50/:79` 共享故障状态 → F13另一入口呈现 | 成立 |
| 173／382 | B08 | 故障判定／只读面 → 达到可信条件后的F13办理区 | 成立 |
| **474／616** | **B04** | `main.js:163` → `artist-panel/routes.js:15` → `query.js:77` 的社团读面真实；但缺失的是本批M5类型标识渲染，S04不承载 | **不成立，阻断R2-B01** |
| 478／647 | B08 | `review.js:96—97` 受理边界及集合查询 → 右侧重要区入口 | 成立 |
| 499／797 | B08 | `main.js:23/:34` → `App.vue:8` → 工作台定位器 → F13提醒卡片入口 | 成立 |
| 543／926 | B04、B05 | `identity/routes.js:45` → `binding.js:29` 纳管抓取范围 → 抓取执行／展示勾选 | 成立 |
| 544／937 | B04 | 账号级首轮标记及绑定／账号状态写链 → 首轮全量、增量和续跑执行 | 成立 |
| 545／947 | B04 | 绑定后登记抓取范围 → 首次全量实际执行 | 成立 |
| 551／992 | B04 | `identity/routes.js:45` 多账号绑定及唯一键 → 多账号抓取遍历 | 成立 |
| 553／1009 | B04、B05 | 同平台新账号登记 → 补扫执行、结果准入及DPY边界消费 | 成立 |
| 568／1118 | B05 | `identity/routes.js:26` → `binding.js:19` 选择面 → 瀑布流过滤展示 | 成立 |
| 576／1177 | B06 | `scanner.js:96` → `removal.js:19` 登记清理 → 普通封面缓存清理 | 成立 |
| 579／1201 | B07 | `library/routes.js:42` → `path-config.js:79/:82` 路径派生与旧路径保留 → 备份记录保全 | 成立 |
| 580／1211 | B06 | 同一路径切换链及闸门 → 下载暂停／恢复执行 | 成立 |
| 581／1221 | B04 | `scanner.js:96` → `removal.js:19` → 按画师清理 → 抓取任务终止 | 成立 |
| 582／1231 | B05、B06 | `removal.js:23—26` 清理及可重入 → 相似关系／下载记录 | 成立 |
| 583／1242 | B05 | 扫描确认移除、读模型随之清理 → 当前瀑布流展示刷新 | 成立 |
| 586／1266 | B06 | `main.js:183`／`library/routes.js:49` → `presence.js:35` → 下载状态更新 | 成立 |
| 587／1276 | B06 | 无软件内删除原图入口，存在性核查已接线 → 用户主动重新下载执行 | 成立 |

他批范围依据为 `ledger/BATCH_PLAN.md:38—42`；具体接缝同时回原件义务核验。B08 的F13入口可回原件 `S_CURRENT.json:1`、index14（S10-2）；B04的S04则是同文件index3，二者没有混作画师侧栏渲染。

### 3.3 勾选表结构

| 检查 | 实算结果 |
|---|---|
| 数据行数 | 555＝536 G＋15 SUP＋4 REQ |
| 列数 | 含表头共556行，全部10列 |
| 换行 | CRLF 556；裸LF 0 |
| 重复规则ID | 0 |
| 已勾数 | 46 |
| 已勾行实现位置／实际证据空值 | 0 |
| G-CAND-494／505／507 | 均未勾，状态均“未设计/未实现/未验收” |
| 原始536条与工作副本前六列 | 逐条相同 |

三条撤勾所在物理行分别为474、485、487；G-CAND-514位于494行。

### 3.4 派生表一致性

未运行 `export-batch-table.mjs`。

读取导出器`:33—36` 的转义规则、`:64` 的行格式，在内存中独立构造预期行后比对：

- 196条 `status/loc/plan/ev`：**0差异**。
- 连同原件列、原文列在内的196条完整表体行：**0差异**。
- 196条索引记录逐条回原始文件／index：**0记录差异**。
- 归类表196条引用文字摘要哈希：**0差异**。

这证明当前派生内容一致；单凭终态字节不能证明历史上具体采用了哪种生成操作，本报告不把执行方自述当作过程证据。

### 3.5 可复跑的只读命令

生产符号检索：

```powershell
rg -n 'listAttributionsByMainArtist|listParticipantWorks|effectiveOwnership|p_link_state|pLinkState' src
rg -n 'createIdentityRoutes|createLibraryRoutes|createPanelRoutes|createAccountHealthRoutes|createAttributionRoutes|createHandler' src/server/main.js
rg -n 'listForPanel|type:|M5' src/server/identity/societies.js src/server/artist-panel/query.js
```

以下代码可在仓库根目录以 PowerShell运行，仅读取和内存比对：

```powershell
@'
from pathlib import Path
import csv, json, hashlib, re, collections, subprocess

p = Path(".")
mp = next((p/"artifacts/acceptance").glob("G_*.csv"))
files = [
    p/"artifacts/B03/fill.json",
    p/"artifacts/B03/fillback-196-classification.csv",
    mp,
    p/"artifacts/B03/rule-table.md",
    p/"artifacts/B03/m04-fillback-fix-report-r1.md",
]
for x in files:
    b = x.read_bytes()
    print(x, len(b), hashlib.sha256(b).hexdigest())

f = json.loads(files[0].read_text("utf-8"))["rows"]
print("STATUS", collections.Counter(v["status"] for v in f.values()))
dep = {k:v["depends"] for k,v in f.items()
       if v["status"] == "\u5f85\u4f9d\u8d56"}
assert len(dep) == 24
assert all(isinstance(v,list) and v and "B03" not in v for v in dep.values())
print("DEPENDS", dep)

b = mp.read_bytes()
rr = list(csv.reader(b.decode("utf-8-sig").splitlines()))
assert len(rr) == 556 and all(len(r)==10 for r in rr)
assert b.count(b"\n") == b.count(b"\r\n") == 556
assert len({r[0] for r in rr[1:]}) == 555
checked = [r for r in rr[1:]
           if r[9] == "\u5df2\u5b9e\u73b0/\u5df2\u9a8c\u6536"]
assert len(checked) == 46 and all(r[6] and r[8] for r in checked)

esc = lambda s: re.sub(r"\r?\n","<br>",s.replace("|",r"\|"))
seen = set()
for line in files[3].read_text("utf-8").splitlines():
    if re.match(r"^\| \d+ \|",line):
        c = [x.strip() for x in re.split(r"(?<!\\)\|",line)[1:-1]]
        seen.add(c[1])
        for key,i in [("loc",6),("plan",7),("ev",8),("status",9)]:
            assert c[i] == esc(f[c[1]][key]), (c[1],key)
assert len(seen) == 196

with files[1].open(encoding="utf-8-sig",newline="") as q:
    classification = list(csv.DictReader(q))
assert len(classification) == 196
assert all(r["status_now"] == f[r["seq"]]["status"]
           for r in classification)

ledger = {r["seq"]:r for r in
          map(json.loads,(p/"ledger/rules.jsonl").read_text("utf-8").splitlines())
          if r}
with (p/"ledger/BATCH_PLAN.csv").open(encoding="utf-8-sig",newline="") as q:
    b5 = [r for r in csv.DictReader(q) if r["batch"]=="B05"]
assert len(b5) == 153
root = next((p/"_intake/extracted/R275_D018").rglob(
    "G_CURRENT_EFFECTIVE_CLEAN.json")).parent
pattern = "\u4e3b\u4f5c\u8005|\u4e89\u8bae|\u5f52\u5c5e|\u793e\u56e2|\u4f5c\u54c1\u89c6\u56fe|\u53c2\u4e0e"
for a in b5:
    r = ledger[int(a["seq"])]
    original = json.loads((root/r["file"]).read_text("utf-8-sig"))[r["index"]-1]
    assert original == r["record"]
    if re.search(pattern,json.dumps(original,ensure_ascii=False)):
        print("B05_CANDIDATE",a["seq"],json.dumps(original,ensure_ascii=False))

literal = '<ReviewWorkbench v-if="route.page === \'review\'" :route="route" />'
assert (p/"src/web/App.vue").read_text("utf-8").count(literal) == 1
subprocess.run(["rg","-n","-F",literal,"src/web/App.vue"],check=True)
for x in [files[0],files[3],mp]:
    assert "\u5185\u5bb9\u69fd" not in x.read_text("utf-8-sig")
print("READ_ONLY_COMPARISON_COMPLETE")
'@ | python -X utf8 -
```

B05关键词输出是人工审读候选，不作为“关键词未命中即证明义务不存在”的自动判定器。seq474依赖语义仍须按下节原文判断。

## §4 阻断清单

### R2-B01：seq474／G-CAND-495 虚构 B04 渲染依赖

**对象位置**

- `artifacts/B03/fill.json:618—624`
- `artifacts/B03/fillback-196-classification.csv:86`
- `artifacts/B03/rule-table.md:96`

**现状**

`fill.json:618` 将“行内类型标识渲染”记为 B04 的“S04侧栏视图”；`:620` 据此声称第三条件成立，`:621—624` 判待依赖并设置 `["B04"]`。归类表、派生表机械继承该判断。

**为何不成立**

1. 原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4276`，index474，第1段要求的是独立社团与个人画师共享 **F17画师列表**，社团条目持续显示类型标识。
2. 同条第2段明确限定画师侧栏作用域，并禁止自动在 **S04四内页** 增设社团独立页。
3. 原件 `S_CURRENT.json:1`、index3（seq1092／S04）规定抓取统计、队列、失败、恢复和任务进展的独立仪表盘，没有承接F17画师列表类型标识渲染。
4. 当前方案 `artifacts/B03/candidates/m04-plan.3e99fd4f.3.md:13` 直接写明：`474 行内标识渲染` 的最终验收归属为 **B03/M5**。
5. 实现 `src/server/identity/societies.js:79` 也把行内渲染留给 M5；`:80—85` 当前交付的是带 `type:'society'` 的读面。`artist-panel/query.js:77` 的生产接线只能证明部分交付，不能把缺失的本批UI转成B04义务。

因此，条件(a)、(b)成立，**条件(c)不成立**。数组中没有字面B03，并不能消除对本批职责的实质转嫁。该问题违反本轮判据第2、4项。

**最小改法**

在唯一权威账目中将seq474改为 **未实现**，保留真实读面生产链，明确缺口为本批M5混排及持续类型标识渲染，撤掉虚构的B04渲染依赖。随后由执行方按既有生成流程同步派生表和归类表，矩阵保持未勾。

若只做该项改判，计数应为 **61／23／112**；不需要为纠正账目修改产品代码，也不得把 `depends` 改成B03。

### 非阻断观察

**O-R2-01：seq473裁定出处补记不完整。**

整改报告`:111` 声称seq486／473均补记裁定出处；实查seq486已包含“主控裁定”和B05 153条依据，seq473的ev仅补了plan第12／17行事实，未包含同样完整的出处。

不升级为阻断：seq473当前已判未实现、无自依赖、矩阵已撤勾，且其缺失生产消费链及本批承载事实均可独立复证。该观察不影响B-1闭合判定。

## §5 五项表态

1. **功能完整**：每条已勾行必须能指向原件 index 段落，且「新工程实现位置／实际证据／状态」可独立回查；缺一不可。  
   三条错误完成判定已撤销，seq493定位闭合，勾选表结构与已勾证据字段合格。本轮抽查未新增“无生产消费仍判已实现”的阻断；但seq474依赖状态仍失实，当前账目不能通过。

2. **模块化**：职责分层清楚，不为过审把 UI 职责挪进领域层，不虚构跨批依赖。  
   **不满足。** seq474将本批F17列表渲染转嫁给B04/S04，属于虚构跨批依赖。

3. **禁止补丁套补丁**：同一业务事实只有一份权威实现；账目改回唯一权威账目（`fill.json`），派生表由脚本重生成后再比对，不得手改派生表或旁路记录。  
   当前196条派生表体与权威账目机械一致，未发现旁路账目。历史生成操作不以作者自述确认；整改应继续落回`fill.json`。

4. **禁止给不存在的东西加判定**：无生产调用方的规格函数、只在测试里被调用的实现，不得判已实现。  
   三条前次问题已按甲／乙边界纠正；**seq474仍不满足待依赖第三条件**，不能以不存在的S04渲染承接关系维持该状态。

5. **必须留下良好的修改空间**：一处事实只有一种表示，不重复、不残留旧锚。  
   seq493／499精确挂载锚及三载体清理成立，派生内容一致。seq474同一错误虽被一致复制，仍须先纠正权威事实；一致性不能替代正确性。

FINAL: FAIL / 1