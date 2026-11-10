# B02 方案勘误（r1 一审整改）

- 性质：**勘误登记，不改方案**。`construction-plan.md` 与三卷候选（拼接哈希 `b5069e95`）是 r6 两审 PASS 冻结件，禁止编辑；本文件逐条登记「方案原表述 → 实际」的偏差，供后续批次引用方案时以本件为准。
- 来源：`artifacts/B02/code-first-review.md` FAIL r1（阻断 1：乙义务缺生产调用链＋报告/方案声明不实）。
- 证据口径：`grep -rln` 对 `src/server` 全量实测（2026-11-09，r1 整改时点）；fill.json 状态分布见 `construction-report.md` §10。
- **r2 更正（2026-11-09，`code-first-review-r2.md` §8）**：本件引言与 #1/#2/#6 三行的 import 实测有误——`grep -rln` 口径漏了同级相对路径。符号级更正后：failure.js 有 6 个生产 import 方、network-health.js 有 1 个；priority/registry/availability/metadata 四模块仍为 0。原表述与更正后全文及证据命令见 `code-fix-report-r2.md` §1，以该件为准。

## 1. 卷一 §1.1 模块表「调用方」列（6 行整体不实＋1 行路径描述不实）

实测基准：import 级 `grep -rn "import … from '<相对路径><模块>.js'" src/server --include=*.js`（覆盖 `./x`、`../x`、`../../x` 全部相对层级，2026-11-09 r2 复测）；排除自身文件后，**priority / registry / availability / metadata 四模块生产 import 为 0**（唯一命中均为注释引用，已逐条核实非 import）；**failure.js 6 个 import 方、network-health.js 1 个**（符号级分述见 #2/#6）。

| # | 方案位置 | 原表述（「调用方」列） | 实际 | 证据 |
|---|---|---|---|---|
| 1 | 卷一 §1.1 `platform/priority.js` 行 | 「adapters、works/metadata、refresh」 | **0 生产 import**。metadata 的 `createMetadata({priority})` 形参存在但自身无生产调用链；adapters 与 refresh 均不 import priority（r2 复测：`grep -rn "import .*priority\.js" src/server` → 0 命中）。生产消费面在承接批（设置入口 B10 seq 514—516/84；正式下载选源 B06 seq 71） | `grep -rn "import [^;]*from '[^']*priority\.js'" src/server --include=*.js` → 0 命中；fill.json seq 76 三列登记 |
| 2 | 卷一 §1.1 `platform/failure.js` 行 | 「priority.js、works/availability」 | **有 6 个生产 import 方**（r2 符号级复测），但按符号分层：`outcomeFromResponse` 有生产消费方（danbooru.js:6/13、pixiv.js:12/23、registry.js:13/86/103/108、yandere.js:9、network-health.js:12）；`isConfirmedDeletion`/`classifyOutcome` 的唯一 import 方 works/availability.js 自身无调用链、`previewFallbackPermitted` 无生产调用方（仅测试消费）——分类谓词的生产触发面在承接批（B06 seq 71）。r1 原结论「0 生产 import」系 grep 口径漏同级相对路径所致，作废 | `grep -rn "from '\.\./failure\.js'\|from '\./failure\.js'" src/server --include=*.js` → 6 行 import（danbooru:6、pixiv:12、registry:13、yandere:9、network-health:12、availability:8）；fill.json seq 595/598 三列登记 |
| 3 | 卷一 §1.1 `adapters/registry.js` 行 | 「accounts/login、refresh、works/backfill」 | **0 生产 import**。三者均不消费 registry；适配器客户端由 `main.js` `platformClient` 按 `source_adapter.target_domain` 直接构造注入（不经 registry）。registry 的生产消费面（实例登记入口）在 B10（seq 84/534） | `grep -rln "adapters/registry" src/server` → 0 命中；main.js import 清单无 registry；fill.json seq 88 三列登记 |
| 4 | 卷一 §1.1 `works/availability.js` 行 | 「priority/failure 消费方、refresh」 | **0 生产 import**。refresh 不消费 availability（refresh 失败分支走池冷却与同轮重试，不置 work_source.status）。置失效触发的生产消费面在承接批（B06 seq 71 来源确认删除） | `grep -rln "works/availability" src/server` → 仅 failure.js 注释命中；fill.json seq 608（部分）与 595 三列登记 |
| 5 | 卷一 §1.1 `works/metadata.js` 行 | 「refresh（再访问时机）」 | **0 生产 import**。refresh 成功分支写缓存＋`fetchIllustRecords`→backfill，不调用 metadata。metadata 写路径的触发面（正常抓取再访问）在 B04、展示取用在 B05（seq 6/4） | `grep -rln "works/metadata" src/server` → 0 命中；fill.json seq 604/609/611/613 三列登记 |
| 6 | 卷一 §1.1 `network-health.js` 行 | 「adapters、refresh」 | **有 1 个生产 import 方**：port-pool.js:30 `import { isLineFault } from './network-health.js'`（消费点 port-pool.js:232/280 换口判定）——1094 的「健康判定/故障分类」两件分类链成立；「线路验证与切换」「失败安全回退」两件无生产调用链（isLineFault/pickHealthyLine 的验证切换面仅测试消费），生产接线在承接批（B06 下载重试/任务恢复）。r1 原结论「0 生产 import、port-pool 用内部谓词不 import 本模块」反事实，作废 | `grep -rn "from '\./network-health\.js'\|from '\.\./network-health\.js'" src/server --include=*.js` → port-pool.js:30 一行；fill.json seq 1094 三列登记（r2 补） |
| 7 | 卷一 §1.1 `adapters/{pixiv,danbooru,yandere,konachan}.js` 行 | 「registry 消费方：refresh、backfill」 | **链路成立、路径不实**：P/Y/D 适配器确有生产链，但经 `main.js` platformClient 直连构造注入 refresh/backfill/recordFetcher，**不经 registry**；konachan.js 无生产调用方（K 未验收不进调度，与其规则语义一致，非缺口） | main.js import 清单（adapters/pixiv、danbooru、yandere 三行，无 konachan、无 registry） |

其余行核对无误：port-pool（refresh 经 pool.run 消费＋main.js import）、limits（port-pool/adapters/refresh import）、cache-governor（main.js import）、refresh（main.js import）、admission（works/backfill.js import→main.js）、backfill（main.js import）、sessions/repository/login/connection-state/routes（main.js import）均有生产调用链。

## 2. 卷三 §9.3「出口」计数声明不实

| 项 | 原表述 | 实际 |
|---|---|---|
| 8 | 「75 条状态齐备（**56 已实现**附 `文件:行`/用例名、14 移交 B05-03 按 §7 填写、5 不涉及证据不变…）」 | 56 本批实现/接缝中，**9 条乙支（76/88/595/598/604/609/610/611/613）无生产调用链**——按判定分支 D 只能「未实现」＋跨批引用三列登记（待依赖 (b)「本批已有可运行交付（有生产调用链）」不成立）；另 7 条（65/603/608/1036/1090/1091/1094）部分缺链（甲支缺席可证已验，乙支缺口随承接批）。r1 实数：**已实现 47（含 7 条部分缺链，见附注）＋未实现/三列登记 9＋移交 14＋不涉及 5＝75**；fill.json 状态分布 70 未实现＋5 不涉及（fill.json 为方案期记账，施工回填随收口进行，见 §9.3 自述「fill.json 回填（内容层）→ 一审」） | 
| — | 同句「595/598/610/611/613 的 P 侧证据按 §11 行 13 六断言出具」 | 该句的证据形态仍成立（行 13 断言 49/49 PASS），但其证明对象是**事实层判定逻辑**，不构成生产调用链；该 5 条仍按第 8 项口径登记为未实现/三列登记 |

可复算命令（r1 时点）：

```bash
node -e "const f=require('./artifacts/B02/fill.json');const k=Object.keys(f.rows);
const N=k.filter(x=>(f.rows[x].ev||'').includes('r1 一审整改（2026-11-09）判定分支 D（乙）')).length;
const MV=k.filter(x=>((f.rows[x].loc||'')+(f.rows[x].ev||'')).includes('B05-03')).length;
const NI=k.filter(x=>f.rows[x].status==='不涉及').length;
console.log('N=',N,'移交=',MV,'不涉及=',NI,'M=',75-N-MV-NI);"
# → N= 9 移交= 14 不涉及= 5 M= 47
```

## 3. 卷三 §7 接缝表缺两处登记（一审观察 4；按原表「方向｜内容｜现状」三列补齐）

| # | 方案位置 | 缺失内容 | 补登记 |
|---|---|---|---|
| 9 | 卷三 §7 接缝表 | **metadata 写路径触发面（604/609/613）**未登记——§7 仅有「标签展示位（612→1040）」一行，未覆盖「标签/元数据**写入**由谁触发」 | B02 → B04＋B05：`works/metadata.js`（applyVisit/applyTagsFromVisit，本批已交付）的写路径触发＝**正常抓取再访问时机**，由 B04 抓取轮次提供（依赖点原文条款＝seq 604 plan (5)「更新只发生于正常抓取再次访问的时机」）；标签展示取用面＝B05 seq 6（G-CAND-06「不取消作品既有标签展示、标签抓取与更新…Y＞D＞P只保留该来源有效标签」）、seq 4（G-CAND-04 款6「仍遵守GM-310/311…不合并其他来源标签」）。跨批引用三列：源 seq 604/609/613｜目标 seq 6、4（B05；触发面 B04）｜最终验收证据所在批 B05。现状：本批不实现（无生产调用链），已落 fill.json 三列登记 |
| 10 | 卷三 §7 接缝表 | **availability 消费面（595/608 正向触发）**未登记——§7 B02→B06 行只载「下载只调 port-pool 分配/释放」，未覆盖「来源确认删除→置失效→换源」的触发与选源消费 | B02 → B06：`works/availability.js`（confirmSourceDeletion 唯一置失效入口）与 `priority.js`（pick 换源选源）的正向触发＝**正式原图下载按图片来源优先级 P>Y>D 及其可用性/永久失效判定执行**（依赖点原文条款＝G-CAND-77 seq 71「…若P仅暂时不可访问，正式下载等待P恢复与合法重试……只有P经可靠确认永久下架/删除，才可按现行较低有效来源继续」，B06）。跨批引用三列：源 seq 595/598/608｜目标 seq 71（B06）｜最终验收证据所在批 B06。现状：本批不实现（无生产调用链），已落 fill.json 三列登记 |

## 4. 勘误效力

- 后续批次引用三卷方案时，涉及上表 10 项以本件为准；其余条款不受影响。
- fill.json 的 9 行三列登记（r1）与 §7 本补登记同源同口径；若后续审核发现登记落点需调整，以审核轮次的新登记为准，不回改本件。
