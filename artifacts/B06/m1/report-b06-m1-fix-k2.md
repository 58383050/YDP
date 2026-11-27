# B06 M1 整改 r2-K2 报告（根因 3：前端输出归属 ＋ PLAYBOOK 条款）

## 1 方向判定（主控结论，照此施工）
- 既有权威：展示来源＝服务端 `display-source.js:12–21`（`displaySourceOf`＋`selectedRowOf`）；下载态＝`repository.js:131–151` 合成 `downloadState`。前端两组消费者：`external-links.js:18,23,31,40`＋`PreviewToolbar.vue:85`（来源行），`WaterfallCard.vue:36`（徽标）。
- 删除自检：前端谓词拿掉后，来源展示与三类外链仍可由服务端 `displaySource`＋`sources` 构造（用例 `726 移走徽标输入…`）。唯一边界情形见 §3。
- 结论 A：不再重复判定；只拆输出归属。

## 2 交付项
| # | 结论 | 证据 | 说明 |
|---|---|---|---|
| 1 | DONE | `src/web/waterfall/source-display.js:1–18`；`src/web/waterfall/download-badge.js:1–12` | 来源展示与下载徽标各一文件 |
| 2 | DONE | `waterfall-model.js` 已删除；`rg -n "waterfall-model" src/web tests tools` → 无输出（EXIT=1） | 旧模块无残留 |
| 3 | DONE | `source-display.js:8–11`；`rg -n "unavailable_confirmed" src/web` → 无输出（EXIT=1） | 前端不再判行有效性 |
| 4 | DONE | `WaterfallCard.vue:21–22,33,36`；`PreviewToolbar.vue:66,85`；`external-links.js:10,18,23,31,40` | 消费方全部改指 |
| 5 | DONE（红） | `artifacts/B06/review/B06-m1-build-second-r5.md` R4-2 FAIL：`waterfall-model.js:10,19,28` 同文件承载两输出 | 审核链既有红态 |
| 6 | DONE（绿） | `node --test "tests/unit/waterfall/*.test.js"` → `ℹ tests 120` / `ℹ pass 120` / `ℹ fail 0`（`k2-tests-unit.txt`） | 定向全绿 |
| 7 | DONE | `tests/unit/waterfall/726-badge-source-split.test.js` 用例 `726 徽标只读服务端 downloadState：跨站同内容共享结果直接呈现` | 徽标只读 `downloadState` |
| 8 | DONE | 同文件用例 `726 移走徽标输入：来源展示与三类外链仍各自可构造` | 移走徽标后四项输出等值 |
| 9 | DONE | `node --test` 四个 download 集成文件 → `ℹ tests 10` / `ℹ pass 10` / `ℹ fail 0`（`k2-tests-integration.txt`） | 徽标既有消费方回归 |
| 10 | DONE | `PLAYBOOK.md:215–231`；`git diff --stat PLAYBOOK.md` → `180 insertions(+), 18 deletions(-)`（删除均在插入区外，属本任务前工作树既有改动） | 纯插入 |
| 11 | DONE | `files_over_20000=0`（`k2-size.txt`） | 体积机检 |
| 12 | PARTIAL | probe 原始输出 `{"displaySource":"Y","rows":["Y:111:unavailable_confirmed","Y:222:available"],"serverPid":"222","frontPid":"111","frontLabel":"Y 111"}`（`k2-probe-duplicate.txt`） | 见 §3 |

## 3 删除自检
- 单行卡片：来源展示与三类外链不依赖徽标输入，§2-8 用例逐项等值通过。
- 同源多行：服务端只出平台字母 `displaySource`，`sources` 同时含失效旧行；前端取第一行得旧 PID 111，服务端 `sourcePidOf` 取可用行 222。复现命令：`node --test D:/tmp/b06-fix-k2/probe-duplicate-source.mjs` → 上表 #12 原始输出。
- 原件依据：GM-217（PF-067）展示真实来源与正确 ID；GM-060 原来源永久失效后按 P>Y>D 取可用来源；`display-source.js:16–21`「失效旧行不得再被取用」为服务端既有契约。
- 处置：未保留第二份谓词（守方向 A）。正确修法在出料侧——卡片携带已选行事实（`sourcePid`/`originUrl`/`siteOrigin`）或不出失效行；`src/server/**` 本单只读，登记为 B06 服务端出料缺口待办，不以前端复判回填。

## 4 结构证据
- 移走徽标问题：`rg -n "statusBadge" src` → 定义 `download-badge.js:8`；唯一生产消费 `WaterfallCard.vue:22,36`。移走后仅徽标输出失效。
- 移走来源展示问题：`rg -n "displaySourceRow|sourceIdDisplay" src` → 定义 `source-display.js:8,14`；消费 `external-links.js:10,18,23,31,40`、`PreviewToolbar.vue:66,85`、`WaterfallCard.vue:21,33`。移走后来源展示位＋三类外链同时失效，徽标不受影响。
- 原始输出：`artifacts/B06/m1/k2-rg-src.txt`。依赖方向：`external-links.js → source-display.js`；`WaterfallCard.vue → source-display.js ＋ download-badge.js`；两新文件无 import、无模块级状态。

## 5 PLAYBOOK 插条
- 位置：`PLAYBOOK.md:213`（`停派的只是…`）之后、`:233`（`---`）之前；正文 `:215–231`，与 `D:/tmp/playbook-patch-rootcause.md` 正文逐行一致。
- `git diff --stat PLAYBOOK.md` → `180 insertions(+), 18 deletions(-)`。18 条删除来自本任务前工作树既有改动（§7/§8/§13–15 等）；插入区 `:214–233` 无删除行（`git diff -U3` 该区只出现 `+` 行与两条锚点上下文）。存 `k2-playbook-proof.txt`。

## 6 未触及
- 未改 `src/server/**`：`src/server/waterfall/filter.js:6` 注释仍指旧路径 `waterfall-model.js#statusBadge`，属只读边界内的陈旧注释，登记观察、不阻断。
- 未改账目与既有审核报告；未跑 e2e/Playwright/`npm test`；无 git 写操作。

## 7 五项自证
- 功能完整：726 徽标、727 筛选与来源展示均有可运行用例；同源多行缺口如实登记，不称已实现。
- 模块化：两文件各归属一个问题，依赖单向，无新增全局状态，`files_over_20000=0`。
- 禁止补丁套补丁：删旧文件、消费方直接改指，无覆写、无旁路、无后置迁移。
- 禁止加判定：删除前端对上游不变量的重复校验；未新增无调用方公开面。
- 修改空间：来源与外链改一处全链生效；同一事实只在服务端出料一处。

B06_M1_FIX_K2: DONE 11 / PARTIAL 1
