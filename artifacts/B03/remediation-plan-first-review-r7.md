# B03 整改方案一审 r7（对应二审 r3 三项：R3-01、R3-02、FR-N01）

审核日期：2026-11-05。审核身份：独立只读一审第 7 轮（非 GPT 席）。本轮只审核作者针对二审 r3 三项的修订，并回归上一轮我判 PASS 的项。只读工程；未改任何已有文件；未跑 npm install；未触碰 `.data/`；未读旧工程、tag `pre-redo-2026-11-03`。唯一写入为本报告（UTF-8 无 BOM）；沙箱写入仅发生在 `$env:TEMP`（`D:\tmp\g0-r7-*`），不在工程内。

## 一、三对象哈希重算

`[Console]::OutputEncoding=[System.Text.Encoding]::UTF8` 后以 `[IO.File]::ReadAllBytes` + SHA256 绑定：

| 对象 | 字节数 B | SHA256 | 行数 | 与派单 |
|---|---:|---|---:|---|
| R＝artifacts/B03/remediation-plan-r3.md | 121540 | 12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C | 944（LF=944、CRLF=0、无 BOM） | 一致 |
| C＝artifacts/B03/construction-plan.md | 59964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | — | 未改，一致 |
| F＝artifacts/B03/fill.json | 194675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | — | 未改，一致 |

对象绑定未触发 BLOCKED。

## 二、总裁定

**DECISION: FIRST_REVIEW_PASS。** 二审 r3 的两个阻断（R3-01、R3-02）均已在方案正文内收口并有本轮独立实测；FR-N01 的 21 项落点全部核对命中。上一轮我 PASS 的项未发现被改坏。PASS 针对方案层；施工后的真实库 G0、完整 `npm test`、构建与三支校验器输出仍按方案既定交付条件执行，本轮不授予施工 PASS。

## 三、五项逐条表态（判据＝项目最高要求五项原文）

| # | 判据 | 表态 | 依据 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。 | PASS（方案） | R3-01：G0 任一复制/取证失败即终止（沙箱实测 TERMINATED=True、原件三件保留）、删除前置闭合（三件齐全＋逐件哈希一致＋integrity_check=ok＋user_version 读取成功）；R3-02：seq 56 子项 (2) 落回真实存在的 `listArtistPanel(repo)` 与两个已注册端点；§9.3 实测 32 seq / 50 用例与基线全等。 |
| 2 | 模块化：依赖单向 web → api → routes → 领域 → repository → db；职责分层；领域可脱离 UI 测试。 | PASS（方案） | C 未改，分层不变；R:336—346 的 import 图（无环）与 R:659—665 五个名称域动作内部 `repo.transaction` 包裹均保留；本轮修订只在 G0 流程与测试断言文字，未触碰层次结构。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | PASS（方案） | G0 修法落回既有 §10.1 流程内部（块首 `$ErrorActionPreference='Stop'` + 既有循环内 `-ErrorAction Stop` + 既有 `$backedUp` 集合），未新建备份包装层、未新建脚本文件、未另写第二套备份/恢复逻辑；恢复与删除共用同一 `$backedUp` 清单。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | PASS（方案） | 虚构的 `GET /api/artists` 全文 0 命中（`/api/artists` 仅 R:425 一处，为「`POST /api/artists` 0 命中」负向断言）；G0 新增的前置判断针对沙箱实测可达的失败路径（copy-wal-fail），非假设性防御；未为该验收新增任何端点。 |
| 5 | 必须留下良好的修改空间：小改动不牵涉太多更改；同一事实不得在多处重复表示。修改半径只计「已有代码中同一事实需同步修改的位置」，新增文件/新增测试/正常分层三件套不计。 | PASS（方案） | P 表 21 项落点逐行核对 21/21 命中；备份清单 `$backedUp` 一份表示、复制/计数判断/删除/恢复四处引用，无第二份文件名清单；G0 修改半径限于 §10.1 同一段落。 |

五项并列，均成立。

## 四、R3-01 / R3-02 / FR-N01 验收表

### R3-01（G0 备份成功条件闭合）

| 检查点 | 独立取证（当前 R 行号） | 结果 |
|---|---|---|
| 任一复制/取证错误终止 | R:785 块首 `$ErrorActionPreference = 'Stop'`；逐处 `-ErrorAction Stop`：Copy-Item R:797、Get-FileHash R:799/800、Get-Item R:802、Remove-Item R:812 | 成立 |
| 逐件 Test-Path + 源/目标哈希比对 | 源存在 R:796、副本存在 R:798、源/目标 SHA256 比对 R:799—801，任一不符 throw | 成立 |
| 删除前置闭合 | 三件齐全 `$backedUp.Count -ne $parts.Count → throw`（R:806）＋逐件哈希一致＋主库副本 `integrity_check='ok'` 且 `user_version` 读取成功（Node 非零退出经 R:810 `if ($LASTEXITCODE -ne 0) { throw }`）→ 才按 `$backedUp` 执行 `Remove-Item`（R:812） | 成立 |
| 恢复用同一实际备份清单 | R:819 恢复 `foreach ($p in $backedUp) { Copy-Item $p.to → $p.from }`，明写「不另列一份文件名」 | 成立 |
| 不新建备份包装层/新脚本文件 | 修法全部在既有 §10.1 G0 流程内；验收脚本为方案内联代码块（R:824—859），仅在 `$env:TEMP` 沙箱复放，不入工程 | 成立 |
| 沙箱实测 (ii) copy-wal-fail | 方案 R:824—859 脚本原文逐字执行（仅加 BOM 供 PS 5.1 解析），输出：`TERMINATED=True`／`THROW=Could not find a part of the path 'D:\tmp\g0-copy-wal-fail\no-such-dir\r275-v4-before-remediation.db-wal'`／`ORIGINALS_PRESENT=True`／`G0_DELETE_REACHED=False` | **符合预期：终止、三件原件全保留、未进删除** |
| 沙箱实测 (i) 正常三件齐全删 | 同一控制流 + 真实 SQLite 主库（user_version=4）：逐件哈希 3 行、`G0_CHECK_OK ok 4`、`BACKUP_COUNT=3`、`ORIGINALS_LEFT=0`（沙箱 3 源件＋3 副件共 6 文件；删除只按 `$backedUp` 的 3 个源件执行） | **符合预期** |

checkpoint 替代路线（R:817）同样要求 `Stop` + 逐件哈希 + 同一 `LASTEXITCODE` 判断，不构成第二套实现。

### R3-02（seq 56 子项 (2) 落回已有能力）

| 检查点 | 独立取证 | 结果 |
|---|---|---|
| 全文 0 命中 `GET /api/artists` | grep 实测 0 命中；`/api/artists` 仅 R:425「`POST /api/artists` 0 命中」负向断言一处 | 成立 |
| 子项 (2) 改用 `listArtistPanel(repo)` | R:430/702/728；实读 `src/server/artist-panel/query.js:5—37`：函数存在，返回 `{ artists, counts }`，artists 行含 `name`/`status`/`accounts` | 成立 |
| 依赖的两个端点真实存在 | `src/server/identity/routes.js:75—76` `PATCH /api/accounts/:id`、`:97—98` `GET /api/identity/conflicts`（另有 `:61` `POST /api/accounts`） | 成立 |
| 明写不为此新增端点 | R:430「**本批无画师列表 HTTP 端点；列表能力属 `artist-panel/query.js`，本批不为此新增端点。**」；R:702/728 同口径 | 成立 |
| 无为该验收新增端点 | §10.2 新增文件清单（R:902）仅 `errors.js`/`account-guard.js`/`transaction.test.js`/`import-graph.test.js`，无任何 HTTP 端点 | 成立 |

### FR-N01（P 表 21 行落点）

逐行核对全部 21 项（含指定必抽的 P02/P06/P09/P10/P13/P18/P20/P21），**21/21 命中，0 错位**：

| P | 落点 → 实际行内容（摘要） | 判定 |
|---|---|---|
| P01 | L424 人工入口恰为两端点；L427 `/api/identify` 自动路径 | 准确 |
| P02 | L163 撤销 identity_conflict 与 reconcileConflicts 等 | 准确 |
| P03 | L447 真实样本夹具；L612 同名不同 UID 口径 | 准确 |
| P04 | L211 rebalanceArtist 按原状态分支；L230 新增用例 | 准确 |
| P05 | L63 §1.2.1 逐项重算 | 准确 |
| P06 | L755 §10.1 分组提交顺序 | 准确 |
| P07 | L759 G0 只做备份+删库 | 准确 |
| P08 | L778 G0 完整破坏性流程 | 准确 |
| P09 | L326 getAccount 恰 2 次断言 | 准确 |
| P10 | L336 errors.js / account-guard.js 落点 | 准确 |
| P11 | L300 binding_reassigned 改名 | 准确 |
| P12 | L410 验收口径；L411 侧栏字段范围 | 准确 |
| P13 | L119 Q→R 映射 | 准确 |
| P14 | L222 restored 分支 | 准确 |
| P15 | L150 binding.js:50 注释改写所在改法行 | 准确 |
| P16 | L421 R18 落点行（含 schema-negative） | 准确 |
| P17 | L279 「写入即产生 open 行」删除 | 准确 |
| P18 | L162 无 schema 变更 | 准确 |
| P19 | L324 displayName 归一化 | 准确 |
| P20 | L688 seq 66 边界 | 准确 |
| P21 | L939 §11.3 标题；L941 第 1 条（construction-plan 由主控改行、本轮未改该文件） | 节级准确，可接受 |

## 五、G0 验收脚本可执行性（R:822—870）

已在 `$env:TEMP` 沙箱**原文逐字执行**方案 R:824—859 的 PowerShell 脚本（WAL 件目标改指不存在子目录注入 copy-wal-fail）。实测输出四行 `TERMINATED=True / THROW=… / ORIGINALS_PRESENT=True / G0_DELETE_REACHED=False` 与 R:863—868 预期逐项一致（THROW 为 Copy-Item 终止错误，属预期列举的第一种）。脚本可执行、判据可机读，且复放的是与 §10.1 主流程同一份 `$parts`/`$backedUp` 控制流。正常路径场景另行实测通过（见四、R3-01 表）。未触碰 `.data/`。

## 六、回归抽查表（≥8 项，实际 15 项）

| 项 | 当前取证位置 | 结果 |
|---|---|---|
| R2-01 名称域五动作事务 | R:341/659—665（五函数各行＋整体包裹声明）、R:669 ②—④ 直接领域调用故障回滚 | 未改坏 |
| R2-N09 G4 前置存在性 | R:766—776（存在性检查 R:771 原样、按文件取证、m01-tree 双路径） | 未改坏 |
| S01/N10 | R:324/326/327（四字段白名单、服务端 origin、`body.origin` 0 命中自证） | 未改坏 |
| S03 | R:293/450/600/720/729「不新增自动合并」 | 未改坏 |
| S04 | R:760—763 显式文件列表 | 未改坏 |
| S07 | R:346 六路径逐一列出、无花括号展开 | 未改坏 |
| S08 | R:178/231/676（`DELETE FROM artist\b` 0 命中、config/http JSON 豁免） | 未改坏 |
| S09 | R:371 bindingSnapshot 允许命中清单 | 未改坏 |
| S11/N08 | R:3（37 文件口径） | 未改坏 |
| B1 | R:100/266/719（组列表契约） | 未改坏 |
| B2 | R:104—106/424（UI 锚点本批未建） | 未改坏 |
| R11c（P11） | R:300/303/699/721 | 未改坏 |
| 裁定四 | R:448/613（存量/导入形态、真假样本分开） | 未改坏 |
| 裁定五 | R:589—608（写路径判定、GET 只读、详情不触发） | 未改坏 |
| 裁定六/七 | R:211—234/222/576/581/657/717/925 | 未改坏 |

## 七、§9.3 实测

按 R:743—746 原命令亲跑：

```text
SEQ_COUNT=32
SEQ_SET=11 12 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553 554 555 556 557 558 559 56 561 562 563 564 58 67 72
TEST_COUNT=50
```

与方案基线（R:736 及 50 用例）集合全等、计数不减。

## 八、本轮跑过的命令与结果

1. 三对象字节/SHA256/行数重算 —— 与派单一致。
2. grep `GET /api/artists`（R 全文）—— 0 命中。
3. 实读 `src/server/artist-panel/query.js`、`src/server/identity/routes.js` —— 函数与端点存在。
4. P 表 21 落点逐行打印核对 —— 21/21 命中。
5. 沙箱复放 R:824—859（copy-wal-fail）—— TERMINATED=True / ORIGINALS_PRESENT=True / G0_DELETE_REACHED=False。
6. 沙箱复放正常三件齐全删 —— G0_CHECK_OK ok 4 / BACKUP_COUNT=3 / ORIGINALS_LEFT=0。
7. §9.3 两条统计命令 —— 32 seq / 50 用例。
8. `node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条）`；`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`。

## 九、边界（不阻断）

- 未执行真实 `.data/` 上的 G0、完整 `npm test`、`npm run build`；这些是方案既定的施工交付条件，本轮未授予施工 PASS。
- 沙箱主库为临时构造的 SQLite 库（user_version=4），WAL/SHM 为占位文件；复制/哈希/删除控制流验证不受影响，真实库恢复演练仍按方案归档现场证据。
- 本报告按 UTF-8 无 BOM 新建。全文实际字节数与 SHA256 在落盘后重算，置于交付消息末尾，避免在被哈希正文内嵌入自身最终哈希。
