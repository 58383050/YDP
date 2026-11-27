# B06 M1 整改 I-3c 报告（消除域级双向依赖）

判据 = 项目最高要求（五项，源 `AGENTS.md`「最高要求」）。本单只做域级依赖整形，不改业务判定。

## §1 判定表（边）

| 边 | 改前→改后 | 证据＝文件:行 | 一句话 |
|---|---|---|---|
| `waterfall/sort-key.js → download/page-key.js` | 依赖移除 | 前 `sort-key.js:7` → 后 `sort-key.js:7`（指 `platform/page-key.js`） | 页号秩共用纯函数下沉 |
| `waterfall/repository.js → download/page-key.js` | 依赖移除 | 前 `repository.js:11` → 后 `repository.js:11` | 页对齐改指中立层 |
| `preview/hd.js → download/page-key.js` | 依赖移除 | 前 `hd.js:8` → 后 `hd.js:8` | 高清选页改指中立层 |
| `download/card-resolver.js → waterfall/sort-key.js` | 保留（单向） | `card-resolver.js:7` | 下载消费展示来源规则 |
| 新权威 `src/server/platform/page-key.js` | 新增 | `platform/page-key.js:5`；用例 `tests/unit/download/711-page-key-authority.test.js:43` | 唯一解释处，零 import |

## §2 环实测

脚本：`D:/tmp/b06-fix-i3c/scan-domains.mjs`（只读，扫 `src/server` 的 import 边）。
命令：`node D:/tmp/b06-fix-i3c/scan-domains.mjs "D:/program files/tools/codeg-YDP"`

- 改前 `CYCLES 4`：`download->waterfall->download`（`waterfall/repository.js:11`）／`waterfall->download->waterfall`（`download/card-resolver.js:7`）／`crawl->waterfall->crawl`（`waterfall/domain.js:8`）／`waterfall->crawl->waterfall`（`crawl/task-routes.js:9`）。
- 改后 `CYCLES 2`：仅 `crawl↔waterfall` 同一对正反两条（`waterfall/domain.js:8`、`crawl/task-routes.js:9`）。
- `download／waterfall／preview` 三域之间 0 环：`after` 中只余同向边 `download->waterfall`（`card-resolver.js:7`）、`preview->waterfall`（`hd.js:11`）。

## §3 落层理由

`platform` 是 download／waterfall／preview 三域共同向下依赖的层；`pageIndexOf` 零依赖纯函数；挡掉 `waterfall→download`×2、`preview→download`×1。

## §4 Gate

| 项 | 命令 | 末行／结果 |
|---|---|---|
| 定向 | `node --test --test-concurrency=4 "tests/unit/download/**/*.test.js" "tests/unit/waterfall/**/*.test.js" "tests/unit/preview/**/*.test.js" "tests/integration/download/**/*.test.js" "tests/integration/waterfall/**/*.test.js" "tests/integration/preview/**/*.test.js"` | `tests 338 / pass 338 / fail 0` |
| 全量 | `node --test` | `tests 1630 / pass 1629 / fail 0 / skipped 1` |
| 唯一性 | `rg -n "\^p\(" src` | 仅 `src/server/platform/page-key.js:6` |
| 体积 | 12 后缀扫描（`Get-ChildItem src,tests -Recurse`） | `CODE_FILES=755 OVER=0 MAX=19992` |
| 校验器 | 四支 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B06`／`PASS ZERO-READER keys=1326` |

## §5 记录订正（I-3b 全量数字）

`node --test`（裸跑，默认 glob）实测即 §4 全量行；I-3b 记的 `1516/1515` 来自 `package.json` 的 `tests/unit+integration` 窄 glob，两者差在收录面，非笔误方向。已在 I-3b §2 行改为裸跑命令与 `1630/1629/0/1`。

## §6 残留／边界

| 项 | 结论 | 证据 | 去向 |
|---|---|---|---|
| `crawl ↔ waterfall` | PARTIAL：`crawl→waterfall` 唯一入口 `src/server/crawl/task-routes.js:9` 不在授权写域 | §2 改后 2 条 | 需授权 3 文件（`crawl/task-routes.js`、`tests/unit/similarity/689-reordered-strict.test.js`、`tests/integration/waterfall/prefs-restart.test.js`）；做法＝`waterfall/prefs.js` 并入 `platform/ui-prefs.js` |
| 跨批路径 | 无 | 改动只落授权 4 个 `src/server` 域＋`tests/unit/{download,waterfall}` | — |
| 账目／既有报告 | 未改；只订正 I-3b 该一行数字 | — | — |

B06_M1_FIX_I3C: DONE 4 / PARTIAL 1
