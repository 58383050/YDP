# B06 M1 施工一审增量 r4

- 批次：B06 / M1「下载执行与落盘」。
- 轮次：施工一审**增量** r4（承接 r3 的 B-01：1066-0106 P／未知尺寸分支）。r3 已闭合项不重判，仅核本轮改动面与其牵连面。
- 对象：`artifacts/B06/m1/report-b06-m1-fix-e.md`（自述 `DONE 5 / PARTIAL 0`，**只作线索**）。
- 边界：产品代码／用例／账目／快照只读；唯一写入＝本报告与 `D:/tmp/b06r4/**`；未跑构建、e2e／Playwright、`npm test`、git 写操作、全树 `git status`／`git diff`；未用计划／待办工具。
- 判据：最高要求五项（原文见 `AGENTS.md`「最高要求」）；账目分支口径按 `ledger/BATCH_PLAN.md` §6.1。

## §0 对象与指纹

### 0.1 本轮候选文件（sha256 前 16 位 / 字节）

| 文件 | sha256 前 16 | bytes |
|---|---|---|
| `src/server/download/source-selection.js` | `7fdbbe7d887f71ec` | 2659 |
| `src/server/download/headers.js` | `63d1deb3202951fb` | 405 |
| `src/server/wiring/download-domain.js` | `2ce125847304ca00` | 675 |
| `src/server/download/transfer.js` | `887ba39112857c0b` | 1750 |
| `src/server/download/card-resolver.js` | `200a3e38552a93fe` | 2652 |
| `src/server/download/domain.js` | `e95369c235e6d777` | 2295 |
| `src/server/download/service.js` | `7153b1d4a1edd294` | 7328 |
| `src/server/main.js` | `9b310c24482b928f` | **19988** |
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | `33f0aa205dd78929` | 4953 |
| `tests/unit/download/1066-headers.test.js` | `6ec6e05f805d30ff` | 1745 |
| `artifacts/B06/m1/report-b06-m1-fix-e.md` | `de2a870f45427f8c` | 7469 |
| `artifacts/B06/m1/rows-b06-all.csv` | `d4481453c4ada3ca` | 9869 |
| `artifacts/B06/m1/seq-obligations.json` | `2f70b0ed007c0195` | 16678 |

- 与 r3 §0.1 相比，账目两件哈希**未变**（`d4481453…`／`2f70b0ed…`），即本轮未回填账目（按 2026-11-17 裁定由主控在收口时补）。
- `main.js` 由 r3 的 19981 B 变为 19988 B（+7 B，装配改线）；仍 < 20000 B。

---

## §1 未知尺寸分支（r3 B-01 第一半）

### 1.1 代码面：判定只看「尺寸是否已知」

- `src/server/download/source-selection.js:42-43` 先把 `null`／`undefined`（`== null` 同时覆盖）与空串归一为 `null`，其余交给 `Number()`；`:44-46` 只要结果是 `null` 或**非有限**即返回 `{lossy:false, stream:true}`。`Number(null)=0` 的隐式折算已不存在。
- 阈值内仍非流式（`:47-49`）；超阈值且无合格同尺寸小版走流式（`:54`）；同尺寸小版优先（`:50-53`）。
- 全下载域 `rg -n "Number\(" src/server/download src/server/wiring/download-domain.js` 共 **10 条**命中，唯一与尺寸相关的是 `source-selection.js:26-28`（候选项筛选）与 `:43`；`:27` 的 `Number(original.size)` 只在 `:47` 的「有限值」闸之后才可达，不存在第二处折算。
- `rg -n "\?\? 0|\|\| 0" src/server/download src/server/wiring/download-domain.js` → **exit 1，零命中**。

### 1.2 三种「未知」取值各一条反例（探针）

`node D:/tmp/b06r4/unknown-size.mjs`（直接调用生产 `selectDownloadVersion`）：

```
missing (no key)                   lossy=false stream=true
originalSize=null                  lossy=false stream=true
originalSize=undefined             lossy=false stream=true
originalSize=''                    lossy=false stream=true
originalSize='abc'                 lossy=false stream=true
originalSize=NaN                   lossy=false stream=true
originalSize=Infinity              lossy=false stream=true
candidate original size=null       lossy=false stream=true
CONTROL originalSize=100           lossy=false stream=false
CONTROL originalSize=33554432      lossy=false stream=false
CONTROL originalSize=33554433      lossy=false stream=true
```

结论：**缺失／`null`／非有限值**（`'abc'`、`NaN`、`Infinity`）与「候选 original 的 `size:null`」全部落安全流式；阈值内仍非流式、超阈值无小版仍流式——三条既有语义未被本轮改动推翻。**PASS**。

## §2 P 生产链（r3 B-01 第二半）

### 2.1 接缝与取值来源

| 环节 | 证据 |
|---|---|
| 组合根调用接线模块 | `src/server/main.js:45` `import { createDownloadWiring } from './wiring/download-domain.js'`；`:194-201` 唯一的 `createDownloadWiring({...})` 调用 |
| 接线模块注入取件头 | `src/server/wiring/download-domain.js:23` `headersOf: downloadHeadersOf({ pixivOrigin: clients('P').origin })` |
| 取值与预览面同源 | `src/server/preview/hd.js:174` `headers: row.source === 'P' ? { referer: \`${clients('P').origin}/\` } : undefined` —— 同一表达式 `clients('P').origin` |
| `clients('P').origin` 的真实来源 | `src/server/main.js:97-106` `platformClient(source)` 从 `source_adapter.target_domain` 取 origin 建 `createPixivClient`；`src/server/platform/adapters/pixiv.js:16,35` 客户端导出 `origin`；与 `src/server/platform/accounts/login.js:100-101` 同表 |
| 传输层消费 | `src/server/download/transfer.js:20` `const headers = headersOf?.(task)`；流式 `:27`、缓冲 `:41` 均随请求发出 |
| 选择器落库 | `src/server/download/service.js:158-163` 调 `selectDownloadVersion`；`:176-177` 写 `lossy/stream`；`src/server/download/runner.js:29-32` 调 `transfer(task)` |

### 2.2 真实适配器响应驱动的复跑（独立探针）

`node D:/tmp/b06r4/p-chain.mjs`：真实 `createPixivClient`（origin＝本地假站点）＋ 真实 `createDownloadWiring` ＋ 本地 HTTP 假站点（`/ajax/illust/9301/pages` 返回**无文件大小**的 pages 体，原图 URL 落在 `i.pximg.net`，仅把该主机映射到假站点）。图片按 6 块、每块 120 ms 慢速下发，用于区分流式与全缓冲。

```
created=true stream=1 lossy=0 rel=probe-artist/9301 p0 probe-artist.png
pixivOrigin=http://127.0.0.1:9563
final status=completed fileSize=5980
sawPartFile(streaming temp)=true
pageCalls=1
hits=[{"url":"/ajax/illust/9301/pages","referer":null,"cookie":"PHPSESSID=probe"},{"url":"/img-original/img/9301_p0.png","referer":"http://127.0.0.1:9563/","cookie":null}]
imageReferer=http://127.0.0.1:9563/ expected=http://127.0.0.1:9563/ match=true
bytesEqual=true
```

- `stream=1 / lossy=0`：P 无同尺寸小版、响应无尺寸 → 安全流式，未再落 30 s 全缓冲分支。
- `pageCalls=1` 且 `hits` 首条为 `/ajax/illust/9301/pages`：尺寸事实由**真实 Pixiv 适配器**给出，不是测试桩。
- `sawPartFile(streaming temp)=true`：运行期目录内出现 `*.part-*` 临时文件——只有 `transfer.js:21-39` 的流式分支会经 `createOriginalSink` 建临时文件，证明实际走的是流式取件而非 `:41` 的全量缓冲。
- `imageReferer=…/` 与 `clients('P').origin` 一致：生产接线确实注入了 Referer，且传输层未自造站点头。
- 落盘字节与原图 `bytesEqual=true`，任务 `completed`（716 不转换格式未被破坏）。

**PASS**。

## §3 取件头单一实现

- 定义处唯一：`rg -n "downloadHeadersOf|headersOf" src tests` → 定义仅 `src/server/download/headers.js:5`；生产消费仅 `src/server/wiring/download-domain.js:4,23`；接缝传递 `download/domain.js:20,46` → `download/transfer.js:10,20`；测试消费 `tests/unit/download/1066-headers.test.js:7,12,25`。无第二处定义、无第二套组装。
- 站点头不写死在传输层：`rg -n "referer|Referer" src/server` 全仓仅 4 条——`download/headers.js:1,7`（唯一实现）、`preview/hd.js:174`（预览面既有）、`wiring/download-domain.js:2`（注释）。`transfer.js` 全文无 `referer` 字面量，只把注入的 `headers` 透传（`:27` 流式、`:41` 缓冲）。
- 站点识别复用既有导出：`headers.js:3` `import { downloadSourceOf } from './naming.js'`；`naming.js:12-23` 是 URL→站别的唯一映射，下载域未另立 host 表。
- 取值来源唯一：`wiring/download-domain.js:23` 的 `clients('P').origin` 与 `preview/hd.js:174` 同一表达式；`main.js:97-106` 的 `platformClient` 从 `source_adapter.target_domain` 建客户端，`pixiv.js:16,35` 把 `origin` 作为导出字段。三处是「同一事实一次取值、两处消费」，不是两套事实。

**PASS**（另见 §9 O-02：`headers.js` 与 `preview/hd.js:174` 的 `referer` 拼装为同一条规则的两处书写，属跨批合并候选）。

## §4 用例不假前提

| 用例 | 驱动方式 | 判定 |
|---|---|---|
| `tests/integration/download/1066-pixiv-unknown-size.test.js:23-127` | 真实 `createPixivClient`（`:74`）＋真实 `createDownloadWiring`（`:86`），pages 响应由假站点按真实协议体返回（`:34-48`），原图 URL 落在 `i.pximg.net` 仅做主机映射（`:62-72`）；断言 `task.stream===1`（`:112`）、`pageCalls===1`（`:114`）、原图 `referer`（`:126`）、落盘字节全等（`:127`） | **生产返回值驱动**，非人为 `size` 常量 |
| 同文件 `:16-21` | 仅调 `selectDownloadVersion({url})`，属选择器证明 | 不冒充生产链，可 |
| `tests/unit/download/1066-static-version-selection.test.js:40-69` | `:43` 仍用人为 `size: 67108865` 造「超阈值原图」，用于让**选择器**走流式与验证 transfer 的超时分离（`:63-66` 断言不回退全缓冲） | 文件注释与用例名均标为选择器/传输层证明，未声称 P 生产链 |
| `tests/unit/download/1066-headers.test.js` | `:11-18` 直接调生产 `downloadHeadersOf`；`:20-39` 用生产 `createHttpTransfer` 捕获 `options.headers` | 生产件驱动 |

- 反证（旧写法下必红）：`node D:/tmp/b06r4/red-unknown-size.mjs` 复刻 r3 指出的 `Number(original.size ?? 0)` → `missing old stream=false`、`null old stream=false`，与 `:20` 的 `assert.equal(selected.stream, true)` 直接冲突；`node D:/tmp/b06r4/red-headers.mjs` 在未注入 `headersOf` 时 `headers=undefined`，与 `:38` 的 `[{referer:…}]` 冲突。两条新用例在旧实现下确为红。

**PASS**。

## §5 组合根体积与拆分

- `(Get-Item src/server/main.js).Length` → **19988 B**（< 20000，余 12 B），与自述一致。
- `main.js` 395 行、最长行 181 字符、平均 39.1 字符 → 正常格式化，**无压缩/合行/超长行**。
- 拆出的接线模块 `src/server/wiring/download-domain.js`：675 B / 25 行，导出面仅 `createDownloadWiring`，导入仅 `../download/domain.js` 与 `../download/headers.js` 两个导出符号；组合根本体只保留 `main.js:45` 一行 import 与 `:194-201` 一处调用。
- 职责判定：移除「下载域生产装配」→ `createDownloadWiring` 与其全部输出（装配结果）一起失效（共灭）；`headersOf` 的取值是装配参数，规则本体仍在 `headers.js`，未在本模块散布第二处判定。**单一职责成立**。
- 余量风险：12 B 不足以承载 M2 的面板/事件接线（见 §9 O-01）。

## §6 回归与 gate

### 6.1 定向

| 范围 | 命令 | 实际输出 |
|---|---|---|
| 1066 六文件（含两条新用例） | `node --test --test-timeout=120000 "tests/unit/download/1066-static-version-selection.test.js" "tests/unit/download/1066-headers.test.js" "tests/unit/download/1066-stream-no-content-length.test.js" "tests/unit/download/1066-streaming-transfer.test.js" "tests/integration/download/1066-pixiv-unknown-size.test.js" "tests/integration/download/1066-card-version-selection.test.js"` | `tests 19 / pass 19 / fail 0 / skipped 0`；含 `✔ 1066 未知尺寸不得按小文件走 30s 全缓冲`、`✔ 1066 P 生产链…`、`✔ 1066 P 原图取件头…` |
| 下载域全量 | `node --test --test-timeout=120000 "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"` | `tests 84 / pass 84 / fail 0` |
| crawl／waterfall／library | `node --test --test-timeout=120000 "tests/unit/crawl/**/*.test.js" "tests/integration/crawl/**/*.test.js" "tests/unit/library/**/*.test.js" "tests/integration/library/**/*.test.js" "tests/integration/waterfall/**/*.test.js"` | `tests 302 / pass 302 / fail 0` |

### 6.2 全量

- 裸 `node --test --test-timeout=120000`（AGENTS §6 口径）：`tests 1589 / pass 1588 / fail 0 / skipped 1`，exit 0。本轮并行批次未再产生 web 失败，无需单跑复验。

### 6.3 校验器与快照

| 命令 | 末行/关键输出 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `SKIP T6 无 fill.json` → `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1321`（1 条 B05 既有 `TEST_ONLY`） |
| `node tools/export-contract.mjs --out D:/tmp/b06r4/contract.json` | `SNAPSHOT modules=286 seq=71/30 missing=2 state=1`；`missing seq: 124,125`（既有） |

## §7 结构四子条与体积

- **依赖接口不依赖实现**：快照实测 import 边——`download/headers.js:3 → ./naming.js`、`wiring/download-domain.js:3 → ../download/domain.js`、`:4 → ../download/headers.js`、`download/transfer.js:2 → ../platform/http-get.js`、`download/source-selection.js` **无 import**。全部落在导出符号（`downloadSourceOf`、`createDownloadDomain`、`downloadHeadersOf`、`httpGet`／`httpStream`），无 `../x/internal/*` 形路径；消费者只调 `headersOf(task)`，不读写对方内部结构。`wiring` 读 `clients('P').origin` 属适配器客户端公开导出字段（`pixiv.js:35`）。
- **单一职责**：`source-selection.js` 只有 `selectDownloadVersion`＋常量；`headers.js` 只有 `downloadHeadersOf`；`wiring/download-domain.js` 只有 `createDownloadWiring`；`transfer.js` 只有 `createHttpTransfer`。逐个回答「移走该问题」：版本选择、P 取件头、下载域装配、取件传输各自的全部输出一起失效，均无需「还…还…」。
- **组合优先于继承**：`rg -n "extends" src` → 唯一命中 `src/server/library/rename-undo.js:6`（既有、非本轮）；本轮文件零新增，全部为工厂函数。
- **状态纪律**：快照 `stateHolders` 仅 `src/web/misc-search/artist-focus.js:4`（B05 已登记）；本轮四个文件在快照里均为 `stateHolders: []`。`headers.js` 只闭包不可变的 `pixivOrigin`，`source-selection.js` 为纯函数。
- **单文件上限**：`src,tests` 递归按 11 个代码后缀过滤 `>20000` → `CODE_OVER_COUNT=0`；全后缀超限仅 `src/server/pinyin-table.json`（266981 B）与 `src/server/tag-cn.json`（388749 B）两件数据表（既有、非代码后缀）。`main.js` 19988 B、`wiring/download-domain.js` 675 B、`headers.js` 405 B。

**PASS**（观察见 §9 O-01／O-02）。

## §8 账目抽查（只报不改）

- 账目：`artifacts/B06/m1/rows-b06-all.csv` 36 行，状态 **27 `已实现` / 9 `待依赖`**（708/717/718/724/732/733/736/738/739 → `@B06-M2`），与 r3 相同；哈希未变（§0.1）。
- `loc` 锚点机器核对：36 行共 **103 条** 锚点，文件全部存在、目标行全部非空（`TOTAL_ANCHORS=103 BAD=0`）。抽查 14 条锚点（12 个 seq，含 1066、719；脚本打印该行前 110 字符）：

| seq | 锚点 | 该行实际内容（节选） |
|---|---|---|
| 708 | `download/admission.js:17` | `if (input.explicitClick !== true) return { created: false, reason: 'explicit_click_required' };` |
| 709 | `download/admission.js:40` | `created: true,` |
| 716 | `download/writer.js:18` | `export function writeOriginal({ root, relPath, bytes }) {` |
| 717 | `download/panel.js:18` | `export function buildPanel({ tasks, runEpoch }) {` |
| 719 | `library/removal.js:20` | `if (download) cleanups.push((artistId) => download.abortForArtist(artistId));` |
| 719 | `download/repository.js:105` | `abortForArtist(artistId, now) {` |
| 720 | `download/size-admission.js:13` | `export async function assertOriginalAdmission(bytes) {` |
| 723 | `download/repository.js:55` | `findActive({ artistId, workId, pageIndex, contentKey = null }) {` |
| 727 | `waterfall/filter.js:21` | `export function excludeDownloaded(card) {` |
| 736 | `library/download-state.js:5` | `export function downloadStateOf(file) {` |
| 1030 | `download/naming.js:25` | `export function downloadFileName({ source, sourcePid, pageIndex, artistName, ext }) {` |
| 1066 | `download/source-selection.js:33` | `export function selectDownloadVersion({ candidates = [], url, ext = null, originalSize = null } = {}) {` |
| 1066 | `platform/http-get.js:103` | `export async function httpStream(` |
| 1070 | `download/repository.js:113` | `resumeUnfinished(now, runEpoch) {` |

- **错锚（沿用 r3，未修，只报）**：
  - 719 `src/server/crawl/engine.js:233` → 实为 `repository.updateRescan(entry.id, { status: 'failed_retryable' });`（重扫失败结清）；`abortForArtist` 在 `:243`，其落库写点为 `:247`（`updateTask … 'failed_terminal'`）与 `:253`。
  - 729 `src/server/main.js:377` → 实为 `.then(() => crawlWiring.pump());`；`download.start()` 在 `main.js:359`。
  - 739 同一 `src/server/main.js:377` 错锚，同上。
- **证据列滞后（未改，只报）**：`test` 列未列 5 个已存在用例——`tests/unit/download/1066-headers.test.js`、`tests/unit/download/1066-stream-no-content-length.test.js`、`tests/integration/download/1066-card-version-selection.test.js`、`tests/integration/download/1066-pixiv-unknown-size.test.js`（均属 1066）、`tests/integration/download/719-crawl-abort-inflight.test.js`（719）。已列 45 条路径全部存在（`MISSING_LISTED: none`）。
- 义务句：`seq-obligations.json` `seqCount=36 sentenceCount=70 missingIds=[]`，records 覆盖 36 个 seq。1066-0106 原文：「若无合格同尺寸较小版本，安全流式下载原始大文件：不以旧64MiB固定上限或30秒统一总超时造成永久失败，采用合理超时、资源约束、完整性/尺寸验证及错误恢复」。对应实现：`transfer.js:6` 总时限 10 分钟、`:7` 块间 30 s；`http-get.js:147-148` 声明字节校验；`transfer.js:34` 实得尺寸校验；`writer.js:30-94` 临时文件＋原子改名＋失败清理；`runner.js:36-42` 失败重试。`rg "67108864|64MiB"` 在下载域与 `http-get.js` **零命中**，无旧上限残留。
- 结论：1066 记 `已实现` 在其**服务端义务段**成立（该行不含前端义务）。

## §9 观察（不阻断）

- **O-01 组合根余量 12 B**：`src/server/main.js` 19988 / 20000 B。M2 还要接面板与事件，按现有趋势必然超限；施工前须按功能边界再拆（例如把 server 启动链／状态装配移出组合根），不得压缩或合行。属 M2 排期约束，不阻断本轮。
- **O-02 P 取件头规则两处书写**：`src/server/download/headers.js:7` 与 `src/server/preview/hd.js:174` 各自拼 `{ referer: \`${clients('P').origin}/\` }`。取值来源已统一（同为 `clients('P').origin`），但「P 图必须带哪个 Referer、怎么拼」这一事实有两份实现，属最高要求 5 的合并候选。合并需让预览面 import 下载域或引入平台层公共件，牵涉 B05 已交付代码，**不宜在本轮增量子内顺手改**；建议主控另案（平台层 `siteHeadersOf`）评估。
- **O-03 账目错锚沿用**：719 `src/server/crawl/engine.js:233`（应为 `:243` 或 `:247`）、729 与 739 `src/server/main.js:377`（应为 `:359`）。本轮账目未改（哈希同 §0.1），按 2026-11-17 裁定由主控收口时一并回填。
- **O-04 账目证据列滞后**：1066／719 共 5 个已存在用例未进 `test` 列（清单见 §8），同样留主控回填。
- **O-05 `concurrency` 参数在生产无供给**：`src/server/wiring/download-domain.js:13` 声明并透传 `concurrency`，`main.js:194-201` 未传，生产恒落 `service.js:58` 的默认 4；唯一向 `createDownloadWiring` 赋值的是 `1066-pixiv-unknown-size.test.js:102`（其余 `concurrency` 均走 service 层 fixture）。属「公开面有调用方但生产不用」，建议 M2 要么由配置传入要么删参数，不阻断。
- **O-06 `http-get.js:24 proxyAgents`** 仍是模块级可变 Map、未登记 `@state-holder`（B02 既有）。快照 `state=1` 只统计已登记项，故未把本项计入；存量登记审/整改审口径处理，非本轮新增。
- **O-07 非正尺寸的理论边界**：`source-selection.js:42-48` 对 `size = 0` 或负数按「已知小文件」走非流式。适配器只可能给 `file_size` 实数或 `null`（`yandere.js`/`danbooru.js` 映射、`card-resolver.js:30`），实际到不了；若将来出现 `0`，会退回 30 s 全缓冲。仅提示，不阻断。
- **O-08 截断体错误标签**：真实 HTTP「声明 5 实收 3 且连接未关」在 2 s 空闲后先报 `download_idle_timeout`，未走到 `download_size_mismatch`（r3 O-08 沿用，本轮未动该路径）。结果仍是失败并重试，不会误判成功。
- **O-09 `service.js` 门面跨读模型**（r3 O-09 沿用）：`:60-61` 构造 `repo`、`:206-207` 转出 `panel/history`，执行与读模型两个问题未严格共灭。M2 可把构造下沉到 `domain.js`；不阻断本轮。

## §10 五项判定

1. **功能完整：PASS。** 唯一阻断 B-01 关闭：1066-0106 的「无同尺寸小版→安全流式」在 P／未知尺寸上有可运行证据——真实适配器响应驱动探针 `stream=1`、请求 `hits` 含 `/ajax/illust/9301/pages`、运行期出现 `.part-` 临时文件（流式而非全缓冲）、取件带 `clients('P').origin` 的 Referer、落盘字节全等；三种未知取值（缺失／`null`／非有限）均 `stream=true`；阈值内与超阈值语义未回退。1066 行 `已实现` 在服务端义务段成立。36 seq 无新增缺口，9 行 `待依赖 @B06-M2` 属归属指针。
2. **模块化：PASS。** 新 import 全为导出符号、无深路径；四个模块的「移走即全灭」均可一句话答清；零新增 `extends`；零新增模块级可变状态（快照 `stateHolders: []`）；代码后缀 `>20000` 计数 0（`main.js` 19988 B）。
3. **禁止补丁套补丁：PASS。** 版本选择唯一 `source-selection.js:33`、生产唯一调用点 `service.js:158`；流式取件唯一 `http-get.js:103`；取件头唯一 `headers.js:5`，接缝唯一（wiring 注入 → domain 透传 → transfer 消费），r3 O-07 的「空接缝」已闭合；无覆写、旁路、兼容层或第二套准入。
4. **禁止给不存在的东西加判定：PASS（观察 O-05）。** 删除了「缺尺寸折算 0」的伪不变量；`headersOf` 现有真实生产者与两名消费者，不再是「以后可能」；未见不可达分支、未见无调用公开面（`concurrency` 有测试调用方，仅提示生产未接）。
5. **必须留下良好的修改空间：PASS（风险 O-01/O-02）。** 站点识别在 `naming.js` 一处、版本判定在 `source-selection.js` 一处、取件头组装在 `headers.js` 一处；改站点头或改选版各只动一处。风险是组合根仅余 12 B，以及 P 取件头规则在预览面有第二份书写。

**总判：PASS。** 本轮增量：B-01 闭合（1066 P／未知尺寸分支），Y/D 生产链与缺 Content-Length 修复未被回退，B-02（719）保持闭合。阻断 0 条；观察 9 条（O-01—O-09）不混入阻断数。

B06_M1_BUILD_REVIEW: PASS 36 / FAIL 0
