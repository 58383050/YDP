# 类 Yande 站统一文件名专项只读调研（B03）

- 报告路径：`artifacts/B03/circle-y123-20261218/report-group-phase3-classified-filename-research.md`
- 调研时间：2026-12-19（Asia/Shanghai）。仓库基线：`main` HEAD `7562eb7`，工作树含其他并行任务的未提交改动；本单不提交、不整改、不运行测试。
- 只读边界：`D:\1an` 仅枚举文件名、扩展名、层级与统计；未打开图片内容、未改名/移动/复制、未读凭据或生产库；未读取第三阶段基准存档任务的进度、补丁或测试；未派子单。
- 权威顺序：用户 2026-12-19 第三阶段新增裁决 → 原始 Grill/规则账 → 冻结原件与真实历史文件名交叉核对。当前项目输出不作基线，新版原件默认模板也不单独作基线。

## 1. 结论先说

1. **现行产品实际落盘的 Y 文件名不对，而且有两条不同的错名。** 生产链走 gallery-dl：`galleryName` 在 `src/server/download/naming.js:10` 被**最优先短路**，实际落盘名是 `yandere_<id>_<md5>.<ext>`（gallery-dl `moebooru.py:19` 默认模板，经 `gallery-worker.py:307` 透出）。实机证据：`artifacts/B05/live-7562eb7-20261217-234019/report-group-real-db-measure.md:75,77` 落盘 `yandere_413804_d76fe4d7...jpg`、`yandere_405444_06ff313e...jpg`。只有在 `galleryName` 缺失时，才走 `naming.js:12-15` 的 `yande.re <id> <画师名> <其余标签>`（画师强制首位）。两条都与目标文法不符：`D:\1an` 中 7,076 个真实 Y 名的普遍格式是 `yande.re <id> <全部标签按字典序>`，画师只是标签之一、位置不固定（0—22 位都有），95.63% 严格字典序。
2. **“去 general”不能从历史文件名推。** 7,076 个真实 Y 名里 `general` 命中为 0，历史名本来就不写分类。删除必须以站点返回的标签分类链为准；现有链有分类事实（`tagTypes`），但**没有传进下载命名**。
3. **各站现状是“两套名并存”，不是统一的站点前缀。** 生产实际落盘（galleryName 短路）是 gallery-dl 模板：Y `yandere_`、D `danbooru_`、G `gelbooru_`、R34 `rule34_`、S `sakugabooru_`，都是 `<站点名>_<id>_<md5 或原文件名>`。`naming.js:16` 的 D 分支 `D_<id> <画师>`、`naming.js:17` 的一手来源 `G_/R34_/S_` 分支、`naming.js:18` 的“文件 URL 主机 + pid + 画师”兜底，只在无 galleryName 时生效。解析器只认带 `<hash>` 的 `gelbooru_/rule34_/sakugabooru_<pid>_<hash>`（`src/server/library/naming.js:114-117`），认不了 `G_/R34_/S_`（会被 `identityOf` 误判为 Y，见 `naming.js:88-92`）。
4. **不需要迁移全部存量。** 解析、归属、改名、重下覆盖都按“文法 + 身份”工作；统一格式只影响新下载与用户主动改名，存量旧名继续按旧文法识别即可。但“同一业务规则只有一个权威实现”要求 Y 的构造与解析共用同一处（现状已是），G/R34/S 也必须补成同一处，不能在下载和解析各写一套。
5. **本机 `D:\1an` 没有 G/R34/S 的新式或旧式真实样本**（仅 3 个 `yandere_`、1 个 `danbooru_`，且经核实正是上面 gallery-dl 生产链的产物，不是孤立老残留），所以 G/R34/S 的“历史真实前缀”只能以规则账、冻结原件和旧格式解析器为准，不能编造本机样本。

## 2. 原始 Grill 原文与 seq

| 规则 | 位置 | 原文要点 |
|---|---|---|
| `G02`（seq 1030） | `_intake/extracted/R275_D018/02_现行规则原件_已修正/GENERAL_LOCKED.json:8`；`ledger/RULE_LEDGER.csv:1030` | “Pixiv、Yande.re、Danbooru 的原文件/目录命名必须从旧代码或配置核实，不能臆造统一格式。” |
| `G-CAND-77`（seq 71） | `_intake/extracted/R275_D018/03_按模块检索当前规则/M04_下载图片与缓存.json:33-37`；`G_CURRENT_EFFECTIVE_CLEAN.json:471-474`；`ledger/RULE_LEDGER.csv:252` | “正式文件名遵守原三平台源码实际命名规则与旧 GM6/7/293 保留画师名称/作品 ID/页码/扩展名等既有规则；文件内画师标准名仍按 Y>D>P，标签 Y>D>P，不混为一条优先级。” |
| `GM-293`（seq 593） | `ledger/RULE_LEDGER.csv:3232-3233` | “修改目录及已有图片文件名中的画师名，保留作品编号/格式/内容并同步路径”。 |
| 冻结原件下载名 | `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:2357`、`:8188`、`:9313`、`:9794` | `${location.hostname} ${item.id} ${item.tags.join(" ")}`——主机名 + 作品 id + **站点返回顺序的全标签表**。 |
| 冻结原件详情标签 | 同上 `:7360`、`:7103`、`:9109` | 分类排序 `circle→artist→copyright→character→general`；这只用于详情展示。 |
| 冻结原件“去 general” | 同上 `:9337`（0.39.2 `:15372`） | `metaTags = postDetail.value.tags?.filter(e => e.type != "general")`——**只用于详情标签展示**，下载仍用全标签 `tags.join(" ")`。 |

> 关键区分：用户裁决“去除 general 类标签”是**新的文件名规则**；原件没有在下载名里删 general。不能把 `metaTags` 误当成下载名基线，也不能因为历史名没有 general 就认为“已经实现”。

## 3. `D:\1an` 真实样本统计（全量只读）

### 3.1 总体

| 指标 | 数值 |
|---|---|
| 顶层画师目录 | 919 |
| 文件总数 | 26,426 |
| 媒体文件（含 `.jfif`） | 24,575 |
| 扩展名 | `.jpg` 17,163；`.png` 7,295；`.mp4` 55；`.jfif` 51；`.jpeg` 10；`.webp` 1 |
| 非媒体 | `.md` 916（均为 `_name_history.md`）；`.txt` 867；`.rot` 67；`.c` 1 |
| 子目录 | `old` 23,342；顶层 2,546；`huge` 504；数字档 `2/3/4` 共 34 |

### 3.2 Y 文件名文法

以 `^yande\.re (\d+)(?: (.*))?\.([A-Za-z0-9]+)$` 解析，**7,076 个全部可解析，0 个坏样本**。

| 指标 | 数值 | 说明 |
|---|---|---|
| Y 媒体文件 | 7,076 | 占媒体 28.79% |
| 严格字典序（Ordinal） | 6,767（95.63%） | 标签表与 Ordinal 排序完全一致 |
| 非严格字典序 | 309（4.37%） | 绝大多数是历史站点名变体（如 `honkai _star_rail`、`honkai-_star_rail`、`goddess_of_victory__nikke`） |
| 含 `general` 词元 | 0 | 历史名从未写入分类名 |
| 画师目录名出现在标签表 | 7,016（99.15%） | 60 个是旧名/别名变体或目录名与标签不一致 |
| 画师标签位置 | 0—22 位均有；分布 0 位 776、1 位 768、2 位 886、3 位 1,058、4 位 1,043、5 位 810、6 位 633、7 位 452、8 位 252、9 位 140、10 位 75、11 位 48、12 位 26、13 位 19、14 位 11、15 位 4、16 位 3、18 位 4、22 位 8 | **画师不在固定首位** |
| 标签数量 | 最少 1，最多 23，平均 8.87 | |
| 双空格 / 尾随空格 | 6 / 7 | 历史瑕疵，不作为新规则 |
| 重复词元文件 | 17 | 如 `icewine ... icewine`，说明历史名是原样拼接、未去重 |
| 最长 UTF-8 文件名 | 225 字节 | 无 ≥240；>200 共 9 个，≥220 共 4 个 |
| 特殊词元 | `artist_revision` 123、`translated` 6、`sample` 14、`_nikke` 14 | 说明分类/状态标签历史上确实会进文件名 |
| 括号词元 | 3,046 个词元含 `()` | 如 `rapi_(nikke)`、`momoko_(momopoco)` |
| `!` 词元 | 37 | 如 `vspo!`、`kono_subarashii_sekai_ni_shukufuku_wo!` |

### 3.3 脱敏样例（保留结构，长名截断显示）

```text
yande.re 1191647 abpart ass goddess_of_victory _nikke no_bra pantsu rapi_(nikke) thighhighs thong.jpg
yande.re 1250201 aida_noa bikini garter herta honkai _star_rail megane swimsuits wet.png
yande.re 1169830 animal_ears bikini ... blue_archive ... sayika ... swimsuits urawa_hanako wakaba_hinata_(b.png
yande.re 1221486 alisa_mikhailovna_kujou animal_ears ... momoko_(momopoco) ... valentine.jpg
```

- 样例只用于展示分隔符、站点前缀、ID、标签顺序、括号与截断形态；未展示目录外的个人信息。
- 可见历史名有“整标签写入、超长时直接按字符截断”的痕迹：11 个 Y 名括号未闭合、长度 139—225 字节（其中 6 个正好 151 字节，如 `wakaba_hinata_(b.png`、`silver_wolf_(honkai__star_r.jpg`），不是按标签边界回退。
- 状态类标签确实进过历史名，例如 `yande.re 1110270 age_fx artist_revision azur_lane ... .jpg`、`yande.re 1236964 digital_version ... translated.png`，可作为「是否删 meta/状态标签」的裁决依据。

### 3.4 其他站点前缀

| 前缀形态 | 数量 | 样例 | 结论 |
|---|---|---|---|
| `yande.re <id> ...` | 7,076 | 见上 | Y 历史真实基线 |
| `D_<id> <画师>` | 105（含 `.jfif`） | `D_10704654 2gong_(9ujin_).png` | D 真实历史前缀；无页段 |
| `yandere_<id>_<md5>` | 3 | `yandere_405444_06ff...jpg` | **正是 gallery-dl 生产链的落盘名**（见 §1），不是更老前缀的孤立残留 |
| `danbooru_<id>_<md5>` | 1 | `danbooru_2919416_36b1...jpg` | 同上，gallery-dl 生产链产物 |
| `gelbooru_/rule34_/sakugabooru_` | 0 | — | **本机无样本** |
| `G_/R34_/S_` | 0 | — | **本机无样本** |
| `numeric_p`（P） | 1 | — | P 基本不在该库 |
| `.mpkg/.bin` | 0 | — | 本机样本库没有包文件；`package-link.js` 的联动规则不能靠本机样本证明 |

### 3.5 枚举口径与差异说明

- 文件总数 26,426 是**长路径枚举**（`\\?\D:\1an` + 递归）的结果。普通 `Get-ChildItem`/`cmd dir` 会把以点结尾的画师目录名截断（`k.j.` → `k.j`），从而漏计 `k.j.`（25）、`KyuDong.`（19）、`szkure.`（5）共 49 个文件；早期报告的 26,377/7,056 与更早摘要的 26,380 都按普通枚举所得。本节数字一律以长路径枚举为准。
- 顶层画师目录 919 个（含上述 3 个点结尾目录）。
- 各比例以 7,076 个 Y 媒体文件为分母；`.` 扩展名不区分大小写。
- `D_` 前缀 105 个全部匹配 `^D_\d+ .+\.(jpg|jpeg|png|webp|jfif)$`，无页段、无坏样本；其中 `.jfif` 44 个。
- `.jfif` 全库 51 个：`D_` 44 个，其余 7 个是 Twitter 风格原始名（如 `atdan HACuEC0bEAQKIih.jfif`），不是 booru 文法。


## 4. 现行实现与逐站合规示例

### 4.1 现行两条链（务必分清）

生产实际走 gallery-dl，`galleryName` 短路优先于所有站点分支，因此「按站点分支写出的 `yande.re <id> <画师> ...`」在当前部署里基本看不到；它只在 `galleryName` 缺失（离线/回退）时生效。

| 链路 | 触发条件 | 落盘形态 | 权威位置 |
|---|---|---|---|
| A. gallery-dl 生产链 | 有 `galleryName`（`gallery-worker.py:307` 透出，经 `card-resolver.js:125/189`→`service.js:158`） | Y `yandere_<id>_<md5>`；D `danbooru_<id>_<原文件名>`；G/R34/S `<站点>_<id>_<md5>` | `download/naming.js:10` |
| B. 无 galleryName 回退 | `galleryName` 为空 | Y `yande.re <id> <画师> <其余标签>`（画师首位、不排序、可能重复画师）；D `D_<id> <画师>`；一手来源 `G_/R34_/S_<id> <画师>`；其他 `<host> <id> <画师>` | `download/naming.js:11-18`、`library/naming.js:32-41` |

gallery-dl 默认模板（离线核对 `gallery_dl` 安装源码，无网络）：

| 站点 | gallery-dl 类 | `filename_fmt` | 位置 |
|---|---|---|---|
| Y | `moebooru.py` | `{category}_{id}_{md5}.{extension}` | `moebooru.py:19` |
| D | `danbooru.py` | `{category}_{id}_{filename}.{extension}` | `danbooru.py:18` |
| G/R34/S | `booru.py` | `{category}_{id}_{md5}.{extension}` | `booru.py:19` |

`gallery_name()`（`gallery-worker.py:212-214`）按 `{blog_name}` 切分模板，左侧即站点名，因此 `<站点>_` 前缀来自 gallery-dl 的 `category`，不是本项目配置。

### 4.2 逐站现状

- **Y**：实际 `yandere_<id>_<md5>.<ext>`；回退分支 `yande.re <id> <画师> <其余标签>`。画师被 `naming.js:13` 从 `tags` 里剔除再前置，所以既不在原序位置、也不参与排序。
- **D**：实际 `danbooru_<id>_<原文件名>.<ext>`；回退分支 `D_<id> <画师>`。**D 是否要统一成「带标签」是未决业务问题**（历史 105 个真实 D 名都是 `D_<id> <画师>`，无标签）。
- **G/R34/S**：实际 `gelbooru_/rule34_/sakugabooru_<id>_<md5>`；回退分支 `G_/R34_/S_<id> <画师>`，再兜底 `<host> <id> <画师>`。本机无真实样本，历史形态无法从 `D:\1an` 证实。
- **P**：`<pid>_p<page>.<ext>`（`naming.js:11`），历史仅 1 个样本 `116507246_p0.jpg`，与现规则一致。

### 4.3 合规命名示例（按「保留各自站点名、去 general、统一其余格式」推导）

以下示例用于表达**目标形态**，不是已实现事实；`general` 及未分类标签一律不写入示例。标签按 Ordinal 排序、画师作为普通标签参与排序（与 `D:\1an` 95.63% 严格字典序一致）。

| 站点 | 示例（假设保留 artist/copyright 类） | 说明 |
|---|---|---|
| Y | `yande.re 1063243 blue_archive utazumi_sakurako.png` | 保留 `yande.re ` 前缀；画师在标签序位，不前置 |
| D（若统一带标签） | `D_12195340 bakoko blue_archive.jpg` | 沿用历史 `D_` 前缀 |
| D（若维持历史） | `D_12195340 bakoko.jpg` | 现 105 个样本的形态 |
| G | `gelbooru_1234567 artist_tag blue_archive.jpg` 或 `G_1234567 ...` | **前缀与是否保留 `<hash>` 未定**，本机无样本 |
| R34 | `rule34_xxx_9876543 artist_tag blue_archive.jpg` 或 `R34_...` | 同上 |
| S | `sakugabooru_7654321 artist_tag blue_archive.jpg`、`S_...` 或 `www.sakugabooru.com ...` | 原件 S 站点 key 是 `www.sakugabooru.com`（`user.js:5836`），未定 |

> 未决：G/R34/S 究竟用短码（`G_/R34_/S_`）、gallery-dl 名（`gelbooru_/rule34_xxx_/sakugabooru_`）还是域名；是否保留旧 `<hash>` 段。本机无样本，不能替用户拍板。

## 5. 分类链与断点（删 general 的前提）

| 站点 | 标签来源 | 分类是否可靠 | 是否传进命名 |
|---|---|---|---|
| Y | gallery `post.json` 的 `tags_*`（`typed_moebooru`，`gallery-worker.py:246-274`；适配器 `yandere.js:25-32,127,138-149`） | 可靠（站点给类型字典） | **否**，`card-resolver.js:129,190` 丢 `tagTypes`，`service.js:158` 只传 `tags` |
| D | `tag_string_artist/copyright/character/general/meta/circle`（`danbooru.js:20-35`） | 可靠，但 `:30-31` 把 `meta` 也归为 `general` | **否** |
| G | gallery-dl `_tags()` 抓 HTML（`booru.py:26-51`、`gelbooru_v02.py:154-165`，仅 `tags=True`） | **未证实**（依赖 HTML 结构，抓不到就只有 `tags` 无类型） | 否 |
| R34 | `rule34_tags`（`gallery-worker.py:217-240`，按 `tag_types` 建 `tags_*`） | 较可靠（有类型字典） | 否 |
| S | `typed_moebooru`（同 Y） | 可靠 | 否 |
| P | `/ajax/illust` 的 `tags[].type`（`pixiv.js:121-133`） | 可靠 | 否（P 命名不带标签） |
| 一手来源 | 无统一分类 | 不可靠 | 否 |

断点结论：

1. **分类事实在卡片/元数据里存在**（`waterfall/repository.js:85,105-107` 暴露 `tags, tagTypes`；`platform/works/metadata.js:75-84` 存 `{tags,types}`），但下载链在 `card-resolver.js:129`（`tags: officialTags`）与 `:190`（`tags: choice.tags`）只取字符串数组，`service.js:158` 也只传 `tags`。**删 general 前必须先把 `tagTypes` 贯通到 `downloadFileName`**，否则无从判断哪条是 general。
2. **历史文件名不能证明分类**：7,076 个真实 Y 名 `general` 命中为 0，是因为历史名本来就不写分类，不是因为「已删 general」。
3. **D 的 meta**：`danbooru.js:31` 把 `tag_string_meta` 归入 `general`；删 general 时是否连带删 meta（如 `artist_revision`、`translated`）必须用户裁决。历史名里 `artist_revision` 出现 123 次、`translated` 6 次，说明历史上这些状态标签确实进过名。
4. **未知/未分类标签**：分类链缺失时（如 G 抓不到 HTML），只能保守保留全部，不能猜成 general 删掉。

## 6. 细节回答（分隔符、前缀、ID、顺序、画师、特殊字符、240 字节）

- **分隔符**：单一 ASCII 空格。历史 6 个双空格、7 个尾随空格是瑕疵，不作为规则。
- **站点前缀**：Y `yande.re `；D `D_`；P 无前缀；G/R34/S 未定（见 §4.3）。
- **ID**：Y/D 无页段；P 有 `p<page>`；G/R34/S 用来源 post id。历史 D 105 个、Y 7,076 个均无页段。
- **标签顺序**：历史强烈支持 **Ordinal 字典序**（6,767/7,076 = 95.63% 严格一致）。当前 `buildYandereFileName`（`library/naming.js:33-42`）**不排序**，按传入顺序拼接，与历史不符。
- **画师名**：是标签之一，**不在固定首位**（0—22 位均有）。当前回退分支强制首位（`naming.js:13-14`），与历史不符。标准名替换应替换原 artist 标签，而不是另加一份（`replaceArtistName` 已是替换语义，`naming.js:202-216`）。
- **画师标准名与标签优先级**：`source-priority-defaults.js:3-4` 的 `image: Y,P,D`、`name: Y,D,P` 是**身份/读面**优先级，不是命名排序规则，不能拿来决定标签先后。
- **画师名含空格**：当前用空格连接，标准名若含空格会变成多个词元，破坏「空格＝标签分隔」文法（潜在 round-trip 问题）。历史画师目录名多为下划线形式，需用户裁决是否强制下划线化。
- **社团/第一作者**：以 `identity/coop-credits.js:42` `first = people[0] ?? groups[0]` 为准，命名不应重新决定归属。
- **特殊字符**：经 `ILLEGAL_CHAR_MAP`（`library/naming.js:14-17`）把 Windows 非法字符替换为 `_`；括号、`!`、撇号、连字符、点保留（历史 3,046 个括号词元、37 个 `!` 词元）。
- **240 字节**：`buildYandereFileName`（`library/naming.js:36-40`）按标签边界停止，但**首个标签不检查**，单标签超长时结果可能 >240。历史最长 225 字节，无 ≥240；有 11 个按字符截断痕迹（139—225 字节，括号未闭合），说明历史是「整名按字符截断」而非按标签回退。需用户裁决新规则取哪种。
- **`.jfif`**：全库 51 个（D 44、Twitter 原始名 7），`src/server/image/file-name.js:1` 的 `IMAGE_EXT` **不识别 `.jfif`**，扫描会当非图片跳过。

## 7. 兼容影响（扫描/重扫、归属、改名、重下、伴随文件）

| 环节 | 位置 | 影响 |
|---|---|---|
| 扫描/重扫 | `library/scanner.js:80-100`（`:96` 归属判定：`parsed.gallery`、`host==='yande.re'`、`artist===folderName` 三者之一成立即匹配） | 旧名继续按旧文法识别；新名必须先补同源解析，否则重扫无法归属 |
| 卡片归属 | `waterfall/card-file.js:3-9` `fileBelongsToCard` | 依赖 `parseFileIdentity`，新前缀须能被解析 |
| 版本归属 | `library/repository.js:7`、`scanner.js:85` | 已有 versionId 优先，不受改名影响 |
| 画师识别 | `identity/credit-import.js:42,102,114`、`startup-samples.js:11-15`、`split-candidate.js:55,108` 均用 `parseFileWork` | 新名须可解析出画师/ID |
| 改名 | `library/rename-plan.js:23-42`（`.rot` 随主文件） | 改名走 `replaceArtistName`，Y 分支只认 `host==='yande.re'` |
| 直接下载 | `download/service.js:18-45`、`:219` | 新命名直接生效 |
| 数字档 2/3/4/5 移动 | `download/local-placement.js:42-47,82-96,107-108` | 移动保留文件名，仅换目录；`.rot` 跟随 |
| `.mpkg` | `library/package-link.js:16-38,57-90`、`local-placement.js:83-97` | 随图改名/移动；本机 0 样本 |
| `.rot` | `library/rename-plan.js:36-40`、`download/writer.js:43-63` | 随主文件；`commitPair` 原位原子覆盖 |
| force 重下覆盖 | `card-resolver.js:180-181`（仅 `force && !tier` 设 `replacePath`）+ `service.js:219-220` + `writer.js:43-63` | **重下旧文件保留旧名**，不会自动改新格式；要改名需另走改名流程 |
| 旧前缀解析 | `library/naming.js:114-117`（`yandere_/danbooru_/gelbooru_/rule34_/sakugabooru_<pid>_<hash>`，必须带 hash） | 旧名继续可认；无 hash 的 `gelbooru_` 解析为 null |
| `G_/R34_/S_` | `identityOf`（`naming.js:79-93`） | `G_`/`S_` 会被 `:88-92` 默认判成 Y（`page===null`），`R34_` 落到 `IMAGE_NAME` 也可能误判——**新前缀必须先补解析** |
| `.jfif` | `image/file-name.js:1` | 不识别，扫描跳过 |

**结论**：不需要迁移全部存量。旧名按旧文法继续识别；统一格式只影响新下载与用户主动改名。但 **G/R34/S 若启用新前缀，必须先在同一处补解析**，否则新下载文件重扫时无法归属（甚至被误判成 Y）。

## 8. 受影响测试（原目标、冲突点、保留断言、入口）

| 文件 | 行 | 原目标 | 与新裁决冲突点 | 必须保留 |
|---|---|---|---|---|
| `tests/unit/download/1030-yandere-tags-naming.test.js` | 10-19 | Y 画师首位 + tags | 画师不再固定首位；应按保留标签排序 | Y 前缀、id、扩展名、`--dup-N` |
| 同上 | 21-24,26-31,44-50,52-73,75-93 | 无标签/清洗/去重/解析/改名 | 部分期望将变 | 上述保留项 |
| `tests/unit/download/1030-site-naming.test.js` | 18-29,43-50 | P/Y/D 独立规则 | `:24` `yande.re 810002 画师甲.jpg` 将变 | P/D 现有格式 |
| `tests/integration/download/1030-selected-y-tags-chain.test.js` | 68 | 站方响应 tags | 期望含画师首位将变 | 取站方响应而非旧卡片元数据 |
| `tests/integration/download/1030-tags-chain-e2e.test.js` | 44 | card→service→admission→task | 期望含画师首位将变 | 完整标签表进目标路径 |
| `tests/integration/library/1030-y-rename-roundtrip.test.js` | 11-25 | 改名后重扫保留 Y 身份 | 依赖 `downloadFileName` 输出 | 重扫无未归属、`stage-2` 保留 |
| `tests/unit/library/1030-y-dedupe-lexical.test.js` | 8-21 | 去重标记与 `-N` 词法分离 | 保留 | 往返一致 |
| `tests/unit/library/naming.test.js` | 100-157 | Y 改名替换 / 解析 tags | 保留 | 替换/不改名/无标签追加、`artist:null` |
| `tests/unit/download/r1-r7-fixes.test.js` | 264,384,464 | tier/angle 目标路径 | 期望 `yande.re <id> 画师甲.jpg` 将变 | tier 目录、angle |
| `tests/integration/download/708-card-payload.test.js` | 96 | 卡片载荷按 sourcePid 命名 | 期望将变 | 不取内部 workId |
| `tests/unit/download/1066-streaming-transfer.test.js` | 103-118 | 扩展名回写目标路径 | 期望将变 | 扩展名同源 |
| `tests/unit/identity/562-gallery-names.test.mjs` | 6-29 | 标准名优先 + Y 画师首位 | `:14,:28` 期望将变 | 标准名 Y 优先、≤240、后缀保留 |
| `tests/integration/identity/25-folder-discovery.test.mjs` | 79-85 | 保留字清洗 + 画师 pin 首位 | `:82-84` 将变 | 保留字、非法字符 |
| `tests/integration/identity/25-profile-index.test.mjs` | 11-19 | 多词画师改名 + 240 字节 | `:14-16` 将变；`:18` 仍有效 | 多词替换、≤240 |
| `tests/integration/platform/119-all-sites.test.mjs` | 43-53 | galleryName 与旧前缀解析 | `:47` Y 旧名不变 | `yandere_/danbooru_` 旧格式 |
| `tests/integration/download/736-tagged-y-name-rescan.test.js` | 31-86 | 带标签 Y 名重扫 | 命名变化影响生成名 | 重扫归属、真实字节版本 |
| `tests/integration/download/736-danbooru-prefix-match.test.js` | 17,49,65 | D `D_` 前缀归一 | D 若改格式会冲突 | D 前缀归一 |

候选间接回归面：`726-card-content-key`、`1066-*`、`549-*`、`551-multi-account`、`946-*`、`640-*`、`rotate-download.spec.js`、`tag-display.spec.js`。

**必须新增的关键用例**（命名 `<seq>-<语义>.test.mjs`）：

- `1030-classified-y-name`：标签带 `tagTypes` 时按 Ordinal 排序、画师不前置。
- `1030-general-removal`：显式 `general` 类标签被删、其余保留。
- `1030-unknown-tag-policy`：无分类链时保守保留。
- `1030-d-meta-policy`：D 的 `meta` 归类与删除边界。
- `1030-g-r34-s-name-roundtrip`：新前缀生成→解析→归属闭环。
- `1030-240-byte-boundary`：首个超长标签、边界 240。
- `1030-special-char-order`：括号/`!`/撇号在排序中的稳定性。
- `1030-old-new-name-coexist`：旧名与新名同库共存、重扫均归属。
- `1030-redownload-overwrite-name`：force 重下旧文件保留旧名。
- `1030-mpkg-rot-follow`：`.mpkg`/`.rot` 随改名。
- **`1030-galleryname-shortcut`**：直接覆盖 `galleryName` 短路行为——**当前 `tests/unit/download/_fixture.js:73-76` 与 `tests/integration/download/_fixture.js:63-76` 的 `resolveCard` 都不带 `galleryName`，现网真实链路未被任何测试覆盖**。

## 9. 第三阶段基准存档任务边界

本单**未读取**第三阶段基准存档任务的报告、补丁或测试内容，**未运行**其用例，**未改动**其文件。其归档的 Y 命名断言在启用前必须按本单新裁决修改（尤其「画师首位」「不排序」「galleryName 短路」三处），但具体差异需在启用阶段由执行席核对当时产品与归档补丁后确定。本单不声称已核对。

## 10. 真实未决业务问题（大白话）

1. G/R34/S 的站点名用短码（`G_/R34_/S_`）、gallery-dl 名（`gelbooru_/rule34_xxx_/sakugabooru_`）还是域名？
2. G/R34/S 是否保留旧 `<hash>` 段？
3. 「去 general」是只删显式 `general`，还是也删 meta/style/deprecated？未知标签保留还是删？
4. D 的 `tag_string_meta` 当前归为 general，删 general 时 meta 是否也删？
5. G 没有可靠分类时：保留全部、阻止命名，还是等分类链补齐？
6. 标准画师名含空格时，文件名用空格还是下划线？
7. 240 字节溢出时按标签边界丢弃，还是像历史一样按字符截断？
8. `force` 重下旧文件：保留旧名、直接写新名，还是先改名再覆盖？
9. 是否只对新下载生效、不迁移存量？（需明确）
10. gallery-dl 的 `yandere_/danbooru_` 老式名是否也要被新裁决替换/覆盖，还是作为历史名继续保留？（本轮新发现）
11. `.jfif` 是否纳入正式图片扩展名？

## 11. 边界声明

- 仅写本报告：`artifacts/B03/circle-y123-20261218/report-group-phase3-classified-filename-research.md`。
- 未运行测试/构建/服务/下载；未改产品/测试/配置/图片/生产库；未读凭据或生产数据库；未提交；未派子单。
- `D:\1an` 仅只读枚举文件名、扩展名、层级与统计，未打开图片内容、未改名/移动/复制。
- 未读取或改动第三阶段基准存档任务的报告、补丁与测试。
- 本报告所有结论基于当前工作树（HEAD `7562eb7` + 并行未提交改动）的实际代码与离线 gallery-dl 安装源码，未声称任何测试通过。
