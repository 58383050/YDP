# B06 M1 账目二次对账报告（ledger3）

- 日期：2026-11-24
- 依据：`artifacts/B06/review/B06-m1-build-first-r8b.md`（712 `loc` 仍指 `service.js:150`，实际批量判定 `:184`）；本轮对 36 行全部锚点按当前源码重核。
- 写面：`artifacts/B06/m1/rows-b06-all.csv`、`artifacts/B06/fill.json`、本报告。产品代码、用例、审核报告、其他批次账目只读。
- 口径：锚点须落在该规则的权威语句；同语句内的列清单/条件/返回行按当前实际内容定位；注释、无关语句、他语句收尾不计成立。
- 结果：36 行中 **20 行成立未动，16 行校正（20 个锚点）**；fill 与 CSV 的 loc/status/depends/ev **0 mismatch**。

## 1 判定表

| seq | 原值→现值 | 该行代码片段 | 判定 |
|---|---|---|---|
| 708 | 原值＝现值 | `admission.js:19` `if (input.explicitClick !== true) ... explicit_click_required` | 成立 |
| 709 | 原值＝现值 | `admission.js:45` `workId: input.workId,`（单元只承载被点一作） | 成立 |
| 710 | 原值＝现值 | `service.js:80` `if (fileComplete(root, unit.targetRelPath)) return true;` | 成立 |
| 711 | `repository.js:29`→`:28` | `(artist_id, work_id, page_index, url, ext, target_rel_path, content_key,` | 校正 |
| 712 | `service.js:150`→`:184` | `if (Array.isArray(card.items)) ... 'batch_not_supported'` | 校正 |
| 713 | 原值＝现值 | `runner.js:18` `while (active < concurrency) {` | 成立 |
| 714 | `repository.js:87`→`:90` | `UPDATE ... status = 'pending' ... WHERE id = ? AND status = 'failed'` | 校正 |
| 715 | 原值＝现值 | `runner.js:56` `repo.resumeUnfinished(clock(), runEpoch);` | 成立 |
| 716 | 原值＝现值 | `writer.js:18` `export function writeOriginal({ root, relPath, bytes })` | 成立 |
| 717 | `panel.js:20`→`:28` | `return { expandable: true, running, history, badge };` | 校正 |
| 718 | `panel.js:23`→`:21`<br>`repository.js:127`→`:126` | `.filter((task) => task.status === 'completed' && task.run_epoch === runEpoch)`<br>`FROM download_task WHERE status = 'completed' ORDER BY completed_at, id` | 校正 |
| 719 | 原值＝现值 | `removal.js:20` `download.abortForArtist(artistId)` 接线 | 成立 |
| 720 | 原值＝现值 | `size-admission.js:13` `width < 1700 \|\| height < 770` | 成立 |
| 721 | 原值＝现值 | `service.js:60` `return stat.isFile() && stat.size > 0;` | 成立 |
| 722 | 原值＝现值 | `service.js:80` `fileComplete(...)`（无自动检测/修复分支） | 成立 |
| 723 | `repository.js:57`→`:62`<br>`service.js:166`→`:165` | `(artist_id = ? AND work_id = ? AND page_index = ?)`<br>`if (existing) return { ... reason: 'task_exists', task: existing };` | 校正 |
| 724 | `panel.js:20`→`:19` | `const running = tasks.filter((task) => isActiveStatus(task.status)).map(view);` | 校正 |
| 725 | 原值＝现值 | `runner.js:40` `recordFailure` 后经 `schedule` 自动 requeue | 成立 |
| 726 | 原值＝现值 | `service.js:86` `if (fileContentKey(...) === unit.contentKey) return true;` | 成立 |
| 727 | 原值＝现值 | `routes.js:4` 路由集仅 request/panel/history，无单图忽略入口 | 成立 |
| 728 | `repository.js:57`→`:63` | `OR (? IS NOT NULL AND content_key = ?)` | 校正 |
| 729 | 原值＝现值 | `runner.js:56` `repo.resumeUnfinished(clock(), runEpoch);` | 成立 |
| 730 | 原值＝现值 | `writer.js:18` `writeOriginal` 整份 `writeFileSync(abs, bytes)` | 成立 |
| 731 | `repository.js:84`→`:83` | `UPDATE ... status = 'failed', attempts = attempts + 1 ...`（failed 属 ACTIVE） | 校正 |
| 732 | 原值＝现值 | `service.js:176` `return { created: true, task };`（请求同步返回） | 成立 |
| 733 | `repository.js:127`→`:126` | `FROM download_task WHERE status = 'completed' ORDER BY completed_at, id` | 校正 |
| 734 | `repository.js:54`→`:53` | `... status = 'pending' ORDER BY id LIMIT 1` | 校正 |
| 735 | 原值＝现值 | `service.js:84` `if (file.contentKey != null && file.contentKey !== unit.contentKey) continue;` | 成立 |
| 736 | `waterfall/repository.js:124`→`:151`<br>`:58`→`:60` | `downloadState: downloadStateOf(statusFile ?? null),`<br>`return parsedWork.startsWith('D_') ? parsedWork.slice(2) : parsedWork;` | 校正 |
| 737 | 原值＝现值 | `routes.js:4` 无 pause/cancel 路由；`runner.js:56` 重启 resume | 成立 |
| 738 | 原值＝现值 | `presence.js:23` `isFile(fsOps, path.join(root, f.rel_path))` 判缺失 | 成立 |
| 739 | `repository.js:117`→`:116`<br>`panel.js:23`→`:21` | `SET status = 'pending', run_epoch = ?, updated_at = ?`<br>`.filter((task) => ... completed && task.run_epoch === runEpoch)` | 校正 |
| 1030 | `service.js:163`→`:162` | `targetRelPath: withExtension(unit.targetRelPath, version.ext),` | 校正 |
| 1031 | `repository.js:87`→`:90` | `UPDATE ... status = 'pending' ... WHERE id = ? AND status = 'failed'` | 校正 |
| 1066 | `service.js:152`→`:151` | `const version = selectDownloadVersion({` | 校正 |
| 1070 | 原值＝现值 | `repository.js:117` `WHERE status IN ${ACTIVE}`（仅恢复在办） | 成立 |

## 2 fill 同步

- `rows` 36 键；与 CSV 逐字段比对 `loc`／`status`／`depends`／`ev`，结果 `SYNC OK 36`（0 mismatch）。
- 状态计数不变：**已实现 28 / 待依赖 8**；`depends` 全为 `["@B06-M2"]`（708、717、718、724、732、733、738、739）。
- `notes` 已更新为本轮事实；`plan` 保留历次记录层对账表述，不改产品结构。

## 3 校验器末行

```text
PASS BATCH-TABLE B06
```

命令：`node tools/verify-batch-table.mjs B06`（只跑一次；末行原文如上）。

## 4 边界与五项

- 功能完整：36 行全覆盖，逐行给原值→现值与该行代码片段；未丢 seq。本单不改代码，测试证据仍为各行 `test` 列用例名。
- 模块化／禁止补丁套补丁／禁止给不存在的东西加判定：纯记录层单一表示；仅把锚点校正到当前唯一实现，未新增模块、公开面、校验器或分支。
- 修改空间：CSV 每行独立，fill 与 CSV 同源同步；报告只记录本轮对照。
- 边界：未跑 `node --test`、构建、e2e、`npm test`；未做 git 写操作；未使用计划/待办工具。

B06_M1_LEDGER3: DONE 28 / PARTIAL 8
