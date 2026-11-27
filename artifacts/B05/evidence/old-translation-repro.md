# seq 41 旧翻译行为运行复现（施工前证据 · M2 登记）

- 判据：义务原文要求「施工前仅使用授权冻结原件完成旧翻译行为运行复现，记录真实标签输入、映射可用性、触发、缓存及异常提示证据」。
- 复现方式：从冻结原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` **逐字节抽取** `translateTags`（L288—302）与 `translateDanbooruTags`（L303—321）两个函数体（起止花括号配平抽取，无人工改写），在 Node 沙箱内以桩替身（`document`/`sessionStorage`/`fetch`/`setTagText`/`location`）运行。抽取与运行脚本：`D:/tmp/b05-tagrepro.mjs`（施工期工具，不入仓）；原始输出全文：本文件 §5（复跑命令 `node D:/tmp/b05-tagrepro.mjs`）。
- 数据源：`src/server/tag-cn.json`（388749 B，sha256 `d67f7126b3197c3579c7503ad0899bbd4356283601302957fda1c25bd916a4c7`，11790 键），即冻结原件 L289 取数的同一上游数据文件（`all_tags_cn.min.json`，asadahimeka/yandere-masonry，已登记 `sources/SOURCE_RECORD.json` §tag_cn_dictionary）。

## 1. 触发（原文行为）

- `locale` cookie ≠ `zh_CN`：`translateTags` 直接 `return`，不取数、不注入映射（复现实测：`window.__tagsCN=null`，`setTagText` 调用 0 次）。
- `locale=zh_CN`：取数一次，`window.__tagsCN` 装入全量映射（实测 11790 键）。
- `translateDanbooruTags` 的触发条件不同：`navigator.language` 含 `zh` 才执行。

## 2. 真实标签输入与映射可用性

真实标签输入取原站下划线形态（B02 `work_meta.tags_json` 同形态）：

| 标签 | 数据原形键（`hakurei_reimu`） | 空格形键（`hakurei reimu`） | 旧行为结果 |
|---|---|---|---|
| `touhou` | `"东方"` | `"东方"` | 命中（两形皆可） |
| `hakurei_reimu` | `"博丽灵梦"` | 无此键 | 仅原形键命中 |
| `no_bra` | `"无乳罩"` | 无此键 | 仅原形键命中 |

**旧行为限制（如实登记）**：详情页查找键形为 `tag.replace(/_/g, " ")`（L9210），对仅以下划线键存在的条目（如实测 `hakurei_reimu`）**查不到映射**；仅标签本身无下划线时（如 `touhou`）两形都命中。映射可用性结论：数据文件键形＝下划线，旧详情页查找键形＝空格，两者只在无下划线标签上重合——本批 `tag-cn.js` 的查找必须先数据键形（下划线）、再原文的空格形（对齐 L9210），两个锚点均为原件事实，不是新造规则。

## 3. 展示形态（L9210）

`tagText: isCNLang && tagCN ? \`${tag2} [ ${tagCN} ]\` : tag2` —— 命中时 `hakurei_reimu [ 博丽灵梦 ]`，未命中/未加载时**保持原文**。`.img_detail_tag.tag_type_*` 配色（L66）为详情标签区的展示构件。

## 4. 缓存与异常（原文行为）

- 缓存（`translateDanbooruTags`）：首次取数后写 `sessionStorage['__YM_TAGS_CN_CACHE']`（实测 281345 B 文本），第二次调用读缓存不再取数（实测 fetch 次数仍为 1）。
- 异常：`translateDanbooruTags` 取数失败被原文 `try/catch` 吞掉（映射为 `{}`，元素保持原文，无异常提示注入）；`translateTags` 的取数失败沿 Promise 链抛出（页面不炸、无映射 → 元素保持原文）。两路径的共同结果：**失败时保持原文、无跳变、无编造的异常提示**——本批 `tag-cn.js` 的失败态以此为口径（失败如实、只显示原文）。

## 5. 复跑原始输出（`node D:/tmp/b05-tagrepro.mjs`，2026-11-15）

```text
B 真实标签映射可用性（数据键形=下划线，先原文键、再空格键，两形各试）：
  - touhou => 原形="东方" 空格形="东方"
  - hakurei_reimu => 原形="博丽灵梦" 空格形=null
  - no_bra => 原形="无乳罩" 空格形=null
  L9210 详情页 tagText 形态（`${tag} [ ${tagCN} ]`）：
  - touhou => touhou [ 东方 ]
  - hakurei_reimu => hakurei_reimu [ 博丽灵梦 ]
  - no_bra => no_bra [ 无乳罩 ]

=== 复现结论 ===
A 触发（locale=en）: 不取数：window.__tagsCN=null，setTagText 调用 0 次
B 触发（locale=zh_CN）: fetch 1 次，__tagsCN 键数=11790
C 缓存: 第一次 fetch=true，sessionStorage.__YM_TAGS_CN_CACHE=281345 B，第二次后 fetch 仍=1（读缓存不取数）
D 异常: translateTags 抛出=true（沿 Promise 链抛出、页面不炸），__tagsCN={}（无映射 → 元素保持原文，无异常提示注入）
```

## 6. 对本批实现的口径输出

1. `tag-cn.js` 查找顺序：原形键 → 空格形键（§2 两锚点），命中才拼 `tag [ cn ]`。
2. 失败/缺失只显示原文，不做重试轰炸、不编造异常提示（§4）。
3. 标签中文映射唯一数据源 `src/server/tag-cn.json`，经 `GET /api/waterfall/tag-cn` 一次取数、会话内缓存（§4 缓存口径的对应当前形态：会话内存，不用 sessionStorage——本工程为常驻本机应用，无跨会话缓存义务）。
