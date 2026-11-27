# B06 M1a 交付报告（seq 708—719）

## 口径
- 本单只判 708—719（12 seq）；`rows-b06-all.csv` 已预置 36 行，其余 24 行 status 留空。
- 原文逐句取自 `seq-original.txt`（`rules.jsonl`），一句一义务段，不改写不合并。
- 交付顺序：用例（红）→ 实现（绿）；seq→用例名映射见 `rows-b06-all.csv` test 列。
- 708—718 判 `已实现`；719 下载侧已实现，抓取任务终止需 crawl 域写面（本单只读），判 `待依赖 @B06-M?`。

## 红 → 绿
- 红（模块缺席可复现）：`red-module.txt`，临时移走 `src/server/download` 跑同一用例集 → `ERR_MODULE_NOT_FOUND`，`EXIT_CODE=1`。
- 红（原 gate 命令）：`red.txt` → Node 24.21 不接受目录实参（`Cannot find module <dir>`），`EXIT_CODE=1`。
- 绿：`green.txt` → `tests 14 / pass 14 / fail 0`，`EXIT_CODE=0`。

## gate
| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向 | `node --test --test-timeout=60000 "tests/unit/download/*.test.js" "tests/integration/download/*.test.js"` | tests 14 / pass 14 / fail 0 / EXIT=0 |
| 全量 | `node --test --test-timeout=60000` | tests 1475 / pass 1474 / fail 0 / skip 1 |
| 体积 | `Get-ChildItem src,tests -Recurse -File ... >20000 B` | COUNT=0（最大 `src/server/main.js` 19694 B） |
| 校验器 | `verify-batch-plan` / `verify-schedule` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS ZERO-READER keys=1270` |
| 归属快照 | `node tools/export-contract.mjs --out artifacts/B06/m1/contract.json` | `SNAPSHOT modules=273 seq=46/30 missing=2 state=0`；missing 124/125 非本单 |

## 五项自证
1. **功能完整**：708—718 每条有 `loc`＋用例；719 下载侧有单测与一经库域真实移除路径的集成用例，抓取侧列 `待依赖 @B06-M?` 并写明待查点。证据：`tests/unit/download/*.test.js`、`tests/integration/download/*.test.js`、`rows-b06-all.csv`。
2. **模块化**：准入＝`admission.js:9`，装配＝`service.js:30`，并行/重试＝`runner.js:15/26`，字节落盘＝`writer.js:6`，面板视图＝`panel.js:18`，表写＝`repository.js:12`，HTTP＝`routes.js:4`，取件＝`transfer.js:4`；依赖单向（service→各叶，routes→service）。无 `extends`，无模块级可变状态，快照 `state=0`；单文件均 ≤20000 B。
3. **禁止补丁套补丁**：每规则单点——显式点击/唯一单位/原格式 `admission.js:11-19`，失败重试与启动恢复 `runner.js:26/52`，面板分账 `panel.js:18-28`，移除终止 `removal.js:19`；无覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定**：删除 3 个零读者仓储方法后 `verify-readers` PASS（keys=1270）；无无调用方公开面、无不可达回退分支。
5. **修改空间**：`download_task` 单表即任务与持久历史（`repository.js:85` 为过滤视图），目标路径唯一列 `target_rel_path`，无第二份事实；移除接线仅一行 cleanup（`removal.js:19`）。

## 偏离与待确认
- Node 24.21 的 `--test` 把目录实参当模块加载，§7 原命令整体报 `Cannot find module <dir>`；改用仓内既有 glob 等价形式（`package.json` test 脚本同型），目标目录不变。
- 为过既有守卫，改了 2 处**登记表**而非断言：`tests/unit/platform/egress-whitelist.test.js`（守卫注释明示「B06 下载器在 B06 加入此表」）、`tests/integration/server/db.test.js`（新迁移表清单）。此与 §2「既有 tests 只读」字面冲突，请主控裁定；未放宽任何断言。
- 719 抓取侧终止不在本单可写面（`src/server/crawl/**` 只读，crawl 仓储无终止导出）；待 `@B06-M?` 承接，不得记已实现。
- `createHttpTransfer` 的站点凭据头（`headersOf`）未在组合根注入，待供方接线 `@B06-M3` 待查；本单以注入取件证明 716 语义。

B06_M1A: DONE 12 IMPL 11 DEP 1 UNIMPL 0
