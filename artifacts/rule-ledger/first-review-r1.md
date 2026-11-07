# 规则账 一审 R1（独立只读）

- 审核者：WB国际2 DS 一审审核（独立会话，未复用主控/作者会话）
- 候选：HEAD `08d4a3677032512e48439dbc438a8cf29f2f2c1d`（`ledger/rules.jsonl` 2,070,748 B `acbc8c0b9922af98d954db5dec63333f172974f3f713307868e5f45b85bc65c8`）
- 结论：**FIRST_REVIEW_FAIL**
- 耗时：354,433 ms

## 阻断项

**FR-01｜PF_CURRENT.json 121 条 + FS_CURRENT_EFFECTIVE.json 41 条「原文」为空，原件实质内容零入账**
- 位置：`ledger/rules.jsonl` 第 829–949 行（PF，seq 829–949）、第 950–990 行（FS，seq 950–990）。
- 原文片段（账本 L829）：`{"seq":829,"file":"PF_CURRENT.json","index":1,"id":"PF-001","choice":null,"topic":null,"rule":null,"ruleText":"",...}`
- 对应原件（`02_…/PF_CURRENT.json#1`）：`{"id":"PF-001","feature":"已核验跨站画师身份统一归档","status":"LOCKED","refs":"Q1/Q2/Q3/Q74","note":"严格证据，人工绑定优先；旧同名捷径不生效"}`
- 对应原件（`FS_CURRENT_EFFECTIVE.json#1`）：`{"id":"FS002","name":"瀑布流、等高不等宽图片卡片","decision":"业务能力已Locked保留或修改","links":"Q199/Q200/Q319/Q323等"}`
- 为什么算阻断：账本要求「规则ID ｜ 原件文件 ｜ 原文 …」，原文逐字；这 162 行（占 1108 条的 14.7%）原文为 `""`，`feature/note/decision/name/refs/status` 全部未落账。导出器 `ruleOf()` 只认 `rule/effective_requirement/requirement/text/content`，未覆盖 `feature/note/decision`。

**FR-02｜RULE_PRECEDENCE_G557.json 12 行是空壳，原件的效力裁决内容 0 字符入账**
- 位置：`ledger/rules.jsonl` 第 1109–1120 行（seq 1109–1120）。
- 原文片段（账本 L1109）：`{"seq":1109,"file":"RULE_PRECEDENCE_G557.json","index":1,"id":null,"choice":null,"topic":null,"rule":null,"ruleText":""}`
- 原件实有内容（1,787 字符）：`policy`、`fully_invalid_G_not_in_active_set`（13 个编号，含 `G-CAND-19`）、`partially_effective_examples`（6 条）、`non_G_sources`（21 个文件）、`unresolved_mismatch`、`implementation_state:"NOT_VERIFIED_NOT_PASSED"`。
- 为什么算阻断：导出器对该 dict 走 `Object.values()`，12 个键名被丢弃，12 行全空、`ruleSha256` 全为 `e3b0c442…`（空串哈希）。13 条「全失效 G」、6 条「部分有效」、21 个来源、效力政策在账本中完全不可见。

**FR-03｜README 的覆盖与计数声明与事实不符，且未声明 DO_NOT_REASK 被排除**
- 位置：`ledger/README.md`（「全部规则记录」「记录 1120 条（22 个文件）」「538 行」）。
- 事实：02 目录 **24** 个 json（无子目录、无 README、无其他非 json）；`summary.json.files` 23 项；`DO_NOT_REASK.json`（123 条）既未入账也未提及；验收矩阵实为 **537 行（含表头）/ 536 条**。

## 建议项

- **S-01**：UI_CHOICES 38 条原件无 `rule` 字段，仅有 `topic`；账本必须区分「原件无独立正文」与「导出漏字」。
- **S-02**：字段映射是未标注的 `[选择]`：DOMAIN 的 `title` 被回填进 `topic`，PF/FS 的 `feature/name` 未回填 → 181 行 `topic=null` 而原件有标题类字段。
- **S-03**：效力元数据未入账：10 条 G 带 `effectiveness/supersedes/preserves/…`，8 条 DOMAIN 带 `status/supersedes/decision_ref/detail_document/refs`；DOMAIN#20 的 `detail_document` 指向包外路径。
- **S-04**：291 条 `rule` 为数组，账本用 `\n` 拼接；jsonl 保留原数组，CSV 侧已不可还原结构。
- **S-05**：状态列全为「未核」，不属于四值；实现位置/证据全空——本账只到建账阶段。
- **S-06**：DO_NOT_REASK 内容上属「禁重问索引」，不作 1108 条入账**合理**；但其 326 个 ref 中 16 个在 02 无法解析（`G-CAND-13/19/68`、`G42/49/52`、`GM-094/098/186/187/283/297/322`，其中 `G-CAND-19` 属 G557 已判全失效），应另立禁重问账。
- **S-07**：02 文本已是「裁决合并后文本」（66 处 `D0xx` 引用），账本未声明，易造成溯源误判。
- **S-08**：派发前提写「22 个 json」，实测 24 个。

**裁决层边界判定**：`06`（2 份）与 `09`（D001–D018 + README + 缺口）**应另立账目**，不属于逐条施工账。理由：条目形态无 G/GM 编号体系；其权威高于 02，施工时需可逐条核对的载体；D 裁决实质已并入 02 正文，不单独立账则无法区分「R274 原文」与「D 裁决改写」；`当前仍待核实的需求缺口.md` 的 E1-D012-01/02/03 属明确未决项，必须有独立载体。

## 证据

- 审核身份：`custom:workbuddy-intl2 / deepseek-v4.1-flash`，独立会话；派发 nonce `e5254500-f9bd-4a17-b639-ee380661176f`。
- HEAD `08d4a367…`，审核前后 `git status --porcelain` 为空（未修改仓库）。
- 包哈希：`_intake/R275_D018_package.zip` 1,037,045 B `7015faa2e05bcfa9e81d1739eb7e4615b8b870d8b2277df4334464b04b0558ec`。
- 解压一致性：zip 条目 102；自解压 102；主控副本 102；`only_in_zip=0`、`only_in_master=0`、`identical=102`、`differing=0`；`SHA256SUMS.json` 101/101 通过。
- 独立重导（自写 `verify.py`，未调用导出器）：全 24 文件 1243 条 → 去 `DO_NOT_REASK` 123 = 1120 → 去 `RULE_PRECEDENCE` 12 = 1108；与非 G 索引 572 条、验收矩阵 536 条的编号集合互差集为空。
- 逐字比对：1108 行 `ruleText` **0 处不等**；`ruleSha256` 1120 行自洽；`choice` 0 处不一致。
- `summary.json` 四数（1120/1099/9/12）全部验证通过；不符项在 README。
- 临时文件位于 `D:\tmp\fr-review-r275\`（`cmp_tree.py`/`struct.py`/`verify.py`/`detail.py`/`misc.py`/`sha2.py`/`cross.py`/`eff.py`/`hash.py`）；仓库未新增、未修改、未提交。

## 未核验（如实登记）

- 02 各文件与 R274 上一版之间的逐字差异（包内无 R274 原件）。
- DO_NOT_REASK 中 16 个无法解析 ref 的历史指向。
- G557 的 13 条「全失效 G」是否与 G 文件实际收录集合一致。
