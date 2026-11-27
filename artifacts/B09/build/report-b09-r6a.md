# B09 口径单 r6a

_占位：正文逐节追加_

## 0. 输入与判定位置（只读）

- 规则原文：`artifacts/B09/rules-522-526.txt`（G-CAND-543/544/545/546/547 逐字）。
- 恢复侧判定：`src/server/misc-search/repository.js:16-19` `awaitingWork` → `:112-115` `progressOf.canContinue` → `src/web/misc-search/page-restore.js:6` `canContinue === true`。
- 再查侧判定：`src/server/misc-search/advance-plan.js:17-22` `planQuery`，`query` 集合为 `:8` 的 `pending`/`failed`，另加 `:19` 指纹漂移分支。
- 状态全集：`repository.js:9` `pending`/`verified`/`no_match`/`conflict`/`failed`；`failed` 的原因值域见 `:18` 使用的 `file_missing`（`repository.js:10`）与 `:180-189` 的 `failureReason` 透传。

## 1. 口径表（G547 第 1／3 段：下次打开是否恢复）

引文一律逐字取自 `artifacts/B09/rules-522-526.txt`；原文未写的一律标「原文未覆盖」，不推断。

| 状态值 | G547 原文适用句（逐字引） | 是否算「未决待办」 | 是否应发下一次查询（G543／G544） | 依据 |
|---|---|---|---|---|
| `pending` | 第1段：「跨会话持久保存范围限制为“仍有待办判断或未完成处理”的图片：原创或画师身份尚未核实……以及已启动但尚未完成的搜图进度。」；第3段：「下次打开只恢复未决待办和未完任务」 | 是 | 是 | 第1段「已启动但尚未完成的搜图进度」＋第3段「继续查询时遵守G543顺序」；G543「默认搜索来源顺序为(1) Yande.re、(2) IQDB、(3) SauceNAO」 |
| `no_match` | 第1段：「……无匹配待人工判断……」；第3段：「无结果、多个候选、作者或出处证据不足……分别保留真实待处理原因……下次打开只恢复未决待办和未完任务」 | 是（待**判断**，非待**查**） | 否 | 第1段把「无匹配」归入「待办判断」；G544「三个来源均未得到充分证据……不冒充已完整查询或原创已确认」＝查询已穷尽，剩人工判断，无「未查询来源」可发 |
| `conflict` | 第1段：「……来源候选冲突……」；第3段：「多个候选、作者或出处证据不足……分别保留真实待处理原因」 | 是（待**判断**，非待**查**） | 否 | 同 `no_match`：冲突是已取得的候选证据之间的对立，G544 未给「冲突后再查一次」的义务 |
| `failed` ＋ `reason`＝限流／超时／未接入等（非 `file_missing`） | 第1段：「……被限流/网络失败待重试……」；第3段：「搜索服务限流、连接超时、尚未搜完等分别保留真实待处理原因……中断检查点。下次打开只恢复未决待办和未完任务」 | 是 | 是 | 第1段「待重试」＋第3段「中断检查点」；重试仍受 G543 顺序与 G544 停止条件约束 |
| `failed` ＋ `reason`＝`file_missing`（原图读不到） | 原文未覆盖 | 原文未覆盖 | 原文未覆盖 | G547 第1／3 段列举的未完成原因是限流、超时、尚未搜完、证据不足、冲突、无匹配；「文件不存在」不在列举内。第2段「不得为清除搜图历史而删除原始图片」只禁止删图，不判该行去留 |
| `verified` | 第2段：「已通过可靠来源核实且当前搜图任务处理完成、或用户明确完成复核的图片，在当前正在查看的结果页仍可展示真实状态和证据；关闭批次/会话后不额外保留其完整逐图结果」 | 否 | 否 | 第2段明确排除在跨会话保留之外；G544「该图片停止请求尚未查询的后续来源」 |

## 2. 两个区分

### 2.1 「要恢复」与「要再查」不是同一件事

| 状态 | 要恢复（下次打开出现在可继续列表） | 要再查（advance 对该图发查询） | 是否同一件事 |
|---|---|---|---|
| `pending` | 是 | 是 | 是 |
| `no_match` | 是（G547 第1段「无匹配待人工判断」） | 否（查询已穷尽，剩人工判断） | **否** |
| `conflict` | 是（第1段「来源候选冲突」） | 否（候选证据已取得，无「未查询来源」） | **否** |
| `failed`（限流／超时／未接入） | 是（第1段「被限流/网络失败待重试」） | 是（第1段「待重试」） | 是 |
| `failed`（`file_missing`） | 原文未覆盖 | 是（`advance-plan.js:8,20` 把 `failed` 整类算 query；`:18` 读不到时降为 `missing`） | **否**（且恢复侧原文未覆盖） |
| `verified` | 否（第2段排除跨会话保留） | 否（G544 停止后续来源） | 是 |

结论：两问只在 `pending`、可重试 `failed`、`verified` 三类上答案一致；`no_match`／`conflict` 是「要恢复但不要再查」，`failed(file_missing)` 是「再查侧算 query、恢复侧不算」。

### 2.2 两侧各自覆盖哪些状态、孤儿是谁

- `awaitingWork`（`repository.js:16-19`，即 `canContinue` 与 `page-restore.js:6` 的唯一来源）覆盖：`pending`；`failed` 且 `failureReason !== "file_missing"`。
- `planQuery`（`advance-plan.js:17-22`）覆盖：`currentSha256 === null` → `missing`（任意状态）；指纹漂移 → `query(reset:true)`（任意状态）；否则 `pending`／`failed`（含 `file_missing`）→ `query`；其余 → `skip`。

| 状态 | `awaitingWork`（恢复侧） | `planQuery`（再查侧） | 归属 |
|---|---|---|---|
| `pending` | 覆盖（算待办） | 覆盖（query） | 两侧都在 |
| `failed`（非 `file_missing`） | 覆盖（算待办） | 覆盖（query） | 两侧都在 |
| `failed`（`file_missing`） | 不覆盖 | 覆盖（query；读不到时 `:18` 转 `missing`） | 仅再查侧 |
| `no_match` | 不覆盖 | 不覆盖（skip） | **孤儿** |
| `conflict` | 不覆盖 | 不覆盖（skip） | **孤儿** |
| `verified` | 不覆盖 | 不覆盖（skip） | 两侧都不在，但 G547 第2段明确要求不跨会话保留，非孤儿 |

**孤儿＝`no_match` 与 `conflict`。** G547 第1段把「无匹配待人工判断」「来源候选冲突」明文列入持久保存范围，第3段明文「无结果、多个候选、作者或出处证据不足……分别保留真实待处理原因……下次打开只恢复未决待办和未完任务」；但这两类在 `awaitingWork` 里返回 false、在 `planQuery` 里返回 `skip`，因此两侧都不覆盖。

N3 实测症状与该类一一对应：`closeBatch`（`repository.js:193-205`）只删 `verified` 行，故 `remaining:2` 只能是 `no_match`／`conflict`（或 `file_missing`）；`batchKept:true` 说明批次被保留，但 `progressOf.canContinue=false`（`repository.js:112-115`）使 `page-restore.js:6` 取不到该批次，于是「保留下来了、却恢复不到」。

