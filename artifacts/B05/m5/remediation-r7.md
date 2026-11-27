# B05 M5 方案 · 整改 r7（一审增量 r8 的 S-01…S-05）

判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」段；派单头由 `tools/check-dispatch.mjs` 机检）。

- 被审对象（整改前）：`artifacts/B05/m5-plan.md` 整文件 SHA-256 `4800bcb47701de53d4393ed85d8ac703f926efa0ce5eca84d04a0f166407faac`（303143 B / 947 行）。
- 整改后：正文 `bytes=304303 / lines=945 / sha256=61bae6c873fd38e2a0fee3ebd5762c5374cad72a5793193a40bebba949a54a50`；整文件 `304421 B / 947 行 / SHA-256 68c85872f29f3b4569921f39a1250506a83f4351df67a6271de81c88b129b885`；文件末行自报已同值更新（§5 两种独立复算一致）。
- 处理原则：S-01…S-05 五条全部取**改法**（只删旧句／把副本指向权威），不改设计、不新增第二套判据、不在旧句后追加说明。
- 行数守恒：整改前后均 947 行；全部替换在原行内完成（无增删行），文内与文外的行号交叉引用（如 `:419`／`:566`／`:680`）全部保持有效。
- 5 条反例共 **14 处替换点**：原有 7 处（`:889`／`:513`／`:621`／`:628`／`:892`／`:690`／`:918` 左栏）＋同条追加 7 处（`:90`／`:683`／`:27`／`:836`／`:853`／`:898`／`:918` 中栏）；追加项均为同一权威的脏副本，按同一条改法清理。

## §1 概览

| S 编号 | 方式 | 落点行号 | 改法摘要 | 验证（详见 §2） |
|---|---|---|---|---|
| S-01 | 改法 | `:889` | 「不挂载」整句 → 「路由仍挂载，503 `dpy_account_provider_unavailable`；注入后才返回计算成功」 | `不挂 ` 0 命中 |
| S-01 | 追加命中 | `:836` | `才注入并挂 POST` → `才注入；路由始终挂载＋缺席 503` | `并挂 POST` 0 命中 |
| S-01 | 追加命中 | `:853` | 同句前半 `才注入并挂 POST` 删除，保留「路由始终挂载＋缺席 503」 | `才注入并挂` 0 命中 |
| S-01 | 追加命中 | `:898` | `提供方缺席时不装配` → `不装配计算` | 旧句 0 命中 |
| S-02 | 改法 | `:513` | 单一 `listClusters` 供货 → 按 `status` 分派：`running`⇒`listLiveClusters`、`completed`⇒`listClusters` | 旧句 0 命中 |
| S-02 | 追加命中 | `:90` | `GET clusters 供货` → `GET clusters 的 completed 态（分派唯一处见 §2.3）` | 旧句 0 命中 |
| S-03 | 改法 | `:621` | 「不要求 (c) 的确定性证据」→(d) 三项要件 | 旧句 0 命中 |
| S-04 | 改法 | `:628` | refresh 补扫链列入撤出；路由仍挂载、503 `crawl_engine_unavailable`；注入后才执行 | `crawl_engine_unavailable` 2 命中 |
| S-04 | 改法 | `:892` | 原链路拆 `分段①（本批）`／`分段②[待依赖 @B06]`，共用断言名 | `分段②[待依赖 @B06]` 1 命中 |
| S-05 | 改法 | `:690` | `(artistId, roundId)` 去重执行 → `completedSeq` 一次性消费＋不持组件内去重表 | 旧句 0 命中 |
| S-05 | 改法 | `:918` | `实例去重`→`completedSeq` 一次性消费；`去重键覆盖`→`游标覆盖` | `实例去重` 0 命中 |
| S-05 | 追加命中 | `:683` | B08 渲染面 `按同一 (artistId, roundId) 去重` → `按同一持久游标 completedSeq 消费` | 旧句 0 命中 |
| S-05 | 追加命中 | `:27` | §1 归属表 `按完成身份去重` → `按持久游标 completedSeq 一次性消费` | 旧句 0 命中 |

## §2 逐条（替换前后逐字）

### S-01 · `:889` 路由是否挂载

- **方式**：改法（删旧句）。`不挂载`／`无伪成功` 与 `:515` 相反，整句删除，改为 `:515` 已定的「任何装配态都挂载＋类型化 503」；`显式注入具名提供方后才装配` 改为「注入后才返回计算成功」。断言名 `::'752 提供方缺席时路由仍挂载并返回类型化 503'` 保持原字面。
- **落点行号**：`artifacts/B05/m5-plan.md:889`（§6 第 752 行；`:515` 为权威，`:29` 已同口径）
- **替换前原文（逐字）**：

```text
不构造 DPY 计算、不挂 `POST /api/waterfall/dpy/mark`（无伪成功、无缺省实现）；显式注入具名提供方后才装配，返回形状按 `{ok:boolean, reason?}` 校验
```

- **替换后原文（逐字）**：

```text
路由仍挂载，返回 503 `dpy_account_provider_unavailable`；不执行任何计算、不写任何 marker；注入后才返回计算成功，返回形状按 `{ok:boolean, reason?}` 校验
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '不挂 ' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '仍挂载，返回 503 `dpy_account_provider_unavailable`' -SimpleMatch -Encoding utf8
→ 1 命中；L889
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern 'dpy_account_provider_unavailable' -SimpleMatch -Encoding utf8
→ 4 命中；L515,836,853,889
```

### S-01 · `:836` 追加命中：§5.2 表 752 行接入条件

- **方式**：改法（删旧句／指向权威）。同一权威的脏副本：`提供方存在才注入并挂 POST，否则不构造 DPY 计算` 与「路由恒挂载」相反；改为「才注入；路由始终挂载，缺席时返回 503 `dpy_account_provider_unavailable`（类型化、无副作用：不构造 DPY 计算、不返回伪成功）」。
- **落点行号**：`artifacts/B05/m5-plan.md:836`（§5.2 缺口表 752 行；与 `:515` 同一事实）
- **替换前原文（逐字）**：

```text
接入条件＝提供方存在才注入并挂 POST，否则不构造 DPY 计算（不返回伪成功）
```

- **替换后原文（逐字）**：

```text
接入条件＝提供方存在才注入；路由始终挂载，缺席时返回 503 `dpy_account_provider_unavailable`（类型化、无副作用：不构造 DPY 计算、不返回伪成功）
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '并挂 POST' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '路由始终挂载' -SimpleMatch -Encoding utf8
→ 2 命中；L836,853
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '接入条件＝提供方存在才注入；' -SimpleMatch -Encoding utf8
→ 1 命中；L836
```

### S-01 · `:853` 追加命中：§5.2 表 752/753/761 行接入条件（句内自相矛盾）

- **方式**：改法（删旧句）。同句前半 `组合根才注入并挂 POST /api/waterfall/dpy/mark` 与后半 `路由始终挂载` 互斥；删 `并挂 POST`，保留「才注入」＋「路由始终挂载、缺席 503」。
- **落点行号**：`artifacts/B05/m5-plan.md:853`（§5.2 缺口表；同句后半已写「路由始终挂载」）
- **替换前原文（逐字）**：

```text
接入条件＝提供方存在时组合根才注入并挂 `POST /api/waterfall/dpy/mark`；路由始终挂载，提供方缺席时返回 503 dpy_account_provider_unavailable（类型化、无副作用）
```

- **替换后原文（逐字）**：

```text
接入条件＝提供方存在时组合根才注入；路由始终挂载，提供方缺席时返回 503 `dpy_account_provider_unavailable`（类型化、无副作用）
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '才注入并挂' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '组合根才注入；' -SimpleMatch -Encoding utf8
→ 1 命中；L853
```

### S-01 · `:898` 追加命中：§6 第 761 行「不装配」歧义

- **方式**：改法（删旧句）。`提供方缺席时不装配` 可被读成「路由不装配」，改为 `不装配计算`，与 752 断言同指。
- **落点行号**：`artifacts/B05/m5-plan.md:898`（§6 第 761 行；同句已引 752 断言的「路由仍挂载并返回类型化 503」）
- **替换前原文（逐字）**：

```text
提供方缺席时不装配（同 752
```

- **替换后原文（逐字）**：

```text
提供方缺席时不装配计算（同 752
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '提供方缺席时不装配（同 752' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '不装配计算（同 752' -SimpleMatch -Encoding utf8
→ 1 命中；L898
```

### S-02 · `:513` running 态 clusters 的供货方

- **方式**：改法（删旧句）。括注由单一 `listClusters` 供货改为按 `status` 分派同一读面的两分支（`running` ⇒ `listLiveClusters` 只读投影、不写 017；`completed` ⇒ `listClusters` 不可变完成事实），两分支互斥、无第三来源。
- **落点行号**：`artifacts/B05/m5-plan.md:513`（§2.3 路由表 GET 行；`:83`／`:872` 为权威）
- **替换前原文（逐字）**：

```text
（clusters 由 `SIM/REPO:listClusters` 供货）
```

- **替换后原文（逐字）**：

```text
（`clusters` 按 `status` 分派同一读面：`running` ⇒ `SIM/REPO:listLiveClusters({roundId})`（只读投影，不写 017）；`completed` ⇒ `SIM/REPO:listClusters`（不可变完成事实）。两分支互斥，无第三来源）
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern 'clusters 由 `SIM/REPO:listClusters` 供货' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按 `status` 分派同一读面' -SimpleMatch -Encoding utf8
→ 1 命中；L513
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern 'listLiveClusters' -SimpleMatch -Encoding utf8
→ 4 命中；L83,352,513,872
```

### S-02 · `:90` 追加命中：listClusters 消费方行的未分派供货句

- **方式**：改法（删旧句／指向权威）。同一权威的脏副本：`GET clusters 供货` 未区分状态；改为 `completed` 态供货，并指向唯一分派处 §2.3（`running` 由上方 `listLiveClusters` 承担，见 `:88`）。
- **落点行号**：`artifacts/B05/m5-plan.md:90`（§2.1 导出注释；与 `:513` 同一事实）
- **替换前原文（逐字）**：

```text
//   消费方：① WF/VIEW 排序前置（getLatestCompletedRound→listClusters）；② GET clusters 供货
```

- **替换后原文（逐字）**：

```text
//   listClusters 消费方：① WF/VIEW 排序前置（getLatestCompletedRound→listClusters）；② GET clusters 的 `completed` 态（分派唯一处见 §2.3）
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '② GET clusters 供货' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern 'GET clusters 的 `completed` 态' -SimpleMatch -Encoding utf8
→ 1 命中；L90
```

### S-03 · `:621` (d) 的确定性证据

- **方式**：改法（删旧句）。`不要求 (c) 的确定性证据` 按最坏读法与 `:566` 收紧后的 (d) 相反；整句替换为 (d) 的三项要件：逐件必要页对各为终态、至少一对在判定时点现态仍为确定性失败（与 `:419`／`:566` 同一判定）、一次可重试失败不触发。
- **落点行号**：`artifacts/B05/m5-plan.md:621`（§2.4.1-b R7 行；`:566` 为权威）
- **替换前原文（逐字）**：

```text
不要求 (c) 的确定性证据
```

- **替换后原文（逐字）**：

```text
不要求 (c) 的逐件全量确定性证明；(d) 只要求逐件必要页对各为终态、其中至少一对在判定时点现态仍为确定性失败（`:419`／`:566` 同一判定），一次可重试失败不触发
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '不要求 (c) 的确定性证据' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '逐件必要页对各为终态' -SimpleMatch -Encoding utf8
→ 1 命中；L621
```

### S-04 · `:628` 未就位时手动刷新路由的去向

- **方式**：改法（点名撤出路由＋补 503）。§2.3 路由表无 refresh 行，故在 `:628` 撤出清单里点名该路由：补扫链（`submitCacheRescan`→`queue.submit`→`requestDrain`→`executeRescanEntry`）同属显式撤出；未就位时路由仍挂载、返回 503 `crawl_engine_unavailable`（类型化、无副作用）；注入 `createCrawlEngine` 后才执行该链。
- **落点行号**：`artifacts/B05/m5-plan.md:628`（§2.4 未就位条件与撤出范围；全篇 refresh 契约的唯一权威处）
- **替换前原文（逐字）**：

```text
不以测试替身驱动生产链。
```

- **替换后原文（逐字）**：

```text
不以测试替身驱动生产链。`POST /api/waterfall/refresh` 的缓存补扫链同属显式撤出（`submitCacheRescan`→`queue.submit`→`requestDrain`→`executeRescanEntry`）；未就位时该路由仍挂载、返回 503 `crawl_engine_unavailable`（类型化、无副作用）；注入 `createCrawlEngine` 后才执行该链。
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern 'crawl_engine_unavailable' -SimpleMatch -Encoding utf8
→ 2 命中；L628,892
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '不以测试替身驱动生产链。' -SimpleMatch -Encoding utf8
→ 1 命中；L628
```

### S-04 · `:892` 未就位时手动刷新有没有执行者

- **方式**：改法（分段）。原链路断言拆为 `分段①（本批）`（未就位：路由仍挂载、503 `crawl_engine_unavailable`、`crawl_task` 零新增、`listMarkers` 零调用）与 `分段②[待依赖 @B06]`（就位后原链路），共用同一断言名 `::'755 补扫路径不读边界'` 并标注，明写不得把分段②写成已验证。
- **落点行号**：`artifacts/B05/m5-plan.md:892`（§6 第 755 行）
- **替换前原文（逐字）**：

```text
②**单用手动刷新**（真实 `POST /api/waterfall/refresh`，不调用 `/api/crawl/rescan`）→ 组合根注入的 `submitCacheRescan(artistIds)`→`queue.submit`→`requestDrain`→`executeRescanEntry`→`submitCandidate` 进入候选（F-13——手动刷新端接到同一补扫候选链）；
```

- **替换后原文（逐字）**：

```text
②**单用手动刷新**（真实 `POST /api/waterfall/refresh`，不调用 `/api/crawl/rescan`）：**分段①（本批）**未就位时 `POST /api/waterfall/refresh` 仍挂载、返回 503 `crawl_engine_unavailable`（类型化、无副作用），`crawl_task` 零新增、`listMarkers` 零调用；**分段②`[待依赖 @B06]`**就位后断言原链路 `submitCacheRescan → queue.submit → requestDrain → executeRescanEntry → submitCandidate`（F-13——手动刷新端接到同一补扫候选链，不得把分段②写成已验证）；
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '分段②`[待依赖 @B06]`' -SimpleMatch -Encoding utf8
→ 1 命中；L892
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern 'crawl_engine_unavailable' -SimpleMatch -Encoding utf8
→ 2 命中；L628,892
```

### S-05 · `:690` 组件内去重表（§3 组件表）

- **方式**：改法（删旧句）。`按 (artistId, roundId) 去重执行` 改为持久游标 `completedSeq` 一次性消费（游标已 ≥ 该轮即不再执行），并明写不持组件内去重表。
- **落点行号**：`artifacts/B05/m5-plan.md:690`（§3 组件表 `WaterfallPage.vue` 行；`:680`／`:707` 为权威）
- **替换前原文（逐字）**：

```text
完成事件经 GET 核对后按 `(artistId, roundId)` 去重执行「刷新＋重锚＋回顶」
```

- **替换后原文（逐字）**：

```text
完成事件经 GET 核对后按持久游标 `completedSeq` 一次性消费（游标已 ≥ 该轮 `completedSeq` 即不再执行）；不持组件内去重表，消费后执行「刷新＋重锚＋回顶」
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按 `(artistId, roundId)` 去重' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按持久游标 `completedSeq` 一次性消费' -SimpleMatch -Encoding utf8
→ 3 命中；L27,690,918
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '不持组件内去重表' -SimpleMatch -Encoding utf8
→ 2 命中；L690,918
```

### S-05 · `:918` 组件内去重表（§7 [选择] 行·左栏）

- **方式**：改法（删旧句／指向权威）。`前端按 (artistId,roundId) 实例去重` 改为持久游标 `completedSeq` 一次性消费＋不持组件内去重表。
- **落点行号**：`artifacts/B05/m5-plan.md:918`（§7 [选择] 完成事实消费，第 1 格）
- **替换前原文（逐字）**：

```text
前端按 `(artistId,roundId)` 实例去重；
```

- **替换后原文（逐字）**：

```text
前端按持久游标 `completedSeq` 一次性消费（游标已 ≥ 该轮 `completedSeq` 即不再执行）；不持组件内去重表；
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '实例去重' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按持久游标 `completedSeq` 一次性消费' -SimpleMatch -Encoding utf8
→ 3 命中；L27,690,918
```

### S-05 · `:918` 组件内去重表（§7 [选择] 行·中栏）

- **方式**：改法（删旧句）。理由格内的 `去重键覆盖合法交错与重读` 改为 `游标覆盖合法交错与重读`，与唯一身份同一口径。
- **落点行号**：`artifacts/B05/m5-plan.md:918`（§7 [选择] 完成事实消费，第 2 格）
- **替换前原文（逐字）**：

```text
去重键覆盖合法交错与重读
```

- **替换后原文（逐字）**：

```text
游标覆盖合法交错与重读
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '去重键覆盖合法交错与重读' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '游标覆盖合法交错与重读' -SimpleMatch -Encoding utf8
→ 1 命中；L918
```

### S-05 · `:683` 追加命中：B08 渲染面的去重身份

- **方式**：改法（删旧句／指向权威）。同一权威的脏副本：B08 渲染面仍写 `按同一 (artistId, roundId) 去重`；改为 `按同一持久游标 completedSeq 消费`，`唯一通知的消费身份由本批给出，B08 不再造第二套判定` 保留原字面。
- **落点行号**：`artifacts/B05/m5-plan.md:683`（§2.6 B08 渲染面）
- **替换前原文（逐字）**：

```text
按同一 `(artistId, roundId)` 去重
```

- **替换后原文（逐字）**：

```text
按同一持久游标 `completedSeq` 消费
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按同一 `(artistId, roundId)` 去重' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按同一持久游标 `completedSeq` 消费' -SimpleMatch -Encoding utf8
→ 1 命中；L683
```

### S-05 · `:27` 追加命中：§1 归属表 689 行的去重身份

- **方式**：改法（删旧句／指向权威）。`按完成身份去重` 改为 `按持久游标 completedSeq 一次性消费`，与 `:680` 唯一身份同一口径。
- **落点行号**：`artifacts/B05/m5-plan.md:27`（§1 归属表 689 行）
- **替换前原文（逐字）**：

```text
并按完成身份去重
```

- **替换后原文（逐字）**：

```text
并按持久游标 `completedSeq` 一次性消费
```

- **验证命令与实际输出**：

```text
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按完成身份去重' -SimpleMatch -Encoding utf8
→ 0 命中
PS> Select-String -LiteralPath artifacts\B05\m5-plan.md -Pattern '按持久游标 `completedSeq` 一次性消费' -SimpleMatch -Encoding utf8
→ 3 命中；L27,690,918
```

## §3 全文自查（派单 §6.4 七项，实际输出照录）

> 本机判定一律用只读检索 `Select-String -SimpleMatch`；命令与输出逐行照录。

```text
PS> Select-String -SimpleMatch -Pattern '不挂 ' artifacts\B05\m5-plan.md
→ 0 命中

PS> Select-String -SimpleMatch -Pattern '按 `(artistId, roundId)` 去重' artifacts\B05\m5-plan.md
→ 0 命中

PS> Select-String -SimpleMatch -Pattern '实例去重' artifacts\B05\m5-plan.md
→ 0 命中

PS> Select-String -SimpleMatch -Pattern '不要求 (c) 的确定性证据' artifacts\B05\m5-plan.md
→ 0 命中

PS> Select-String -SimpleMatch -Pattern 'clusters` 由 `SIM/REPO:listClusters` 供货' artifacts\B05\m5-plan.md
→ 0 命中
（同一事实的另一种写法也已清零：`clusters 由 `SIM/REPO:listClusters` 供货` → 0 命中）

PS> Select-String -SimpleMatch -Pattern 'dpy_account_provider_unavailable' artifacts\B05\m5-plan.md
→ 4 命中；L515,L836,L853,L889
  同句同码：L515「`accountBoundaryOf` 未注入时返回 503 `dpy_account_provider_unavailable`」；L889「路由仍挂载，返回 503 `dpy_account_provider_unavailable`」

PS> Select-String -SimpleMatch -Pattern 'crawl_engine_unavailable' artifacts\B05\m5-plan.md
→ 2 命中；L628,L892
```

## §4 新增判据计数为零（派单 §6.3，实际输出）

```text
[listClusters(roundId) ->] => 1；L80
[listLiveClusters({ roundId }) ->] => 1；L83
[按 `status` 分派同一读面] => 1；L513
[分派唯一处见 §2.3] => 1；L90
[一次性消费的唯一身份] => 1；L680
[dedupe] => 0
[seen] => 6；L28,L420,L477,L744,L888,L910
```

- `listClusters` 与 `listLiveClusters` 仍是两个具名导出（签名各 1 处：L80／L83）；供货分派只有 §2.3 一处（L513），L90 只是指向该处的指针，不是第二权威。
- 一次性消费的唯一身份仍是持久游标 `completedSeq`（L680）；`dedupe` 0 命中；`seen` 的 6 处全部是整改前既有的 `seenStateOf`／已看判定（L28,L420,L477,L744,L888,L910，本次未改动），未新增 `seen` 字段或表、未新增去重表。
- 未新增第三个读面／第三个状态／第三个交付状态值：`partial` 与 `[待依赖 @B06]` 沿用 §1 归属表与 §6 既有字面，本次未改其值集。

## §5 指纹复算（两种独立口径，均不读旧末行）

口径沿用 `:942`：正文＝文件首字节起、到末行前导 `CRLF` 之前的全部字节；`lines` ＝正文内 `CRLF` 个数。

```text
# ① node（读字节、按 CRLF 切分）
TOTAL_BYTES=304421  CRLF_TOTAL=947
BODY_BYTES=304303   BODY_CRLF=945
BODY_SHA256=61bae6c873fd38e2a0fee3ebd5762c5374cad72a5793193a40bebba949a54a50
WHOLE_SHA256=68c85872f29f3b4569921f39a1250506a83f4351df67a6271de81c88b129b885

# ② PowerShell（[IO.File]::ReadAllBytes ＋ SHA256）
TOTAL_BYTES=304421
CRLF_TOTAL=947
BODY_BYTES=304303
BODY_CRLF=945
BODY_SHA256=61bae6c873fd38e2a0fee3ebd5762c5374cad72a5793193a40bebba949a54a50
WHOLE_SHA256=68c85872f29f3b4569921f39a1250506a83f4351df67a6271de81c88b129b885

# ③ 逆替换复算（把本次 14 处替换逆序还原＋还原旧末行，验证「只改了这些子串」）
rebuilt bytes 303143  sha 4800bcb47701de53d4393ed85d8ac703f926efa0ce5eca84d04a0f166407faac
match original true

# ④ 文件末行（实际读出）
M5_PLAN: PASS-READY bytes=304303 lines=945 sha256=61bae6c873fd38e2a0fee3ebd5762c5374cad72a5793193a40bebba949a54a50
```

## §6 未改动（派单 §6.6）

本次只写两个文件：`artifacts/B05/m5-plan.md`（整改）、`artifacts/B05/m5/remediation-r7.md`（本报告）。以下只读面 mtime 均早于整改写入时刻 `2026-11-19 20:43:50`：

```text
review-checklist-part01.md        2026-11-19 10:07:55
comparator-vectors.json           2026-11-19 19:10:59
legacy-similarity-spec.md         2026-11-19 19:35:24
legacy-similarity-constants.json  2026-11-19 18:28:08
artifacts/B05/review-m5           最新 2026-11-19 20:37:00（B05M5-part01-first-r8.md）
artifacts/review-dispatch         最新 2026-11-19 20:25:22（B05M5-part01-second-r8.md）
tools                             最新 2026-11-19 11:41:08
src                               最新 2026-11-17 09:44:33
tests                             最新 2026-11-17 17:27:53
```

## §7 五项逐条自证

1. **功能完整**：5 条反例共 14 处替换点逐点落表（§2），每点给出替换前后逐字文本、落点行号、验证命令与输出；seq 归属与 `partial`／`[待依赖 @B06]` 值未改、未移除任何 seq。
2. **模块化**：未新增模块、未新增导出面；`listClusters`／`listLiveClusters` 仍为两个具名导出且分派单点（§4）；未新增全局／模块级可变状态、未新增跨域 import。
3. **禁止补丁套补丁**：14 处全部为删旧句或把副本指向权威，未在旧句后追加「以 `:xxx` 为准」式补丁；旧措辞在全文 0 命中（§3）。
4. **禁止给不存在的东西加判定**：未新增第三读面／第三状态／第三交付状态值（§4）；`crawl_engine_unavailable` 与 `dpy_account_provider_unavailable` 均为 `:628`／`:515` 已定的类型化 503，不是新判定。
5. **必须留下良好的修改空间**：去重身份收敛到 `completedSeq` 一处（L27／L683／L690／L918 同指 L680）；簇供货分派收敛到 §2.3 一处（L513），副本只作指针（L90）；DPY 路由「恒挂载＋503」在 L515／L836／L853／L889 四处同义，定义单点在 `:515`，后续改动只需改一处。

M5_PLAN_REMEDIATION_R7: DONE bytes=304303 lines=945 sha256=61bae6c873fd38e2a0fee3ebd5762c5374cad72a5793193a40bebba949a54a50
