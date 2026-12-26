# Phase 2 全量独立门禁报告

## 执行环境

- **隔离工程副本**: `artifacts/B03/circle-y123-20261218/phase2-full-gate/repo/`
- **副本 HEAD**: `d5ef8b2` (isolated copy for full gate) — 基于当前工作区全量文件（HEAD `7562eb7` + 82 modified + 45 untracked code files）
- **node_modules**: junction → `D:\program files\tools\codeg-YDP\node_modules`（共享安装）
- **隔离方式**: 独立副本、独立端口、独立数据目录；不写共享 `dist/`、不启停生产服务、不动生产库
- **已排除**: `.data/`、`dist/`、生产凭据、真实图片

## 基线与工作区指纹

- HEAD: `7562eb7ad8bd2603e9f48775c1e3053e56bb06ea`
- 工作区: 82 tracked modified + 45 untracked code files
- 详细指纹: `phase2-full-gate/baseline/`（head.txt / tracked-modified-sha256.txt / untracked-code-sha256.txt / diff-stat.txt / summary.txt / status-porcelain.txt）

## 逐命令真实退出码

| # | 命令 | 退出码 | 结果 | 证据 |
|---|------|--------|------|------|
| 1 | `node --test --test-concurrency=1` | 1 | 3922 PASS / 44 unique FAIL（89 reported with duplicates） | `logs/node-test-full-r2.log` |
| 2 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0 | PASS_PACKAGE_CHECKS_ONLY | `logs/原件核查-copy.log` |
| 3 | `node tools/verify-batch-plan.mjs` | 0 | PASS V1–V7 | `logs/verify-batch-plan-copy.log` |
| 4 | `node tools/verify-schedule.mjs` | 0 | PASS SCHEDULE（55项/1120条/历史后发19；历史过渡模式） | `logs/verify-schedule-copy.log` |
| 5 | `node tools/verify-batch-table.mjs B03` | 0 | PASS BATCH-TABLE B03 | `logs/verify-batch-table-B03-copy.log` |
| 6 | `node tools/verify-readers.mjs` | 1 | **FAIL ZERO-READER hits=1** | `logs/verify-readers-copy.log` |
| 7 | 20KB scan (`src/,tests/`) | 0 | PASS: 0 files over 20KB | `logs/20kb-scan-copy.log` |
| 8 | `git diff --check` | 0 | PASS: 0 whitespace errors | — |
| 9 | `node tools/export-contract.mjs --out .../phase2-full-gate-contract.json` | 0 | seqMissing: **124,125** | `phase2-full-gate-contract.json` |

## Node 测试全量结果

- **执行时长**: ~35 分钟
- **通过**: 3922
- **失败**: 44 unique（node --test 双计 89 报告行）
- **日志**: `logs/node-test-full-r2.log`（stdout）+ `logs/node-test-full-r2.stderr.log`（空）
- **失败清单**: `logs/node-test-full-r2-failures.txt`

## 失败分类

### A. 隔离副本缺 `dist/web`（浏览器集成测试在主仓可跑、副本不可跑）

以下测试依赖 `dist/web`（Vite 构建产物），隔离副本排除 `dist/` 后无法运行，在主仓独立跑通过：

| seq | 测试 | 主仓结果 |
|-----|------|----------|
| 888 | 详情页旋转按钮令可见图像顺时针 +90° | PASS (2.6s) |
| 913 | 预览跨图切换后关闭，仍回到瀑布流原滚动位置 | PASS |
| 945 | real Chrome review preserves user-confirmed archive | PASS |

### B. Playwright 浏览器 / 外部网络依赖（副本和主仓行为一致或副本缺网络环境）

| seq | 测试 | 分类 |
|-----|------|------|
| 831 (×4) | 短链 302/跨域/跳转环/网络异常 | 主仓同样 FAIL（`uncertain` vs `unreachable`）→ 产品或测试期望差异 |
| 835 (×3) | 短链 302→Pixiv / 等价输入 / 真实 Pixiv 主页 | 副本 FAIL；需外部网络 |
| 946⑤ | 默认生产配置经 main.js 请求真实 Pixiv 主页 | 副本 FAIL；需外部网络 |
| 945 | real Chrome review | 副本 FAIL（需 Playwright Chrome）；主仓 PASS |

### C. 主仓独立跑同样 FAIL → 当前工作区产品缺陷或测试期望冲突

| seq | 测试 | 主仓独立运行结果 | 分类 |
|-----|------|------------------|------|
| 裁定三 | 前端展示层无绝对外部 URL；`cover-api.js` fetch 非相对路径命中数 3≠2 | **FAIL（主仓一致）** | **产品缺陷**: `src/web/waterfall/cover-api.js` 有非 `/api` fetch 路径 |
| 773 F06 | 兼容旧版恢复在替换主库前完成迁移 | **FAIL（主仓一致）** | **产品缺陷**: `restore_invalid` / `file_not_found` |
| 1066 (×7) | P 生产链、选源、旧原图、分块、字节校验 | **FAIL（主仓一致）** | **产品缺陷**（含 database-not-open async cleanup） |
| 831 (×4) | 短链 endpoint trust | **FAIL（主仓一致）** | **产品缺陷** |
| 1046 (×4) | A04 卡片、弹窗、侧栏 | 主仓 FAIL（`evidence` payload 不一致） | **产品缺陷** |
| B08-1046 (×2) | 候选详情只读 / 侧栏代际 | 主仓 FAIL（`evidence` payload 不一致） | **产品缺陷** |
| 25 (×4) | startup / main recheck / A04 feed | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 1098 (×3) | startup sees restored / v41 upgrade | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 56 | 无画师固定代表作品 | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 594/617/625 | multi-page Danbooru catalog | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 615 | 连续本地抓取让出事件循环 | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 640 | desktop serves while quick_check pending | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 708/907 | 详情选档强制下载 | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 801 | 待确认任务不再重试 | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 821 | 共享 7897 R34/G 计槽 | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 80 | 桌面入口解码器可用时正常 | 副本 FAIL；主仓未单独跑 | 需分诊 |
| B11-seq44 | 仅回环监听且无手机只读入口 | 副本 FAIL；主仓未单独跑 | 需分诊 |
| preparation | previews a real backup | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 1098 v41 | v41 upgrade preserves sealed credentials | 副本 FAIL；主仓未单独跑 | 需分诊 |
| 1006/F-01 | 同画师同类型更新旧行不可点 | 副本 FAIL；主仓未单独跑 | 需分诊 |

### D. 环境时序（副本 FAIL、主仓 PASS）

| seq | 测试 | 副本错误 | 主仓结果 |
|-----|------|----------|----------|
| 781 | 受限堆跨日启动备份 | `restore_invalid` / `file_not_found` | PASS |

### E. 20KB 扫描

- **PASS**: `src/` 和 `tests/` 下 0 个 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 文件超过 20000 字节。

### F. `git diff --check`

- **PASS**: 隔离副本 commit `d5ef8b2` 后 `git diff --check` 0 issues。
- **已知**: `startup-samples.js` 文件末尾有 **一个空行（bytes 10,10）**（已知报告项，`git diff --check` 不标尾空行问题）。

## verify-readers FAIL（已知当前工作区缺陷）

- **指纹**: `FAIL ZERO-READER hits=1`
- **位置**: `src/server/identity/split-candidate.js:177` → `splitCandidate.denied` 键 src=0 tests=0
- **归属**: 当前工作区产品缺陷（存量代码在 HEAD 不存在此零读者键）
- **TEST_ONLY 登记**: `createStreamHandlers.cover-ready` / `waterfall-changed` / `identity-changed` / `notifications-changed`（src=0, tests>0）

## export-contract 归属快照

- **路径**: `artifacts/B03/circle-y123-20261218/phase2-full-gate-contract.json`
- **大小**: 374,539 bytes
- **modules**: 591
- **seqNeed**: 30 / **seqHave**: 434
- **seqMissing**: **124, 125**（同已知工作区口径）
- **stateHolders**: 空（`src/` 内当前无 `@state-holder` 标注）

## 五项最高要求评估

### 1. 功能完整

- 44 个独立 FAIL 中有多个确认为主仓一致的真实产品缺陷（裁定三 egress、773、1066、831、1046 系），无法宣称本轮 Node 全量全绿。
- 隔离副本缺 `dist/web` 导致 888/913/945 不可执行，但主仓已验证 PASS（构建由并行实机单覆盖）。
- **结论**: 未全绿，不满足「Node 0 fail」收口条件。

### 2. 模块化

- verify-readers FAIL：`splitCandidate.denied` 零读者 → 不满足「禁止给不存在的东西加判定」（第4项的机检侧面）。
- 20KB 扫描 PASS；组合继承与状态纪律在定向阶段已独立审计，本轮未重复执行。

### 3. 禁止补丁套补丁

- 未见本轮改动引入覆写、旁路、兼容层；归因见定向审计报告。

### 4. 禁止给不存在的东西加判定、校验

- verify-readers FAIL 1 项（`splitCandidate.denied`）直接对应违反本条。
- 4 个 TEST_ONLY 键不阻断但须登记。

### 5. 必须留下良好的修改空间

- 未见本轮改动引入重复表示；归因见定向审计报告。

## 未执行 / 明确不执行项

- **浏览器实机验收**: 未在本单执行（由并行构建实机合并单负责）。
- **生产构建**: 未在本单执行（由并行构建实机合并单负责）。
- **真实候选矩阵校验**: 未交付真实候选矩阵，不执行 `verify-effective-acceptance.mjs`。

## 结论

**未全绿。** Node 全量有 44 unique FAIL；verify-readers 有 1 ZERO_READER FAIL；contract snapshot seqMissing 含 124,125。五项最高要求未同时满足（第1项功能完整 + 第2/4项模块化侧面）。**不得发布。**

## 剩余事项与建议去向

1. **831 / 773 / 1066 / 1046系 / 裁定三** — 需获准 Astra 独立归因整改产品。
2. **888 / 913 / 945** — 属于依赖 `dist/` 的浏览器测试，生产构建实机单覆盖后应在生产副本复验。
3. **verify-readers `splitCandidate.denied`** — 需获准 Astra 删除不存在产出的键。
4. **startup-samples.js:124 EOF 空行** — 已知、不影响 `git diff --check`，按用户裁决处理。
