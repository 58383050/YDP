B04_REMEDIATION_R2_DONE

# B04 规则对照表 一审 r2 阻断整改（SR2-B01）

- 仓库：`D:\program files\tools\codeg-YDP`；HEAD = `dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`（整改前 `git rev-parse HEAD` 与整改后一致，未做任何 git 写操作）。
- 整改对象：`artifacts/B04/fill.json` 三处 + 由工具机械重导出的 `artifacts/B04/rule-table.md`。
- 整改前对象哈希（与一审 r2 报告 §一 所列一致，整改前本会话 `sha256sum` 复算）：

```
bde199181de05ea7737823c7613ee829eb976d6832fe3415987866a0a43403de  artifacts/B04/fill.json
d4e1d9747c771e0656a63913d4f71d7106eb350cd71ee87d78206c5e1b271418  artifacts/B04/rule-table.md
```

---

## 一、SR2-B01 改前自证（先对账，后动手）

派单要求「改前先自证」。下列三条为本会话实读原文，未采用任何二手转述：

1. `ledger/rules.jsonl` seq 90 → `file=G_CURRENT_EFFECTIVE_CLEAN.json`、`id=G-CAND-96`、`topic=R09-FRESH-01 Pixiv启动查新：先显示缓存，后台逐账号核验最新作品`、rule 首句「每次Grill-me正常启动时，立即从现有有效缓存展示…」；全文无端口、节点、IP 分配语义。→ **seq 90 不是端口池域**，原写法指错。
2. `ledger/rules.jsonl` seq 92 → `id=G-CAND-98`、`topic=R09-PORT-01 Pixiv元数据/封面/高清预览/正式原图统一8口，失败最多4备用口`、`choice=DIRECT`；rule 正文明写「端口必须经过实际监听、有效Cookie、目标资源访问授权、出口健康、**独立IP/账号隔离**及当前冷却状态核验」。
3. `ledger/rules.jsonl` seq 1083 → `file=DOMAIN_LOCKED.json`、`index=18`、`id=R09-PORT-01`、`decision_ref=G-CAND-98`、`status=LOCKED`；rule 与 seq 92 逐字相同 → 同一规则的 DOMAIN 双重登记。
4. `artifacts/B02/fill.json`（只读）`rows["92"].loc`：「…将来落 B02/M03 Pixiv 端口池选择器：8 口候选池、六项资格核验、备用口切换与冷却/隔离判定为**唯一权威实现**；与 seq 1083 逐字相同双重登记同指该处…」；`rows["1083"].loc`：「与 seq 92 同一处将来实现：B02/M03 Pixiv 端口池选择器…」。→ B02 账本自认 seq 92（+1083）为该域唯一权威，B02 端口簇为 92/93/1083/1084，不含 90。

结论：SR2-B01 成立，正确指向为 **B02 seq 92（G-CAND-98 / R09-PORT-01，DOMAIN 登记 seq 1083）**。

## 二、三处改动（位置｜原值｜新值｜依据）

| # | 位置 | 原值 | 新值 | 原件/账本依据 |
|---|---|---|---|---|
| 1 | `fill.json` `rows["239"].loc`（原 L384） | 「…校核（分配器唯一实现与 **B02 seq 90 端口池域**同一事实，本批只验约束）」 | 「…校核（分配器唯一实现与 **B02 seq 92 端口池域（G-CAND-98/R09-PORT-01，DOMAIN 登记 seq 1083）**同一事实，本批只验约束）」 | rules.jsonl seq 92 域义；seq 1083 DOMAIN 双重登记；B02 `rows["92"].loc` 自认唯一权威 |
| 2 | `fill.json` `rows["239"].ev`（原 L386） | 「…权威实现归 **B02 seq 90（端口池）域（AGENTS.md §3 单一权威实现）**，本行只验约束与冲突证据」 | 「…权威实现归 **B02 seq 92（端口池）域（G-CAND-98/R09-PORT-01，DOMAIN 登记 seq 1083；AGENTS.md §3 单一权威实现）**，本行只验约束与冲突证据」 | 同上；主指针 `G_CURRENT_EFFECTIVE_CLEAN.json:1528（index=239）choice=USER_LATER_EXPLICIT` 一字未动 |
| 3 | `fill.json` `notes[11]`（原 L2222） | 「…权威实现归 **B02 seq 90** 端口池域（AGENTS.md §3），本行只验约束与冲突证据，不建第二套分配实现。」 | 「…权威实现归 **B02 seq 92（G-CAND-98/R09-PORT-01）** 端口池域（AGENTS.md §3），本行只验约束与冲突证据，不建第二套分配实现。」 | 同上；保持「单一权威实现互指 1 行」结构与其余文字 |

改动手法：`Edit` 定点替换（该文件手工缩进，未用 `json.dump` 整体重写）；改后 `python -c "import json;json.load(...)"` 通过。

`rule-table.md` 由 `node tools/export-batch-table.mjs B04` 机械重导出，未手改；表内 seq 239 行的「实现位置」「证据」两格与表尾 `notes[11]` 条目随源同步，其余行逐字未变。

## 三、改动边界复核

- 行数：`rows` 315 → 315；`notes` 19 → 19。
- `rows` 键集合与顺序前后一致；id 集合前后一致；`status` 集合 = {`未实现`}（315 行全「未实现」）。
- 语义级差异比对（改前副本 vs 改后）：变化行仅 `["239"]`，变化 notes 索引仅 `[11]`；顶层其余键（`batch`）相等。
- 文本级 diff：仅 3 行替换（3 删 3 增），无其他字节变化。
- `rows["239"].plan`、`status`、`id`、ev 主指针均未改动；未新增/删除任何行。

## 四、三支命令末行（原文）

```
PASS BATCH-TABLE B04
PASS SCHEDULE（55 项 / 1120 条）
PASS V1–V7
```

- `node tools/verify-batch-table.mjs B04`：T1—T7 全 PASS，统计「未实现 315」。
- `node tools/verify-schedule.mjs`：S1—S5 全 PASS（55 项 / 1120 条）。
- `node tools/verify-batch-plan.mjs`：记录 1120｜批次 13｜判断性归属 64，末行 `PASS V1–V7`。

## 五、四行交付

1. `artifacts/B04/fill.json` — `603c7d1c06cdc92d18d05a3aec9b97d66aabdb976ff754a7f1710eb60e5cd151`
2. `artifacts/B04/rule-table.md` — `5dc3cf6fd1266d810e50d707c915748907fca48370e00330215d6d956620b20d`
3. 三支校验：`PASS BATCH-TABLE B04` / `PASS SCHEDULE（55 项 / 1120 条）` / `PASS V1–V7`
4. HEAD 未动：`dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`（整改前后同值，无 git 写操作）

## 六、硬约束遵守

- 只改：`fill.json` 上述三处、机械重导出的 `rule-table.md`、新增本报告。未改 `ledger/`、`src/`、`tests/`、`artifacts/B03/`、B02 任何文件、各审核报告、`rule-table-remediation-r1.md`。
- 未新增/删除行、未改 status、未改 id、未改 ev 主指针、未改 plan。
- 未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`05_规则效力证据_非工程施工指令`、`01_唯一授权代码基底`；未做 git 写操作。
- 未处理一审 r2 的 N-01—N-06 非阻断项（派单明确「不做其他改动」）。

## 七、五项判据自证（逐项一行）

1. **功能完整**：本批 315 行 = B04 归属 315 个 seq，行数、seq 序、id 集合、原文列在整改前后完全不变（verify T1—T6 PASS，SCHEDULE 1120 条不漏不多），仅改「唯一权威指认」三处文字，未增删一行、未动任何 status。
2. **模块化**：本次为零代码改动（`src/`、`tests/` 未触碰），仅修正账层指认；改正后的指认把「分配约束校核（B04）」与「端口池唯一权威实现（B02）」职责边界写清，方向仍是单向引用。
3. **禁止补丁套补丁**：改法是把同一事实的三处错指一次性回源改正到 seq 92，不新增任何解释层、旁注链或新文件承载规则；改正后三处互指同一权威，`rule-table.md` 由工具重导出一致。
4. **禁止给不存在的东西加判定、校验**：未新增校验机制、未放无调用方公开面、未写回退分支；只替换既有字段内的指认文字，B04 代码仍不存在，loc 仍写「—（无代码；将来落 …）」。
5. **必须留下良好的修改空间**：SR2-B01 的根因（同一事实三处重复表示）已按「同错同改」收敛为一致指向，未把错误扩散到别行；未借机改动非阻断项（N-01—N-06 保持原样，避免一处小改牵动多行）。
