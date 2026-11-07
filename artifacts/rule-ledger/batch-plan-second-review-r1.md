# 分批计划 · 二审 R1 报告

- 审核对象：`23ef7778bcb8772820312cbb5fd22b993a9ddd7d`（工作区干净）
- 审核席位：二审（Codex，单一只读会话，`yande-pixiv 只读审核`）
- 判据：需求包原件 + 独立重算；不采信一审报告与校验器输出
- 结论：**SECOND_REVIEW_FAIL**，1 阻断 / 3 建议
- 耗时：772,159 ms

## 阻断项

### SR-B01［P1］B12 出口条件把撤销项当正向验收

`ledger/BATCH_PLAN.md:191` 要求「PF 121 条功能在真实 UI 上可复现」。独立解压原件后 `PF_CURRENT.json` 的 `status` 实为：

| status | 条数 | 含义 |
|---|---:|---|
| LOCKED | 96 | 保留并需实现 |
| REMOVED | 15 | **已撤销**（如 PF-018、PF-019、PF-033/034） |
| NO_GRILL | 10 | 未裁决 |

以「可复现」验收 REMOVED 项，等于要求撤销的功能重新出现，漏验撤销要求。第 61、96 行的「全体 LOCKED」表述同步失真。
一审两轮均未识别，故一审 PASS 结论不成立。

## 建议项

| 编号 | 问题 |
|---|---|
| SR-N01 | R1 FR-S04 / R2 N2 未完全整改：`BATCH_SUMMARY.json` 的 B10 scope 与导出器第 52、93 行仍错误描述 UI 38 条归属机制（实际 矩阵 5 / ref 32 / 待决 1）；逐条 JSON/CSV 正确 |
| SR-N02 | 「266 种开头」未注明统计口径（应为短标题前 14 字符） |
| SR-N03 | 跨批引用宜登记源 seq、目标 seq 与最终验收证据所在批 |

## 证据（审核方自述）

- 自写独立核验脚本 `D:\tmp\r275-second-review-q0ggpp94\independent_review.py`：24 个 json 哈希一致；1120 条无重漏、身份与 CSV 对齐；545 条 G 覆盖矩阵全部 536 行；19 册不跨批；36 条主题归属合理；13 批合计 1120、33 条依赖无环
- 自写复跑脚本 `replay_readonly.py`：temp 副本执行两条 node 命令，三份产物逐字节一致，末行 `PASS V1–V7`；CSV SHA-256 `8d8629f2…9a50`
- B00 未决保留；M05 二级索引确为重叠检索标签（不支持拆批）
- 仓库未修改、未提交，未读作废 tag

## 本报告对应的整改

1. §3 PF/FS 行改为按 `status`/`decision` 分布描述；§2 B12 条目去掉「全体 LOCKED」暗示；
2. §6 出口条件第 190 行起改为按 status 分流：LOCKED 验实现、REMOVED 验不存在、NO_GRILL 保持未决、FS 按各自 decision；
3. 导出器 B10/B12 scope 与第 93 行注释修正，复跑 SUMMARY；
4. 「266 种」补「前 14 个字符」口径；
5. 跨批引用条款增加「源 seq｜目标 seq｜验收证据所在批」三列登记格式。
