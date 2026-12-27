# B03 · 第二阶段测试编写、更新及红态验证报告（2026-12-19）

- **角色**：`group/group`（Magpie high，单次测试编写、更新及红态验证）。
- **仓库基线**：`main...origin/main`，HEAD `7562eb7`。工作树保留大量并行未提交改动；本报告未清理、暂存或覆盖任何非本任务文件。
- **本轮允许写入**：`tests/integration/identity/**`、`tests/integration/platform/**`、`tests/unit/b12/**`、本报告及仓库外证据 `D:\tmp\r275-phase2-tests-20261219\`。
- **边界**：未修改产品源码；未复制生产库或凭据；未重启生产；未构建共享 `dist`；未跑终局全量门禁；未提交推送；未派发其他任务；未轮询。所有运行使用隔离 `R275_DATA_DIR`（`D:\tmp\r275-phase2-tests-20261219\data-*`）并清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY` 及小写变量。

---

## 0. 判据（最高要求五项原文照抄）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

---

## 1. 用户裁定原文与对应 seq

最新三项（`pending-user-requirements-20261219.md:24`、`dispatch-group-phase2-tests-red.md` 正文）：

- **1B**：手动绑定与自动拆分冲突时保留手动绑定；提示用户确认后才拆分。（seq 537/538/548，G-CAND 497/510）
- **2**：合作作品中非第一顺位个人作者署名不能作为两份独立自动建联证据。两张作品的第一顺位个人画师相同，在满足有效证据时直接关联第一顺位个人；第一顺位不同继续查后续未归属作品及建表证据，直到建表查证结束、确无可建联证据才进入通知栏，禁止过早生成通知或错误绑定。（seq 539/540，G-CAND 516）
- **3A**：未绑定某类 Yande 站的文件夹同时发现两条足够证据的同站不同个人账号时，两者均待确认、由用户选。已存在第一有效绑定不因第二 UID 覆盖。（seq 551，GM-130）

此前已确认且本轮继续遵循：

- 06–09：允许站点明确分类的远端社团先登记；没有同名本地档时侧栏不显示（seq 472/474/479）。
- 11：社团混档中的真实个人署名可独立拆分；纯社团/无个人证据作品不迁移（seq 549/472/495）。
- 13：账号未在建表证据链中且不足两张作品独立归属证据不得自动绑定；多作者需区分真实个人归属（seq 539/540/495）。
- 16：身份冲突需用户判定，不能机械两张证据强行确认或迁图（seq 495/496）。
- 17–18：同一画师文件夹不得绑定第二个同站不同个人的类 Danbooru 建表结果，并提示「一个画师文件夹仅支持绑定一条类danbooru建表结果」；保留首次、跨站、一手站多账号及已有勾选（seq 551/552/553/537/548）。
- 14 / 742：只读测试替身缺 `classifiedSources` 属测试问题，补接口即可。

---

## 2. 本轮测试改动清单（文件、行、旧/新预期）

| 测试文件与行 | 裁定/seq | 旧预期 | 新预期/本轮断言 |
|---|---|---|---|
| `tests/integration/identity/472-site-circle.test.mjs:11-28` | 06–09 / 472、474、479 | 远端 `circle` 不建档；`listSocieties()` 只有 `['group']`；`site_circle` 事件为空 | 站点明确分类先登记：`listSocieties()` 为 `['group','remote']`，`site_circle` 事件 `[['group',source+':21'],['remote',source+':21']]`；侧栏 `listForPanel()` 仅唯一同名本地档 `[['group','society']]`；重复访问两次事件仍为 2 条（幂等）；`listSocietyRelations()` 为空 |
| `tests/integration/identity/472-site-circle.test.mjs:65-85` | 06–09 / 472、474 | 远端标签不建档、`site_circle` 为空 | 远端先登记（`['group']` + 事件 `[['group','Y:42']]`）；无同名本地档 `listForPanel() === []`；出现同名本地档后显示、移除后隐藏；重复 `onTags` 后事件数仍为 2；`listSocieties().length === 2`（保留 `old` 孤立社团登记） |
| `tests/integration/identity/549-general-circle-identity.test.mjs:28-68` | 10/12 / 538、548、497 | 6 个负例模式统一 `changed=false`、无 `assignOwner`/`discoverArtist`、文件/账号/画师数不变 | 保留 6 个负例：conflicting UID、unverified folder、no typed credit、home UID conflict、guest UID conflict across files、unbound UID conflict |
| `tests/integration/identity/549-general-circle-identity.test.mjs:70-98` | 1B / 537、538、548 | `manual` 原为“9 模式统一不迁移”之一 | 独立保留负例：`splitLocal() === false`，不调用 `assignOwner`/`discoverArtist`，文件字节不变，账号集合不变，画师数仍为 1，手动账号仍 `binding_origin === 'manual'` 且仍归原画师 |
| `tests/integration/identity/549-general-circle-identity.test.mjs:100-128` | 11 / 549、472、495 | 旧统一预期 `false` | 正例：`home` 为社团但 `guest` 有真实 `artist` 署名与候选 82 时拆分成功；`assignOwner({yid:'912'}, target)`、`discoverArtist(target)`；新画师绑定 82（auto），原档保留 81；文件迁至 `guest/`；归因 1 更新为 `target` |
| `tests/integration/identity/549-general-circle-identity.test.mjs:130-164` | 11 / 549、472、495 | 旧统一预期 `false` | 正例：912 个人署名拆分到 `guest`；913 仅 `home:circle` 纯社团作品留在原档；归因 1 → `target`，归因 2 仍为原档 `owner` |
| `tests/integration/identity/549-general-circle-identity.test.mjs:166-215` | 11 / 549、545、553、497 | 旧统一预期 | 两组混档（`ink/fern/cloud_press`、`moss/reed/blue_book` 正反序）：拆分已绑定个人作者，保留原档 P/TWITTER/D 账号（700×3）；`.mpkg` 随图迁至 `guest/old/`；未知署名 703 文件留在原档；首次全量位 0 且建抓取范围；重复 `splitLocal` 为 `false`（幂等）；`creditOwner` 指向 `target` |
| `tests/integration/identity/549-general-circle-identity.test.mjs:217-233` | 17–18 / 551、537、548 | 旧仅匹配 `/artist_folder_conflict/` | Y/D/G/R34/S 第二个人 UID：自动路径入候选（`queued`），人工 `writeBinding` 抛 409 且消息精确为 `一个画师文件夹仅支持绑定一条类danbooru建表结果`；P/TWITTER 仍允许第二账号 |
| `tests/integration/identity/549-general-circle-identity.test.mjs:235-248`（新增） | 17–18 / 551、537、548 | 无 | 归档的第二同站 UID 在第一有效绑定仍 active 时 `restoreAccount` 抛 409 与指定中文消息；第一账号保持 active，第二账号保持 archived |
| `tests/integration/identity/549-general-circle-identity.test.mjs:250-263`（新增） | 17–18 / 551、537、548 | 无 | 动态分类适配器来源（`source_adapter` 指向 `https://www.sakugabooru.com` 的 `X`）第二 UID：自动路径 `queued`，人工 `writeBinding` 抛 409 与指定中文消息；账号列表仍只有 `X/10` |
| `tests/integration/identity/549-general-circle-identity.test.mjs:265-...` | 549 / 539、545、594、1098 | 既有 | 拆分 D 账号首次导入自身已验证 Pixiv 资料一次（保留） |
| `tests/integration/identity/25-startup-throughput.test.mjs:32-54` | 16 / 495、496 | `conflict=true` 时 target 仍 `confirmed`、`events.length === 1` | `conflict=true`：target `pending`、`events 0`、Y 账号为空、`authors 2`、`requests 9`；`conflict=false`：target `confirmed`、`events 1`、Y 账号 `[['710','auto']]`、`authors 1`、`requests 8`；两者均保留 tail 候选 `pending` 与末尾 429 尾部请求断言 |
| `tests/integration/identity/25-coop-first-author.test.mjs:48-61`（新增） | 2 / 25、539 | 无 | D 两作品 `first second` / `first third`：只绑定第一顺位 101（auto），证据为 61/62；102/103 不绑定；全部请求期间 `pending === 0` |
| `tests/integration/identity/25-coop-first-author.test.mjs:63-73`（新增） | 2 / 25、539 | 无 | D 两作品均为 `first second`：重复非第一顺位 102 不产生自动绑定；只绑定 101；请求期间无 pending 候选 |
| `tests/integration/identity/25-coop-first-author.test.mjs:75-91`（新增） | 2 / 25、539 | 无 | D 作品 `one two` / `three four` / `one`：第一顺位不同后继续读取 63；最终绑定 104（证据 61/63）；105/106/107 不绑定；请求顺序 `61,62,63`；请求期间无 pending |
| `tests/integration/identity/25-coop-first-author.test.mjs:93-105`（新增） | 2 / 25、539 | 无 | D `one two` / `three four` 且确无可建联证据：请求期间 `pending === 0`（不提前生成通知）；结束后不绑定任何账号；候选均为 `pending`（诊断显示 104、105、106、107） |
| `tests/integration/identity/25-coop-first-author.test.mjs:107-122`（新增） | 2 / 25、539 | 无 | Y 两作品 `['first','second']` / `['first','third']`：只绑定第一顺位 101（auto），证据 61/62；102/103 不绑定；请求期间无 pending |
| `tests/integration/identity/551-multi-account.test.mjs:101-123`（新增） | 3A / 551 | 无 | 已有第一有效 Y 绑定 710 后新增 73/74 指向 711：710 仍唯一 Y 绑定（auto），711 不绑定 |
| `tests/integration/identity/1098-startup-source-discovery.test.mjs:353-367` | 2 / 539、1098 | 两作品 `one two` / `one` 期望 `pending_identity` 且候选 `['101','102']` | 第一顺位同为 `one`：`confirmed`；仅绑定 `[['D','101','auto']]`；102 不绑定；`candidates() === []` |
| `tests/integration/platform/212-shared-image-routing.test.mjs:73-88` | 14 / 742 | 只读替身缺 `classifiedSources`，抛 `TypeError` | 替身补 `classifiedSources: () => new Set(['Y','D','S','G','R34'])`；保留 `[reads, scans] === [1, 0]` |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs:49-113` | 17–18 / 551、537、548 | 第二候选确认期望 200 | 第一候选确认 200 且默认勾选；取消勾选后第二候选确认 409 与指定中文消息；选择保持 `selectionBeforeConfirm`，画师仍 `confirmed`，仅账号 `Y/501`；候选 `ids[0]` confirmed、`ids[1]` pending；随后 Pixiv 9001 独立 auto 绑定并追加勾选 |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs:115-166` | 17–18 / 640、835、551、537、548 | 第二次 `bind('502')` 期望 200 并继续删除/重绑 | 首次 `bind('501')` 200、默认勾选；取消勾选后 `bind('502')` 409 与指定中文消息，选择保持 `[]`，仅 501 保留且画师 confirmed；删除 501 后回到 `pending_identity`，重搜后重绑 501 为 200 且选择仍为 `[]` |
| `tests/integration/platform/594-gallery-native.test.mjs:117-130`（未改，保留红态） | 13 / 594 | `tags_artist:'other second'` 时 `byName('other') === []` | 保留原断言；当前实际返回 G/R34 两行 |

---

## 3. 实际运行命令与红绿结果

隔离环境（PowerShell，仓库根目录）：

```powershell
$env:R275_DATA_DIR='D:\tmp\r275-phase2-tests-20261219\data-final'
'HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy' |
  ForEach-Object { Remove-Item -Path "Env:$_" -ErrorAction SilentlyContinue }
node --test <测试文件> *> D:\tmp\r275-phase2-tests-20261219\final-<文件名>.txt
```

| 测试文件 | 退出码 | 结果 | 日志 |
|---|---|---|---|
| `tests/integration/identity/472-site-circle.test.mjs` | 0 | 7 tests / 7 pass / 0 fail | `final-integration_identity_472-site-circle.test.mjs.txt` |
| `tests/integration/identity/549-general-circle-identity.test.mjs` | 1 | 16 tests / 12 pass / 4 fail | `final-integration_identity_549-general-circle-identity.test.mjs.txt` |
| `tests/integration/identity/25-startup-throughput.test.mjs` | 0 | 6 tests / 6 pass / 0 fail | `final-integration_identity_25-startup-throughput.test.mjs.txt` |
| `tests/integration/identity/25-coop-first-author.test.mjs` | 1 | 5 tests / 1 pass / 4 fail | `final-integration_identity_25-coop-first-author.test.mjs.txt` |
| `tests/integration/identity/551-multi-account.test.mjs` | 0 | 7 tests / 7 pass / 0 fail | `final-integration_identity_551-multi-account.test.mjs.txt` |
| `tests/integration/identity/1098-startup-source-discovery.test.mjs` | 1 | 17 tests / 16 pass / 1 fail | `final-integration_identity_1098-startup-source-discovery.test.mjs.txt` |
| `tests/integration/identity/539-startup-unbound.test.mjs` | 0 | 6 tests / 6 pass / 0 fail | `final-integration_identity_539-startup-unbound.test.mjs.txt` |
| `tests/integration/identity/539-external-profiles.test.mjs` | 0 | 3 tests / 3 pass / 0 fail | `final-integration_identity_539-external-profiles.test.mjs.txt` |
| `tests/integration/platform/212-shared-image-routing.test.mjs` | 0 | 12 tests / 12 pass / 0 fail | `final-integration_platform_212-shared-image-routing.test.mjs.txt` |
| `tests/integration/platform/594-gallery-native.test.mjs` | 1 | 6 tests / 5 pass / 1 fail | `final-integration_platform_594-gallery-native.test.mjs.txt` |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs` | 1 | 6 tests / 4 pass / 2 fail | `final-unit_b12_835-compact-prefix-inputs.test.mjs.txt` |

### 3.1 绿态（实际输出）

- **472-site-circle 7/7**：`✔ 472/474 Y/D/P 站点明确分类先登记社团，侧栏仅唯一同名本地档显示且重复访问幂等`、`✔ 472/474 远端社团先登记，无同名本地档不显示，出现同名档后显示，移除后隐藏` 等全部通过。
- **25-startup-throughput 6/6**：诊断输出 `{"requests":8,"authors":1,"status":"confirmed","events":1}`（conflict=false）与 `{"requests":9,"authors":2,"status":"pending","events":0}`（conflict=true）。
- **549-general 12 pass**：6 个 `no transfer on ...` 负例、`circle folder splits a distinct personal credit...`、`typed circle anchor splits personal work and keeps pure circle work`、`ink/moss splits bound authors and keeps the folder's other sites`、`a split D account imports its own verified Pixiv profile once` 均通过。
- **25-coop 1 pass**：`✔ 25 539 2 D different first authors wait for full verification before pending candidates`；诊断 `{"candidates":["104","105","106","107"]}`，请求期间 `pending=0`。
- **551 7/7**：含新增 `✔ 551 3A existing first Y binding is not overwritten by a second UID`；原有 P 多账号三正例、Y 两候选 pending 两例均通过。
- **539-startup-unbound 6/6、539-external-profiles 3/3**：均通过。
- **212 12/12**：`✔ 742 ordinary credits skip account enumeration and a cover miss takes one ownership snapshot`，保留 `[reads, scans] === [1, 0]`。
- **1098-startup-source-discovery 16 pass**：含 `✔ 1098 D multi-tag works converging on one account auto-bind; a single work stays a candidate`、`✔ 1098 disputed authors stay candidates...`、F-01～F-09 等。

### 3.2 红态（真实失败与精确断言）

| 文件:行 | 用例 | 实际 | 期望 |
|---|---|---|---|
| `549-general-circle-identity.test.mjs:90` | `538 548 497 manual binding is preserved and is not auto-split` | `changed === true`，诊断 `{"changed":true,"assigned":[[{"pid":null,"yid":"912","group":null},2]],"discovered":[2]}` | `changed === false`、`assigned === []`、`discovered === []`（`true !== false`） |
| `549-general-circle-identity.test.mjs:228` | `551 537 548 catalog sites reject a second personal UID, first-party sites remain independent` | 409 正确；`err.message === 'artist_folder_conflict'` | `err.message === '一个画师文件夹仅支持绑定一条类danbooru建表结果'` |
| `549-general-circle-identity.test.mjs:240` | `551 537 548 restoring an archived second catalog UID is rejected while the first stays active` | 409 正确；`err.message === 'artist_folder_conflict'` | 指定中文消息 |
| `549-general-circle-identity.test.mjs:257` | `551 537 548 dynamic classified adapter source rejects a second personal UID` | 409 正确；`err.message === 'artist_folder_conflict'` | 指定中文消息 |
| `25-coop-first-author.test.mjs:53` | `25 539 2 D works sharing first personal author bind only that first author` | `accounts === []` | `[['101','auto']]` |
| `25-coop-first-author.test.mjs:68` | `25 539 2 repeated non-first coauthor on both D works never auto-binds` | `accounts === []` | `[['101','auto']]` |
| `25-coop-first-author.test.mjs:82` | `25 539 2 D different first authors continue to later unassigned work before deciding` | `accounts === []` | `[['104','auto']]` |
| `25-coop-first-author.test.mjs:114` | `25 539 2 Y works sharing first personal author bind only that first author` | `accounts === []` | `[['101','auto']]` |
| `1098-startup-source-discovery.test.mjs:362` | `1098 D multi-tag works sharing first personal author bind the first author only` | `status === 'pending_identity'` | `'confirmed'` |
| `594-gallery-native.test.mjs:128` | `25 only a single matching artist tag supplies a first-party bridge` | `byName('other')` 返回 `[{site:'G',uid:'other',name:'other'},{site:'R34',uid:'other',name:'other'}]` | `[]` |
| `835-compact-prefix-inputs.test.mjs:97` | `835 空库或显式新建时，多候选待人工确认，未知结果不建画师` | 第二候选确认 409 正确；`error === 'artist_folder_conflict'` | `'一个画师文件夹仅支持绑定一条类danbooru建表结果'` |
| `835-compact-prefix-inputs.test.mjs:151` | `640/835 来源管理首次绑定默认勾选，取消勾选后绑定及重新绑定保留选择` | 第二次 `bind('502')` 409 正确；`error === 'artist_folder_conflict'` | 指定中文消息 |

说明：`835` 两条用例在消息断言处即失败，后续“选择保持、账号保留、候选状态、删除 501 后重绑保留未勾选、Pixiv 9001 独立绑定”等断言尚未执行到。

---

## 4. 相邻直接消费方复核（只读运行，均绿）

以下文件未由本轮修改（除注明外），按清单在独立 `R275_DATA_DIR` 下定向运行，全部退出码 0：

| 测试文件 | 结果 |
|---|---|
| `1098-firstparty-multiple.test.mjs` | 2/2 pass |
| `1098-startup-independent-platforms.test.mjs` | 9/9 pass |
| `1098-again-backlinks.test.mjs` | 8/8 pass |
| `1098-c28-shared-target-backlinks.test.mjs` | 1/1 pass |
| `1098-c28-local-work-promotion.test.mjs` | 2/2 pass |
| `1098-c28-link-arbitration.test.mjs` | 15/15 pass |
| `1098-artist-links.test.mjs` | 13/13 pass |
| `1098-batch-rename-y-name.test.mjs` | 3/3 pass |
| `binding.test.js` | 13/13 pass |
| `routes.test.js` | 9/9 pass |
| `conflicts.test.js` | 12/12 pass |
| `25-folder-discovery.test.mjs` | 22/22 pass |
| `25-empty-folder.test.mjs` | 4/4 pass |
| `25-pending-restart.test.mjs` | 3/3 pass |
| `25-real-pending-shapes.test.mjs` | 3/3 pass |
| `25-startup-jobs-pending.test.mjs` | 3/3 pass |
| `25-partial-profiles.test.mjs` | 2/2 pass |
| `25-selected-profiles.test.mjs` | 4/4 pass |
| `25-profile-retry.test.mjs` | 3/3 pass |
| `25-local-work-name-consensus.test.mjs` | 10/10 pass |
| `25-independent-pending.test.mjs` | 8/8 pass |
| `25-independent-backlinks.test.mjs` | 3/3 pass |
| `1098-cross-source-discovery.test.mjs` | 19/19 pass |
| `1098-yande-corroboration.test.mjs` | 10/10 pass |
| `549-split-discovery.test.mjs` | 3/3 pass |
| `549-auto-credits.test.mjs` | 1/1 pass |
| `549-independent-files.test.mjs` | 16/16 pass |
| `472-coop-waterfall.test.mjs` | 14/14 pass |
| `835-multi-candidate.test.mjs` | 2/2 pass |

注：`1098-startup-source-discovery.test.mjs` 首次运行旧断言 17/17 通过；按裁定 2 更新该条后为 16 pass / 1 fail，见 §3。

---

## 5. 体积、diff 与隔离检查

- 本轮改动/新增测试文件均小于 20000 字节：`472-site-circle` 5725、`549-general-circle-identity` 17646、`25-startup-throughput` 6852、`25-coop-first-author` 6281、`551-multi-account` 6140、`1098-startup-source-discovery` 19122、`212-shared-image-routing` 8664、`835-compact-prefix-inputs` 12609；`594-gallery-native` 7373（未改）。
- `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 }` 无输出。
- `git diff --check -- tests/integration/identity tests/integration/platform tests/unit/b12` 退出码 0。`472-site-circle.test.mjs` 原为 CRLF+BOM，已转 UTF-8(LF) 以消除 CR 被计为尾随空格；全仓 `git diff --check` 仍会报告并行任务文件 `启动R275.bat:14`（非本任务改动）。
- 本轮写入的仓库文件仅：上述 8 个测试文件（6 改 + 2 新增）与本报告。`472-coop-waterfall.test.mjs`、`539-external-profiles.test.mjs`、`549-auto-credits.test.mjs`、`549-independent-files.test.mjs` 的既有并行改动已原样保留，仅只读运行。
- 未触碰产品源码、运行库、真实图库、构建产物或生产进程。

---

## 6. 尚需验证的边界

1. **1B“提示用户确认后才拆分”**：当前仅在 `549-general-circle-identity.test.mjs:70-98` 断言手动绑定时 `splitLocal() === false`、不调用归属/发现、文件与账号不变；尚未找到独立的“提示用户确认”通知或读面测试入口，未臆造 UI 断言。
2. **裁定 2 的通知边界**：同第一顺位用例断言请求全程无 pending 候选且非第一顺位 UID 不绑定；第一顺位不同用例仅验证“验证完成前不生成 pending、完成后进入通知栏”与“后续未归属作品参与建表证据”；Y 站仅覆盖同第一顺位场景，Y 第一顺位不同的后续作品查证与通知时序未单列。诊断显示第一顺位不同时 pending 候选包含 104/105/106/107（含非第一顺位 105/107），合作者是否应出现在通知栏未另有裁定。
3. **3A**：未绑定 Y 时 710/711 两候选均 pending 由既有 `551-multi-account.test.mjs:59-99` 断言并已绿；新增 `:101-123` 覆盖“已有第一有效绑定不被第二 UID 覆盖”。用户从两候选中选择并确认的 UI 流程未在本阶段验证。
4. **835**：两处因指定中文消息红态，消息之后的勾选保持、账号保留、候选状态、删除 501 后重绑、Pixiv 9001 独立绑定等断言尚未执行到；归档恢复与动态分类来源用例已补在 `549-general-circle-identity.test.mjs:235-263`，同样仅在指定中文消息处红，409 拒绝行为本身通过。
5. **594**：`byName('other')` 红态保留，等待产品整改后复跑。
6. **212**：仅补齐只读替身 `classifiedSources`，真实封面/署名链未在本阶段复跑。
7. **第三阶段档位与下载版本**：按派单仅登记直接归属消费面，未提前修改无关测试。
8. 本阶段未跑终局全量门禁、未构建共享 `dist`、未做生产实机核验。
