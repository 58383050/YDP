# B06 M1 整改 I-3d 报告（crawl ↔ waterfall 域环归零）

判据 = 项目最高要求（五项，源 `AGENTS.md`「最高要求」）。本单只做域环整改，不改业务判定、不改账目。
跨批（B04／B05／B06）由主控授权。

## §1 判定表（边）

| 边 | 改前→改后 | 证据＝文件:行 | 一句话 |
|---|---|---|---|
| `crawl/task-routes.js → waterfall/prefs.js` | 依赖移除 | 改前 `task-routes.js:9` → 改后 `task-routes.js:9`（指 `platform/ui-pref-catalog.js`） | 偏好键表下沉共享层 |
| `waterfall/order.js → ./prefs.js` | 同域内改指 | `order.js:8` | 排序投影读同一键表 |
| `waterfall/prefs.js` 文件 | 删除（迁入 platform） | `platform/ui-pref-catalog.js:1` | 键表／值规范化唯一处 |
| `waterfall/domain.js → crawl/gates.js、crawl/ui-prefs.js` | 保留（单向） | `domain.js:8`、`domain.js:10` | 瀑布流消费抓取域导出面 |

消费方同批改指：`tests/integration/waterfall/prefs-restart.test.js:11`、`tests/unit/waterfall/668-display-source-authority.test.js:8`、`tests/unit/similarity/689-reordered-strict.test.js:10`。

## §2 环实测

脚本：`D:/tmp/b06-fix-i3d/scan-domains.mjs`（只读扫 `src/server` 的 import 边）。
命令：`node D:/tmp/b06-fix-i3d/scan-domains.mjs "D:/program files/tools/codeg-YDP"`

- 改前 `CYCLES 2`：`crawl->waterfall->crawl`、`waterfall->crawl->waterfall`，SCC `crawl,waterfall`。
- 改后 `CYCLES 0`：`crawl->waterfall` 边消失；仅余 `waterfall->crawl` 单向。

## §3 Gate

| 项 | 命令 | 末行／结果 |
|---|---|---|
| 定向 | 下载／瀑布／预览／相似 689／crawl task-routes | `tests 351 / pass 351 / fail 0` |
| 全量 | `node --test` | `tests 1630 / pass 1629 / fail 0 / skipped 1` |
| 校验器 | 四支 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1326` |
| 体积 | 12 后缀扫描 | `CODE_FILES=755 CODE_COUNT=0 MAX=19992` |

## §4 残留

| 项 | 结论 | 证据 | 去向 |
|---|---|---|---|
| web 注释仍写 `prefs.js` | 未改（`src/web` 未授权，无功能影响） | `src/web/shell/theme-state.js:3` | 后续授权批次 |
| `waterfall → crawl` 单向边 | 保留（非环；消费导出工厂） | `domain.js:8/10` | 不改 |

## §5 自证（第 2—5 项）

- 第 2 项：`crawl` 不再依赖 `waterfall`；键表只一处（platform），无 `extends`、无新增状态。
- 第 3 项：无兼容层／再导出；旧文件删除，五个消费方全部改指同一实现。
- 第 4 项：未新增公开面，无回退分支；`validatePrefValue` 键域仍由上游 `checkKey` 保证。
- 第 5 项：改动只涉一条边＋文件归位；键常量的单一表示未复制。

B06_M1_FIX_I3D: DONE 4 / PARTIAL 0
