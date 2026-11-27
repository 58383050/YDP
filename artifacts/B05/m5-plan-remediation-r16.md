# B05 M5 方案整改 r16（一审增量 r15 观察终局闸前必改两处）

- 对象：`artifacts/B05/m5-plan.md`。基线＝r15 后候选 **121418 B／667 行／SHA-256 `59e8fab34898ad88ff692aa0a94a43bd4962cebde14b5fd363b06ff9cc1c90eb`**（整文件）。
- 本轮极小改动：仅两处行内替换（M-1、M-2），不改任何其它节、断言或行号结构；控制字符 BEL=0（复算）。终态 `m5-plan.md` 整文件实测 **121643 B／667 行／SHA-256 `5dce1b68718c01db51f3dafe5116fcf1225322b72636417e9ec04d301f505ee1`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=121527 lines=666 sha256=eac0a4c7…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## 上一轮声明与候选不符（如实记录）

r15 整改说明（`m5-plan-remediation-r15.md` O1 段）声称已改 `:66-67` 排序键说明并给出 `:66-67` 落点，实测该轮候选 `:67` 仍为 `getLatestCompletedRound(artistId) -> { roundId, completedAt } | null  // 只取 status='completed'`（无排序键说明）——声明与候选不符。本轮补改（M-2）。

## M-1：`:55` base_order_keys 表述与新契约对齐

- **改前原文**：`//   orderKeys＝进入轮次时的权威全序（orderOf 注入），原样存 base_order_keys_json，供完成时 orderChanged。`
- **改后原文**：`//   orderKeys＝进入轮次时的权威全序（orderOf 注入），原样存 base_order_keys_json——仅作轮次审计事实，不参与 reordered 比较（比较输入见 completeRound 契约：完成前后两份 orderOf 实际全序）。`
- **落点**：`m5-plan.md:55`。矛盾消除——该行不再声称 base_order_keys 参与 orderChanged，与 `:88-89`（completeRound reordered 语义）、`:130-134`（orderChanged 输入契约）、`:228-229`（runPending 判定契约，base_order_keys 仅审计）单点一致；未另加第二份说明段、未新增字段。

## M-2：getLatestCompletedRound 完成序排序键钉定

- **改前原文**：`getLatestCompletedRound(artistId) -> { roundId, completedAt } | null  // 只取 status='completed'`
- **改后原文**：`getLatestCompletedRound(artistId) -> { roundId, completedAt } | null  // 只取 status='completed'；按 completedAt 最大取最新完成轮，同刻并列按 roundId 最大，保证重复调用同一结果`
- **落点**：`m5-plan.md:67`。本轮真实落到候选字节；只加签名行内说明——不引入新时间戳字段、不引入缓存、不改 `getLatestRound` 的建轮序口径（`:65-66` 保持「roundId 最大＝最近建轮」），与 §6 交错断言（先建轮后完成的 S1 被选中）一致。

## 交付自证

- 改后复算：BEL/其它控制字符＝0；整文件 121643 B／667 行／`5dce1b68…505ee1`（本报告末行同值）；正文 121527 B／666 行／`eac0a4c7…2112dc`（方案末行同值）。
- 除 `:55` 与 `:67` 两行行内替换外，未改动任何其它内容。

## 五项要求逐项表态（每项改法一句，不总括）

- **M-1**：②③④该行只改陈述方向为既有单一契约（base_order_keys 仅审计），无新字段、无第二份判定面；⑤消除同一事实两处矛盾表示，比较输入仍单点在 `completeRound` 契约。
- **M-2**：②③④排序键钉定写进既有签名行注释，复用既有 completedAt/roundId 持久事实，无缓存、无新载体、不改 `getLatestRound` 口径；⑤完成序取法一处钉定，与交错断言同源，无第二份表示。

REMEDIATION_R16: DONE bytes=121643 lines=667 sha256=5dce1b68718c01db51f3dafe5116fcf1225322b72636417e9ec04d301f505ee1
