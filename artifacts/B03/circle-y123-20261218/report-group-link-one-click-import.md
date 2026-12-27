# 第二阶段补充只读调研报告：搜索框平台链接现场建联及一点击完整导入

- 日期：2026-12-19（代码、测试与日志快照截至约 03:16 CST）
- 工作目录：`D:\program files\tools\codeg-YDP`
- 调研方式：只读代码与账目核对；隔离目录 `D:\tmp\r275-link-20261219\` 运行定向测试与纯函数探针；未访问真实外站、未查生产库、未重启生产、未构建公共 `dist`、未修改产品源码/测试/需求原件、未提交。
- 重要边界：本报告只讨论**已知平台链接/可识别链接的解析与建联**；未知出处图片的内容反向搜图是另一任务，本轮没有上传图片，也没有把本地反向搜图测试当成本任务的端到端成功。
- 重要时点：调研期间工作树有并行任务更新（`835-compact-prefix-inputs.test.mjs` 03:04:53、`25-coop-first-author.test.mjs` 03:05:07、`549-general-circle-identity.test.mjs` 03:07:22 等），本报告不把旧日志结果冒充当前最新测试结果。

## 0. 结论摘要

**当前建表模式已经具备“已知平台链接/ID → 现场解析 → 取得账号候选 → 按证据建联”的主干，但还不是跨站通用、真正一点击完成的导入流程。**

已成立或已有可运行证据的部分：

1. 用户可用的添加入口不是顶栏搜索框。顶栏搜索框 `src/web/shell/TopBar.vue:19-22` 是 `readonly` 的当前勾选画师展示；真正的入口是画师侧栏 `PanelHeader.vue:34-51` 的 `data-testid="panel-search"`，提示为 `画师名称 / UID / 作品 ID / URL`。
2. 搜索框提交任意 http/https URL 会走 `/api/identify` 远程识别（`src/web/misc-search/artist-search.js:159-177`）。支持的主要已知形态包括 Pixiv 主页/作品/图片 CDN、Y/D 作品与作者标签、G/R34 作品与标签列表、12 个一手站点的主页与作品 URL。
3. 空库且唯一强候选时，前端自动附 `createArtist: true`；后端 `createArtistFromIdentification` 会新建 confirmed 画师、默认勾选并 `enrollStartup: true`，再自动写入绑定（`src/web/misc-search/artist-search.js:175-177`、`src/server/identity/binding.js:246-259`）。
4. 已有画师时，搜索提交本身不自动落到某个画师；候选区要求先选择目标画师，再点击「关联至画师」（`src/web/artist-panel/SearchCandidates.vue:12-25`）。这一步在服务端仍走 `autoAssociate`，绑定来源为 `auto`，不是人工绑定来源。
5. 弱证据或多候选只进入 `binding_candidate` 待确认，不写账号/绑定表；人工确认入口是 `POST /api/binding-candidates/:id/confirm`（`src/server/identity/binding.js:235-244`、`src/server/identity/routes.js:37-40`）。

尚未成立或明显不完整的部分：

1. **逐站 URL 能力不一致**：Y/D/G/R34/S 的真实画师主页不被 `parseHomepageUrl` 识别；G/R34/S 没有文本 ID 前缀；S 默认没有 active 种子行；D/G/R34/S/一手站点直图 URL 不识别；Yande 常规 `/image/<md5>.jpg` 直图探针未识别，代码只把部分 MD5 形态作为 `lead`，`workLinkOf` 不返回 Yande MD5。
2. **一点击只在窄条件下成立**：空库、唯一强候选、URL 形态受支持时接近成立；已有画师需要二次选择并点击「关联至画师」，弱/多候选需要人工确认，不能称为“一点击完整导入”。
3. **目录生成/复用未闭环**：URL-only 新建画师只写身份库，不创建文件系统目录；目录主要在本地文件迁移或下载写入时创建（`src/server/library/split-folder.js:14-27`、`src/server/download/writer.js:75-107`）。没有本地文件匹配时不按同名目录复用。
4. **首次全量抓取与最终瀑布流没有端到端证据**：新画师 `enrollStartup` 事件链、候选/相似度/发布/瀑布流代码链存在，但真实外网抓取、封面生成、作品进入瀑布流没有在本轮验证；`first_full_done` 在生产代码中没有置 1 的调用；`/api/identify` 只对 Y/D 直接调用 `discoverArtist`。
5. **同站第二账号专用提示未落地**：服务端返回错误码 `artist_folder_conflict`，当前工作树 835 测试期望中文「一个画师文件夹仅支持绑定一条类danbooru建表结果」，产品源码未实现；候选确认前端也不读取 `payload.error`，通知弹窗会显示原始错误码。
6. **第一顺位个人作者规则尚未接入链接作品识别**：`creditIndex`/`credit-import` 有第一顺位逻辑，但 `/api/identify` 的 `resolveNamedWork` 仍把全部 artist 标签作为候选，未按最新裁定过滤合作作品中的非第一顺位署名。
7. **通知时机偏早**：弱/多候选当前立即 `queueCandidate`，通知域立即把 pending 候选投影为 A04；最新裁定要求确认没有可建联证据后才进入通知栏，当前代码没有延迟到完整核查后的策略。

## 1. 规则、账目与材料依据

### 1.1 原始 grill 与现行有效规则

- `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 中 `G-CAND-14`（约第 105 行）：
  - 「不新增一次粘贴多个不同画师的主页链接并批量识别、预览或入库的专门功能，维持旧版单次输入一位画师的主页/作品URL或编号，经核验后识别、人工处理歧义并入库的既有能力。」
  - 因此本任务是一次输入一个链接/编号的识别与建联，不是批量导入多个画师链接。
- 同文件 `G-CAND-526`（约第 890 行）：
  - 多候选沿用画师列表搜索框下方候选区，默认显示可信名称、平台、稳定 UID、已核实主页；按需展开真实依据和冲突说明。
  - 同名/别名/相似名不代表同人；弱证据不得自动合并；保持名称/UID/PID/YID/链接查找、人工确认和原有入库反馈。
- `ledger/BATCH_PLAN.csv:836`：seq `835` → `PF-007`，B12。
- `ledger/rules.jsonl` seq 835：`PF-007` 为 `NO_GRILL`，记录“P来源作者主页必须输入UID/主页而非作品PID”的输入合法性与避免错误身份绑定要求；本轮没有把它扩写成新的 grill 规则。
- `ledger/BATCH_PLAN.csv:595`：seq `594` → `GM-012`，B02，补入新绑定平台账号的历史作品按既有准入和去重规则进入候选。
- `ledger/BATCH_PLAN.csv:1099`：seq `1098` → `S08-3/Pixiv`，B02，跨来源发现与 Pixiv 证据链。

### 1.2 2026-12-19 最新用户裁定（工作台账）

`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md`：

- 第 24 行：
  - 手动绑定遇自动拆分冲突时保留手动绑定，提示用户确认后才拆分（1B）。
  - 合作作品中非第一顺位个人画师的参与署名不能作为两份独立自动绑定证据；两张作品的第一顺位个人画师相同则绑定该个人；第一顺位不同则继续核查后续未归属作品和建表证据，直到确认没有可建联证据才进入通知栏，禁止过早生成待确认（2）。
  - 同一文件夹未绑定该类 Yande 站时同时有两个足够证据的账号，两者均待确认、用户选择（3A）。
- 第 28 行：类 Yande/Danbooru 同站不同个人账号限制、拒绝提示；保留正常首次/跨站/一手站多账号和勾选行为。
- 第 29 行（本任务验收口径）：输入画师平台主页链接，依据站点特征及真实账号 ID 查证并进入建联；输入作品页面或可识别图片链接时反查真实作者账号，复用同一建联和导入流程；一点击后创建/复用画师及目录、按证据建立账号绑定、触发完整首次导入和全量抓取，后续封面与瀑布流按既定发布流程推进；证据不足不自动绑定。
- 第 30 行：本报告为本项单独前置调研；与未知出处图片反向搜图区分。
- 第 32 行：作品、账号和目录出现冲突证据时按裁定待确认，保护人工绑定；不得无建表证据及两作品归属证据自动绑定。

## 2. 搜索框入口与前端流程

### 2.1 入口归属

| 位置 | 事实 | 结论 |
|---|---|---|
| `src/web/shell/TopBar.vue:19-22` | `input type="search"` 绑定当前勾选画师名，`readonly` | 顶栏不是添加入口，不能在此输入平台链接建联 |
| `src/web/artist-panel/PanelHeader.vue:34-51` | `data-testid="panel-search"`，placeholder `画师名称 / UID / 作品 ID / URL`，Enter/按钮触发 `submit` | 真正的搜索框入口 |
| `src/web/artist-panel/ArtistPanel.vue:7-24,336-340` | 接入 `PanelHeader`；`onSubmit` 切回 search 后调用 `session.submit(text)` | 提交进入 `artist-search` 会话 |
| `src/web/artist-panel/PanelList.vue:21-28` | `identify` 非空时渲染 `SearchCandidates` | 识别结果在搜索框下方候选区展示 |
| `src/web/artist-panel/ArtistPanel.vue:347-366` | 处理 `associate`、`confirmed`；确认后关闭候选并刷新 | 关联/确认后的 UI 回流 |

### 2.2 提交形态判定

`src/web/misc-search/artist-search.js`：

- `asHttpUrl`（8-15）：仅接受 http/https。
- `submit`（159-173）：
  - 任意 http(s) URL → `identifyTerm(term, { url: term })`；
  - 非裸 `yid`/`did` 作品号 → 先本地查，零命中再 `identify`；
  - `parseIdentifyId` 命中且（非裸编号或本地无 UID 命中）→ `identify`；
  - 其他文本 → 只做本地 `local`，不远程识别。
- `identifyTerm`（175-177）：仅当当前 `artists().length === 0` 时自动附 `createArtist: true`；否则不带 `createArtist`。
- `associate`（190-193）：沿用上次保存的 `form`，追加 `{ artistId }` 或 `{ createArtist: true }`，再请求 `/api/identify`。
- `retry`（229-234）：沿用原 `form`，不重新解析词形；失败重试不会把链接改成名称搜索，反之亦然。

### 2.3 候选区、确认按钮与错误展示

`src/web/artist-panel/SearchCandidates.vue`：

- 12-25：有已有画师目标且候选均未 `queued` 时，显示目标画师下拉框和「关联至画师」按钮。
- 27-46：候选摘要显示名称、平台、UID、主页（没有则「主页未核实」）；「查看依据」展开强度、证据项、冲突说明。
- 103-120：确认候选只调用 `POST /api/binding-candidates/:id/confirm`；只有返回 `payload.account` 才 emit `confirmed`，否则统一显示「确认未生效，请核对候选状态。」。
- 该确认逻辑**不读取 `payload.error`**，因此即使服务端返回同站第二账号的专用错误文案，当前候选区也只会显示通用提示。
- `src/server/identity/candidate-reads.js:2-5` 的 `candidateView` 会过滤 `catalog_tag` 证据；搜索候选区可能对由作者标签/作品标签建立的候选显示「未获得可核实的匹配依据」（`SearchCandidates.vue:39`），这是当前证据展示与内部证据之间的可见缺口。

通知侧：

- `src/server/wiring/notification-domain.js:44-46` 把 `binding_candidate.listPending()` 投影进通知域。
- `src/server/notifications/cards.js:78-80` 生成 `A04`。
- `src/web/shell/BindingCandidateDialog.vue:93-121` 确认/否认候选，失败显示 `未生效：${err.message}`。
- `src/web/shell/notification-api.js:4-12` 对非 2xx 抛 `Error(payload.error)`；当前服务端错误体只有错误码时，弹窗显示的是 `未生效：artist_folder_conflict`，不是用户指定的中文提示。

## 3. 服务端识别、核实、绑定与后续链路

### 3.1 输入解析分支

`src/server/identity/input-resolve.js`：

- `resolveIdentifyInput`（314-352）：
  - `input.url`：先 `parseHomepageUrl(url.href, ...)`；
    - 未识别为主页时，取 `clientFor.moeSourceOf(url.origin)`，再试 `artistTagLinkOf(url, instance) ?? workLinkOf(url.href, instance)`；
    - 命中作品/标签引用 → `resolveReference`；
    - 否则进入 `resolveHomepage`，实际 `fetchGet(url.href)` 并校验最终 URL。
  - `input.text`：只经 `parseIdentifyId`（`src/shared/identify-id.js:1-14`），支持 `pid`/`uid`/`yid`/`did`，裸数字默认 `pid`；其他文本返回 `uncertain`。
  - 结构化 `yTag`/`dTag`：分别走 Y/D 作者标签精确查询（`resolveNamedArtist`，302-308）。
  - 仅 `platform` + `accountUid`：生成弱证据候选，不发站点请求、不写绑定（338-349）。
- `resolveReference`（63-77）：
  - first-party 来源走 `resolveGalleryArtist(source, id:workId)`；
  - 标签名走 `resolveNamedArtist`；
  - P 作品走 `resolvePixivWork`；
  - Y/D/G/R34 作品走 `resolveNamedWork`。
- `resolveHomepage`（93-141）：
  - first-party 主页直接 `resolveGalleryArtist`；
  - 其他先 HTTP GET 页面，非 2xx/CF challenge/网络失败返回 `uncertain`/`unreachable`；
  - 重定向后重新 `parseHomepageUrl`，入口与终点 UID 不一致判 `uncertain`；
  - P 真实主页或旧式 `member.php` 必须经 `verifyPixivHomepage` → `confirmPixivUser` 核对同一 UID。

### 3.2 平台核实与失败/多候选

- P：
  - `confirmPixivUser`（159-165）调用 `client.fetchUser(uid)`，要求返回的 UID 一致；失败按 `failureOutcome` 映射。
  - `resolvePixivWork`（187-206）调用 `client.fetchIllust(pid)`，从 `sourceWorkId` 取作者 UID，返回 `cross_link` 作品证据。
  - `resolvePixivUser`（209-228）由 `confirmPixivUser` 核实，返回 `homepage_link`。
  - 测试 `835-homepage-evidence.test.mjs` 覆盖真实 Pixiv 主页四种形态、查无、CF challenge、断线、旧式 `member.php`；成功/失败边界均按预期，不写错误绑定。
- Y/D/G/R34：
  - `resolveNamedWork`（269-299）：Y 取 `artistNamesFromTagMap`，D 取 `danbooruCredits` 中 `artist` 类型；随后 `resolveNames` 对每个名字调用 `fetchArtist`。
  - `resolveNames`（236-266）：G/R34 要求 `artist.id === name`，其他来源要求数字 ID；只有单一作者且满足验证条件时才给 `cross_link` 强证据，多作者当前只留 `catalog_tag` 并落为弱候选。
  - G/R34 的 `fetchArtist` 通过 `fetchPosts({ tags: name })` 查找 `tagTypes[name] === 'artist'` 的作品（`src/server/platform/adapters/gallery-booru.js:30-36`）；R34 无启用 gallery 账号会走 `auth_invalid`（`src/server/platform/accounts/gallery-accounts.js:104-130`），识别返回 `uncertain`。
- 失败/多候选测试：
  - `835-unresolved.test.mjs`：查无、非 2xx、CF challenge、断线不产候选、不写绑定。
  - `835-multi-candidate.test.mjs`：多画师作品全部进人工确认，不写绑定。
  - `835-artist-tag-url.test.mjs`：Y/D 标签 URL 只绑定选定目标；新 Y 标签绑定触发 targeted discovery。

### 3.3 唯一绑定写入、人工保护与同站第二账号

`src/server/identity/binding.js`：

- 强证据类型（13-21）：`homepage_link`、`cross_link`、`local_work_author`（verified）、`empty_folder_exact`（EXACT_FOLDER）；`catalog_tag` 不算强证据。
- 自动分流（235-244）：`autoAssociate` 遇弱证据直接 `queueCandidate`；强证据走 `writeBinding(..., origin: 'auto')`。
- 人工入口（`src/server/identity/routes.js:2-3,37-63`）：
  - 入口① `POST /api/binding-candidates/:id/confirm` → `confirmCandidate` → `writeBinding(origin: 'manual')`；
  - 入口② `POST /api/accounts` → `writeBinding(origin: 'manual')`。
  - 搜索框的「关联至画师」不是人工入口，它走 `/api/identify` 的 `autoAssociate`，绑定来源仍是 `auto`。
- 人工优先（126-150）：
  - 自动识别命中已有人工绑定时记录 `auto_skipped_manual` 并跳过，不改写人工行；
  - 人工改判到另一画师会记录 `binding_reassigned` 并改绑；
  - 自动重复命中已自动绑定记录 `auto_skipped_bound`。
- 重复导入幂等：
  - `835-input-kinds.test.mjs:46-60` 验证同一画师的多种等价输入重复提交只落一条自动绑定；
  - `writeBinding` 对人工同画师幂等返回 `idempotent`，对自动已绑定跳过。
- 同站第二账号：
  - `occupiedCatalog`（103-106）针对 `classifiedSources()` 中同一平台已有非归档不同 UID 的画师；
  - `writeBinding`（119-123）：自动遇到冲突 → `queueCandidate`；人工遇到冲突 → 抛 409 `artist_folder_conflict`；
  - `restoreAccount`（349-362）恢复归档账号时同站冲突同样抛 `artist_folder_conflict`；
  - `549-general-circle-identity.test.mjs:217` 的「catalog sites reject a second personal UID, first-party sites remain independent」通过，方向与最新裁定一致；
  - 但指定中文提示「一个画师文件夹仅支持绑定一条类danbooru建表结果」在当前产品源码中未找到，当前 `src/server/errors.js:15-19` 与 `src/server/http.js:135,148` 只透传错误码。

### 3.4 建档、初次选中与目录

- `registerArtist`（`binding.js:64-71`）：只创建 confirmed 画师并写身份库；`selected`、`enrollStartup` 由调用方传入。
- `createArtistFromIdentification`（246-259）：
  - 单候选强证据：命中已绑定账号则复用该画师，否则 `registerArtist({ selected: true, enrollStartup: true })`，再 `autoAssociate`；
  - 多候选/弱证据：`findPendingIdentification` 或 `startIdentification`，不默认勾选，逐个 `autoAssociate`（弱候选入队）。
- `afterBind`（43-49）：`confirm` 时仅当 `finishIdentification` 将待识别画师转为 confirmed 才 `setSelection(artistId, true)`；已 confirmed 画师不会因 URL 关联自动改变勾选状态。
- 目录生成/复用：
  - URL-only 新画师只走 `createArtistFromIdentification`/`registerArtist`，不调用 `mkdir`；
  - `identifyWithFiles`（`split-candidate.js:133-153`）仅在 library 存在且所有候选都有 `catalog_tag` 时尝试本地文件匹配；无本地匹配时仍回到 `createArtistFromIdentification`；
  - `importCredit`（89-131）在本地匹配存在时按 `toFolderName(displayName).localName` 找现有目录：无账号且目录存在则复用，否则新建/迁移；`withSplitFolder.assign`（`src/server/library/split-folder.js:14-27`）负责 `mkdir` 和 `upsertFolder`；
  - 下载 writer 在写文件时 `mkdirSync(..., { recursive: true })`（`src/server/download/writer.js:75-107`）。
  - 因此“输入链接一点击就立即创建/复用画师目录”当前没有通用实现。

### 3.5 首次全量抓取、封面与瀑布流

- 抓取集合与启动登记：
  - `afterBind` 对 confirmed 画师调用 `repo.addFetchScope(artistId, { enrollStartup })`；
  - `src/server/identity/fetch-scope.js:19-22` 仅在插入新行、`enrollStartup` 为真且未被 hold 时 `queueMicrotask` 通知；
  - `src/server/main.js:126` 把 `onFetchScopeAdded` 接到 `crawlStartup.enroll`；
  - `src/server/crawl/startup.js:11-20` 检查 round、已 enrolled、fetch scope，取第一个账号，调用 `rounds.admitStartupTask` 和 `scheduler.ensureTask({ scope: decideFetchMode({ firstFullDone: account?.first_full_done }) })`。
- 当前实际 `enrollStartup` 来源：
  - 空库唯一强候选的新画师：`registerArtist({ selected: true, enrollStartup: true })`，可触发通知；
  - 人工确认候选：`writeBinding` 的 `manualConfirmation` 仅在证据含 `local_work_candidate` 时 `enrollStartup: true`（`binding.js:113-116`）；URL 证据（`homepage_link`/`cross_link`/`catalog_tag`）不会触发；
  - 自动绑定已有画师：`writeBinding` 仅在证据含 `local_work_author`/`empty_folder_exact` 时 `enrollStartup: true`（`binding.js:112,188`）；URL 自动关联不会触发；
  - `/api/identify` 路由（`src/server/identity/identify.js:53-63`）只在绑定账号存在且 `platform === 'Y' || 'D'` 时调用 `discoverArtist`；P/G/R34/S/一手站点没有直接 `discoverArtist`。
- `first_full_done`：
  - `src/server/identity/repository.js:242-244` 有 `setAccountFirstFullDone`；
  - `src/server/identity/binding.js:162,357` 只在拆分/恢复时置 0；
  - 生产代码中未检索到置 1 的调用（仅测试手动置 1）；因此 `decideFetchMode`（`src/server/crawl/scope.js:7-9`）在真实流程中可能长期返回 `full_history`。
- 作品进入瀑布流的现有代码链：
  - `src/server/crawl/record-pairs.js:7-55`：准入写 work/work_source/work_version，`gates.submitCandidate`，要求 resolution，再 `pairs.cover`、`pairs.similarity`；
  - `src/server/crawl/gates.js:13-63`：`candidate` → `gate_pending` → 整轮空闲 `settling` → 相似度回执后 `released`/`partial_released`；
  - `src/server/crawl/publishing.js:16-52`：`publishArtist`、`settle`、`afterTask`；
  - `src/server/waterfall/released-facts.js:19-31`：`listReleased` 从 `gates.releaseSet` 跨轮去重，供瀑布流仓储读取。
  - 本轮只做静态核对，没有运行真实外网抓取、封面生成或浏览器瀑布流端到端，不能宣称 URL 导入后的作品一定可见。

### 3.6 第一顺位个人作者归属

- `src/server/identity/coop-credits.js:2-54`：`creditIndex` 将 classified 来源的署名分为 `people`/`groups`，`first = people[0] ?? groups[0]`，并输出 `shared`、`collaborators`、`groupIds`。
- `src/server/identity/credit-import.js:45-83`：`creditOwner` 使用 `creditIndex` 的 `first/person/personId/circleOnly`，这是本地建表/混档归属路径。
- 但 `/api/identify` 的作品链接路径（`src/server/identity/input-resolve.js:269-299`）：
  - Y 取 `artistNamesFromTagMap` 的全部 artist 条目；
  - D 取 `danbooruCredits` 的全部 artist 标签；
  - 没有调用 `creditIndex`，也没有过滤非第一顺位个人画师；
  - 多作者作品会按 `resolveNames` 生成多个候选并落为弱候选，而不是按“第一顺位个人作者”处理。
- 结论：最新裁定的第一顺位个人作者规则目前主要落在本地建表/混档链路；链接现场建联的作品反查路径尚未对齐，需在后续整改中统一到同一权威实现。

## 4. 逐站能力矩阵

### 4.1 主要站点输入形态（纯函数探针 + 代码路径）

探针日志：`D:\tmp\r275-link-20261219\url-matrix.log`（18 个站点键、53 条 URL 探针及 ID 文本探针；**纯函数解析结果，不是外网端到端验证**）。

| 站点 | 主页 URL | 作品 URL | 直接图片 URL | 作者标签 | 文本 ID | 核实/失败/多候选 |
|---|---|---|---|---|---|---|
| P（Pixiv） | 支持真实 `/users/<uid>`、`/<lang>/users/<uid>`、`/users/<uid>/illustrations`、`/u/<uid>`、旧式 `member.php?id=`（`profile.js:56-74,81-105`） | 支持 `/artworks/<pid>`、`/<lang>/artworks/<pid>`、`member_illust.php?illust_id=`；`/i/<pid>` 为短链 lead，`workLinkOf` 不直接返回 | **支持** `i.pximg.net` 的 `img-original`/`img-master`/`img-thumb`/`img/c`，提取 PID 与页号（`source-url.js:169-178`） | 无专门标签 URL | `pid555`、`uid9001`、裸 `555`（默认 pid） | 主页经 `fetchUser`，作品经 `fetchIllust`；查无/CF/非 2xx/断线不产候选；单作者强证据 |
| Y（Yande.re） | **不支持**真实 `/artist/show/501`，探针全 null | 支持 `/post/show/777`、`/post/view/<id>`、`/post/show?id=` 等（`source-url.js:183-211`） | **未形成完整路径**：常规 `/image/<md5>.jpg` 探针全 null；`yandeMd5FromUrl` 只检查 `segments[1]` 且 `workLinkOf` 不返回 MD5，`sourceWorkOf` 仅作 `lead`（`source-url.js:215-266`） | 支持 `/post?tags=artist_name`（`artistTagLinkOf`，46-58） | `yid777`；裸数字默认 pid | 作品经 `fetchPostTags` + `fetchArtist`；单作者强，多作者弱候选；`/artist/show` 不走主页核实 |
| D（Danbooru） | **不支持**真实 `/artists/601`，探针全 null | 支持 `/posts/888`、`/post/show/<id>`（`source-url.js:202-209`） | **不支持** `cdn.donmai.us` 直图 | 支持 `/posts?tags=artist_name` | `did888`；裸数字默认 pid | 作品经 `fetchPost` + `fetchArtist`；单作者强，多作者弱候选 |
| G（Gelbooru） | **不支持** `index.php?page=artist&s=list&name=...` | 支持 `index.php?page=post&s=view&id=123` | **不支持** `img3.gelbooru.com` 直图 | 支持 `index.php?page=post&s=list&tags=art` | 无 `gid` 前缀（`gid123` 探针 null） | `fetchArtist` 用作品标签搜索，要求 `tagTypes[name] === 'artist'`；G 可匿名 `collect()`；R34 无启用 gallery 账号会 `auth_invalid` |
| R34（Rule34.xxx） | **不支持** `index.php?page=artist&s=list&name=...` | 支持 `index.php?page=post&s=view&id=123` | **不支持** `wimg.rule34.xxx` 直图 | 支持 `index.php?page=post&s=list&tags=art` | 无 `r34` 前缀（`r34123` 探针 null） | 同 G；R34 必须走已绑定 gallery 账号/站点路由，匿名请求返回 `auth_invalid`（`594-gallery-native.test.mjs:102-115` 通过） |
| S（Sakugabooru） | **默认不支持** `/artist/show/31` | **默认不支持** `/post/show/43`（纯函数全 null） | **不支持** `sakugabooru.com/image/...` | **默认不支持** `/post?tags=art` | 无 `sid` 前缀（`sid43` 探针 null） | `009_platform.sql:61-64` 只种子 P/Y/D；`clientFor` 对非 gallery 来源要求 `state === 'active' && origin`（`platform-clients.js:35-68`）；`119-all-sites.test.mjs:66-68` 是测试手工插入 active S/X 后才验证 `/post/show/43`、`/post?tags=art`，不代表默认安装可用 |

### 4.2 12 个一手站点输入形态

来源定义：`src/server/platform/firstparty.js:1-14`；解析：`firstPartyLink`（39-97）。以下 URL 形态均已由 `url-matrix.log` 探针覆盖；主页/作品可解析，**直接图片全部不识别，作者标签无专门形态，文本 ID 不支持**（`parseIdentifyId` 无一手站点前缀）。

| 站点 | 探针支持的主页 URL 形态 | 探针支持的作品 URL 形态 | 直接图片 URL | 文本 ID |
|---|---|---|---|---|
| TWITTER | `https://x.com/artist` | `https://x.com/artist/status/123456`、`https://x.com/i/web/status/123456` | 不支持（`pbs.twimg.com/media/...` 探针 null） | 不支持 |
| BLUESKY | `https://bsky.app/profile/artist.bsky.social` | `https://bsky.app/profile/artist.bsky.social/post/3kabc` | 不支持（`cdn.bsky.app/img/...` 探针 null） | 不支持 |
| SKEB | `https://skeb.jp/@artist` | `https://skeb.jp/@artist/works/123` | 不支持 | 不支持 |
| MISSKEY | `https://misskey.io/@artist` | `https://misskey.io/notes/abc123` | 不支持 | 不支持 |
| PAWOO | `https://pawoo.net/@artist` | `https://pawoo.net/statuses/123` | 不支持 | 不支持 |
| ARTSTATION | `https://www.artstation.com/artist` | `https://www.artstation.com/artwork/abc123` | 不支持 | 不支持 |
| DEVIANTART | `https://www.deviantart.com/artist` | `https://www.deviantart.com/artist/art/title-123456` | 不支持 | 不支持 |
| TUMBLR | `https://artist.tumblr.com` | `https://artist.tumblr.com/post/123456` | 不支持 | 不支持 |
| NEWGROUNDS | `https://artist.newgrounds.com` | `https://www.newgrounds.com/art/view/artist/slug` | 不支持 | 不支持 |
| BILIBILI | `https://space.bilibili.com/123456` | `https://t.bilibili.com/123456`、`https://www.bilibili.com/opus/123456` | 不支持 | 不支持 |
| WEIBO | `https://weibo.com/u/123456` | `https://m.weibo.cn/detail/123456`；**不支持** `https://weibo.com/123456/status/abc`（探针 null） | 不支持 | 不支持 |
| LOFTER | `https://artist.lofter.com`、`https://www.lofter.com/front/blog/home-page/artist` | `https://artist.lofter.com/post/1a2b_3c4d` | 不支持 | 不支持 |

一手站点核实方式：`parseHomepageUrl`/`firstPartyLink` 命中后进入 `resolveGalleryArtist`（`input-resolve.js:79-89`），调用 `client.fetchPosts({ tags: stableUid 或 id:workId })`，由 `firstPartyCatalog`（`src/server/platform/firstparty-catalog.js:59-100`）读取目录；不是独立的 profile API 核实。失败/空结果返回 `uncertain`，不写绑定。

### 4.3 阶段能力：解析、取得账号、建档、绑定、目录、完整调度、最终作品可见

| 站点/组 | 能解析 | 能取得账号/核实 | 空库唯一强候选建档/绑定 | 已有画师 | 目录 | 首次调度唤醒 | 最终瀑布流 |
|---|---|---|---|---|---|---|---|
| P | 主页/作品/直图；无标签/一手 ID | `fetchUser`/`fetchIllust`；测试覆盖成功与失败边界 | 可新建 confirmed 画师、默认勾选、`enrollStartup: true`、自动绑定 | 需选目标再「关联至画师」；写入 `auto`，不改已有 confirmed 勾选 | URL-only 不立即 `mkdir`；下载/本地迁移时才建 | 新画师可通知；已有画师 URL 关联不置 `enrollStartup`；无直接 `discoverArtist` | 仅静态代码链；无端到端验证 |
| Y | 作品/标签；主页不支持；直图仅局部 lead | 作品标签→`fetchArtist`；单作者强，多作者弱 | 同 P | 同 P；绑定后可走 `discoverArtist`（仅 Y/D） | 同 P | 新画师可通知；已有画师 URL 关联不置 `enrollStartup`；`discoverArtist` 只对 Y/D | 仅静态代码链；无端到端验证 |
| D | 作品/标签；主页/直图不支持 | `fetchPost`→`fetchArtist`；单作者强，多作者弱 | 同 P | 同 P；绑定后可走 `discoverArtist`（仅 Y/D） | 同 P | 同 Y | 仅静态代码链；无端到端验证 |
| G | 作品/标签；主页/直图/ID 不支持 | `fetchArtist` 用作品标签搜索；G 可匿名 | 同 P（在 G 可请求的前提下） | 同 P；无直接 `discoverArtist` | 同 P | 新画师可通知；已有画师 URL 关联不置 `enrollStartup` | 仅静态代码链；无端到端验证 |
| R34 | 作品/标签；主页/直图/ID 不支持 | 必须已启用 gallery 账号；匿名 `auth_invalid` | 同 G，但需有效账号/路由 | 同 G | 同 P | 同 G | 仅静态代码链；无端到端验证 |
| S | 默认全不支持；手工激活后测试可用 `/post/show`、`/post?tags` | 默认无 active 种子；激活后走 Moebooru 客户端 | 不能按默认安装声称可用 | 同左 | 同 P | 同左 | 未验证 |
| 12 个一手站点 | 主页/作品 URL 可解析；直图/标签/文本 ID 不支持 | 通过 `fetchPosts` 目录读取核实 | 单候选强证据可走新建路径（URL 证据为 `cross_link`，无 `catalog_tag`，不触发本地文件匹配） | 需目标/候选确认；无直接 `discoverArtist` | URL-only 不立即建目录 | 新画师 `enrollStartup: true` 可通知；已有画师 URL 关联不置 `enrollStartup` | 仅静态代码链；无端到端验证 |

## 5. 业务规则专项核对

### 5.1 重复导入

- `835-input-kinds.test.mjs:46-60`：同一画师的多种等价输入重复提交只落一条自动绑定，重复时返回 `skipped: true`。
- `binding.js:126-175`：人工同画师幂等；自动命中人工绑定跳过并记 `auto_skipped_manual`；自动命中已自动绑定跳过并记 `auto_skipped_bound`。
- 结论：重复导入幂等有代码和测试证据；但这不等于“重复导入时自动补全首次全量/目录/勾选”。

### 5.2 冲突候选与通知

- 自动遇同站冲突：`writeBinding` 转 `queueCandidate`（`binding.js:120-122`），候选保持 pending。
- 人工确认冲突：`writeBinding` 抛 409；`confirmCandidate` 在抛错前不会把候选改为 confirmed（`binding.js:263-278`），候选仍 pending。
- 通知：`notification-domain.js:44-46` + `cards.js:78-80` 立即把 pending 候选投影成 A04。
- 最新裁定要求“确认没有可建联证据才进入通知栏，禁止过早生成待确认”；当前代码在弱/多候选出现时立即入队，没有看到延迟到完整核查后的门槛。

### 5.3 人工绑定保护

- `binding.js:126-150` 人工绑定不被自动覆盖；`binding.test.js`/`routes.test.js` 22 条通过，覆盖人工优先、自动不改写、弱候选、候选确认、解绑重算和两个人工入口。
- 需要注意：搜索框「关联至画师」走 `/api/identify` → `autoAssociate`，不是 `origin: 'manual'`；若业务希望把用户主动选择目标视为人工绑定，需要单独裁定并调整入口语义。

### 5.4 同站第二账号拒绝与通知

- 方向已实现：`occupiedCatalog` + `classifiedSources()` 对 Y/D/S/G/R34 同站不同 UID 生效；自动入候选，人工 409。
- 通知/提示未完整：
  - 服务端错误仍是 `artist_folder_conflict`；
  - 候选确认前端忽略 `payload.error`，只显示通用失败；
  - A04 弹窗显示 `未生效：artist_folder_conflict`；
  - 当前工作树 `835-compact-prefix-inputs.test.mjs:96-98,150-152` 已改成期望 409 和中文提示，产品尚未实现该文案；因此若按当前测试重跑，预计仍失败（本轮未重跑）。

### 5.5 第一顺位个人作者归属

- 本地建表/混档：`creditIndex`/`credit-import` 已有第一顺位逻辑。
- 链接作品识别：`resolveNamedWork` 仍取全部 artist 标签，未按第一顺位过滤；多作者作品会全部作为弱候选入队。
- 与最新裁定（两作品第一顺位相同才自动绑定该个人；非第一顺位参与署名不能作为独立自动绑定证据；否则继续核查、不得早通知）尚未对齐。
- 并行测试 `tests/integration/identity/25-coop-first-author.test.mjs` 于 03:05:07 出现，覆盖 D/Y 两作品第一顺位、重复非第一顺位、不同第一顺位继续核查等场景；本任务未运行、未修改该文件，留待第二阶段既有测试任务处理。

### 5.6 与未知出处图片反向搜图的边界

- 本任务只处理“输入已知平台链接/可识别图片 URL，解析出平台和账号”，不做未知图片内容反向搜图。
- `1098` 的本地反向搜图/像素/短链测试是既有第二阶段测试，本轮只在部分日志中看到通过记录，未作为本任务端到端证据，也没有向外站上传任何图片。

## 6. 本轮实际测试与可执行证据

### 6.1 日志与结果

所有测试均使用隔离数据目录 `D:\tmp\r275-link-20261219\data`（或各测试自带隔离 fixture），未连接生产库；日志位于 `D:\tmp\r275-link-20261219\`。

| 日志 | 覆盖范围 | 实际结果 | 说明 |
|---|---|---|---|
| `835-targeted.log` | `835-input-kinds`、`835-compact-prefix-inputs`、`835-multi-candidate`、`835-unresolved`、`835-homepage-evidence`、`835-artist-tag-url`、`119-all-sites`、`594-gallery-native` | **tests 34 / pass 31 / fail 3 / skip 0**，退出码 1 | 详见 6.2；其中 119 的 S/X 是测试手工插入 active |
| `525-web.log` | `tests/unit/web` 的 525 搜索会话/草稿/入口归属/提示可见性等 | **tests 46 / pass 46 / fail 0 / skip 0**，退出码 0 | 覆盖 URL 失败重试保持形态、草稿恢复不外连、旧请求不覆盖新检索等 |
| `identity-binding.log` | `binding`、`routes`、`551-multi-account`、`539-external-profiles`、`1098-firstparty-multiple`、`1098-cross-source-discovery`、`549-general-circle-identity` 等组合 | **运行未正常结束**：在 551 后续 local P 场景挂起后 Ctrl-C；已落盘 **36 pass / 3 fail**，不是完整总数 | 3 个失败均来自 549 的 manual/circle anchor/typed circle anchor，调用 `assignOwner`；与既有报告一致 |
| `identity-binding-routes.log` | `tests/integration/identity/binding.test.js`、`tests/integration/identity/routes.test.js` | **tests 22 / pass 22 / fail 0 / skip 0**，退出码 0 | 人工优先、自动不改写人工、弱候选、候选确认、解绑重算、两处人工入口 |
| `url-matrix.log` | 直接调用 `firstPartyLink`、`parseHomepageUrl`、`artistTagLinkOf`、`workLinkOf`、`sourceWorkOf`、`parseIdentifyId` | 退出码 0 | 纯函数解析探针，不是网络端到端 |

### 6.2 835-targeted.log 的三个失败

1. `tests/integration/platform/594-gallery-native.test.mjs:117`（断言在 128 行）
   - 用例：`25 only a single matching artist tag supplies a first-party bridge`。
   - 场景：作品 `tags_artist: 'other second'`，只应让 `art` 提供桥接，`byName('other')` 应为 `[]`。
   - 实际：返回 G/R34 两行 `{site:'G', uid:'other', name:'other'}`、`{site:'R34', uid:'other', name:'other'}`。
   - 判定：与最新裁定“多作者作品不得把非第一顺位/多署名直接当独立强证据”方向冲突的真实失败，需独立定位修复并保留该负例。
2. `tests/unit/b12/835-compact-prefix-inputs.test.mjs:49`（旧断言在 96 行）
   - 用例：`835 空库或显式新建时，多候选待人工确认，未知结果不建画师`。
   - 旧日志：第二个 Y 候选确认实际 `409`，旧测试期望 `200`。
   - 说明：当前工作树 03:04:53 已把该处改为期望 `409` 并期望中文提示；产品仍返回 `artist_folder_conflict`，若重跑预计仍失败。
3. `tests/unit/b12/835-compact-prefix-inputs.test.mjs:108`（旧断言在 134/141 行）
   - 用例：`640/835 来源管理首次绑定默认勾选，取消勾选后绑定及重新绑定保留选择`。
   - 旧日志：第二次绑定 Y `502` 实际 `409`，旧测试期望 `200`；后续取消勾选/重绑断言未执行。
   - 当前工作树已改为期望 409 和中文提示；同样因产品文案缺失，预计重跑仍失败（本轮未重跑）。

### 6.3 549/identity-binding.log 的三个失败

- 失败用例：`538 548 497 no transfer on manual`、`538 548 497 no transfer on circle anchor`、`538 548 497 no transfer on typed circle anchor`。
- 既有报告 `report-group-user-adjudications-20261219.md:55-56,110-112,233-258` 已记录：`split-candidate.js:75` 调用 `assignOwner({group:null,pid:null,yid:'912'}, 2)`，测试以 `assignOwner: assert.fail` 捕获；manual 与显式社团证据不得误迁属真实问题。
- 该组合命令后续在 `551` 的 local P 场景挂起，未得到完整统计；日志末尾仍停在 `startup identity discovery started pending=1`，因此不把它当全量通过。

### 6.4 旧测试目标与当前缺口

已覆盖：

- P 真实主页/作品/直图/UID 解析与核实；P 主页查无/CF/断线；
- Y/D 作品与标签 URL、多候选、无目标不写绑定、重复导入幂等；
- Y 标签绑定后的 targeted discovery；
- 人工绑定保护、自动不改写人工、候选确认、解绑重算；
- 一手站点多账号、跨来源发现、部分 Y/D backlink；
- 搜索会话形态保持、草稿恢复、旧请求不覆盖新请求。

明显缺测或未验证：

1. G/R34/S 的完整 URL 矩阵与失败/多候选端到端；
2. 一手站点 12 站的主页/作品 URL 解析之外的核实失败、目录、首次抓取和瀑布流；
3. Yande 直图 MD5 的真实可用链路；D/G/R34/S/一手站点直图；
4. URL 导入后的真实目录创建/复用（尤其无本地文件、已有同名目录、冲突目录）；
5. URL 导入后的真实首次全量抓取唤醒、`first_full_done` 完成回写、封面生成、瀑布流可见；
6. 同站第二账号的专用中文提示和候选区错误展示；
7. 合作作品第一顺位个人作者在链接识别/自动绑定路径的过滤；
8. 弱/多候选进入通知栏的时机（是否延迟到完整核查后）；
9. 已有画师 URL 关联是否应默认勾选/立即全量抓取；
10. 搜索候选区过滤 `catalog_tag` 后证据显示为空的问题。

## 7. 尚未交付的步骤与需用户裁决的业务缺口

1. **“一点击完整导入”的准确边界**
   - 现状：空库唯一强候选可自动建档/勾选/绑定；已有画师要选目标并点「关联至画师」，弱/多候选要确认。
   - 需裁决：是否要求已有画师也做到一次提交即完成绑定/勾选/抓取，还是保留“候选确认”作为安全步骤；“关联至画师”是否算人工绑定（当前服务端是 `auto`）。
2. **URL-only 导入的目录语义**
   - 现状：只写身份库，不立即创建目录，也不按同名目录复用（除非有 `catalog_tag` 且本地匹配）。
   - 需裁决：链接导入是否必须立即创建/复用目录；若同名目录已属于其他画师或目录非空，应如何提示、是否待确认。
3. **逐站支持范围**
   - 现状：Y/D/G/R34/S 真实画师主页不支持；G/R34/S 无文本 ID；S 默认无 active 种子；R34 依赖 gallery 账号；D/G/R34/S/一手站点直图不支持；Yande 直图仅部分 lead。
   - 需裁决：本轮必须支持哪些站点、哪些 URL 形态（尤其 Y/D/G/R34 的画师主页、Yande MD5 直图、一手站点直图、S 的默认启用与账号策略）。
4. **同站第二账号提示与通知**
   - 现状：409 错误码存在，专用中文提示未落地；候选区显示通用失败，A04 弹窗显示错误码。
   - 需裁决：确认文案和展示位置；候选确认失败时是否应把服务端具体冲突原因原样呈现给用户。
5. **通知栏生成时机**
   - 现状：弱/多候选立即入队并生成 A04；最新裁定要求确认没有可建联证据后才进入通知栏。
   - 需裁决：如何在“待确认候选”与“通知栏 A04”之间分层，避免过早打扰；两作品第一顺位证据核查完成前是否只在候选区/内部队列保留。
6. **第一顺位个人作者规则接入链接识别**
   - 现状：本地建表有 `creditIndex` 第一顺位逻辑；`/api/identify` 的 `resolveNamedWork` 仍取全部 artist 标签。
   - 需裁决：链接作品识别是否直接复用 `creditIndex`/`credit-import` 的第一顺位归属；单作品导入与后续两作品自动绑定的门槛如何统一。
7. **首次全量抓取与完成位**
   - 现状：新画师 `enrollStartup` 可通知；已有画师 URL 关联、人工确认 URL 候选通常不触发；`first_full_done` 生产代码无置 1；`discoverArtist` 只对 Y/D。
   - 需裁决：URL 导入后是否对所有支持站点立即触发首次全量；已有画师是否强制全量补扫；`first_full_done` 何时、由哪个权威链路回写。
8. **候选证据展示**
   - 现状：`candidateView` 过滤 `catalog_tag`，搜索候选区可能显示“未获得可核实的匹配依据”。
   - 需裁决：是否将 `catalog_tag` 作为可展示的真实依据，还是另建不泄漏内部字段的展示投影。
9. **测试与验收收口**
   - 现状：594 多作者 bridge 失败、835 当前中文提示断言与产品不一致、549 三例既有失败、25-coop 并行测试未运行。
   - 需裁决：上述哪些进入本轮整改、哪些由第二阶段既有测试/整改任务承接；本报告不把未运行的测试或静态代码链标为通过。

## 8. 本轮边界声明

- 本报告仅写入 `artifacts/B03/circle-y123-20261218/report-group-link-one-click-import.md`；隔离测试日志已放在 `D:\tmp\r275-link-20261219\`。
- 未修改 `src/`、`tests/`、`_intake/` 或任何需求原件；未提交、未推送、未切换分支。
- 未启动或重启生产服务，未写运行库，未构建公共 `dist`，未访问真实外站，未上传图片，未派发其他席位，未做定时轮询。
- 本报告基于 2026-12-19 约 03:16 CST 的当前工作树与既有日志；并行任务后续修改的测试/源码需重新核对。
