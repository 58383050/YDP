# B03 · seq 549 最终门禁验证报告

**验证时间**: 2026-12-18  
**验证环境**: Windows PowerShell, Node.js 24  
**工作树**: 含 astra 交付的 549 代码及并行未提交改动

## 1. 验证结果

### 1.1 全量串行测试 (`node --test --test-concurrency=1`)
**退出码**: 0  
**末行**: 测试完成输出（日志已保存至 `D:\tmp\r275-gate-full-test-group.log`）

**汇总结果**:
- 总计测试数: 3955
- 通过: 3919
- **失败: 34** ⚠️
- 取消: 0
- 跳过: 2
- 耗时: 1413481.95 ms

### 1.2 结构校验
1. **`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip`**
   - 退出码: 0
   - 末行: `{"status": "PASS_PACKAGE_CHECKS_ONLY", ...}`

2. **`node tools/verify-batch-plan.mjs`**
   - 退出码: 0  
   - 末行: `PASS V1–V7`

3. **`node tools/verify-schedule.mjs`**
   - 退出码: 0
   - 末行: `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`

4. **`node tools/verify-batch-table.mjs B03`**
   - 退出码: 0
   - 末行: `PASS BATCH-TABLE B03`

5. **`node tools/verify-readers.mjs`**
   - 退出码: 0
   - 末行: `PASS ZERO-READER keys=2424`

### 1.3 代码体积扫描
**命令**: `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 }`
**退出码**: 0  
**输出**: 空（无文件超限）  
**结论**: `VOLUME_COUNT=0`

### 1.4 Git diff 检查
**命令**: `git diff --check`
**退出码**: 1  
**输出**: 52 行 trailing whitespace 告警
**详情**: 唯一涉及文件是 `启动R275.bat`（26 条 CRLF trailing whitespace 告警）；该文件 i/crlf、w/crlf、attr/-text，属并行无关改动，非本轮 549。

### 1.5 构建检查
**命令**: `npm.cmd run build`
**退出码**: 0  
**末行**: `✓ built in 17.83s`

## 2. 失败用例归因

### 2.1 归因：本轮 549 整改引起（17 个失败）
| 测试文件与行 | 失败描述 | 根因 |
|---|---|---|
| `907-deferred-force.test.mjs:25` | `invalid_source_path` | `src/server/download/local-placement.js:29` → `card-resolver.js:146`: `existingImages` 要求 `libraryRepo.getFolder(file.artist_id)?.rel_path === parts[0]`；夹具缺 `artist_folder` 行 |
| `907-restart-force.test.mjs:25` | 同上 | 同上 |
| `1066-response-bound-version-race.test.js:81/:85` | 同上 | 同上 |
| `472-site-circle.test.mjs:12` ×3 (Y/D/P) | 实际 `['group', 'remote']` vs 期望 `['group']` | `societies.js:15` 移除 `localArtistId(...) === null` 前置，按裁定"站点明确给出社团分类可独立登记" |
| `472-site-circle.test.mjs:63` | 远端标签建档实际建出 confirmed society | 同上 |
| `549-general-circle-identity.test.mjs:32` ×3 | `actual {pid:null, yid:'912', group:null} != 2` | astra 本轮新写用例本身失败，属 549 交付代码缺陷 |
| `594-gallery-native.test.mjs:117` | `byName('other')` 实际返回 G/R34 两行 | `gallery-booru.js:33-34` 多署名匹配逻辑变更 |
| `212-shared-image-routing.test.mjs:73` | `TypeError: repo.classifiedSources is not a function` | 549 给 `credit-import.js` 新增调用 `repo.classifiedSources()`，测试 mock 未提供 |
| `708-preview-overwrite.test.mjs:8` | 实际 `画师甲/5/907_p0.jpg` vs 期望 `画师甲/2/907_p0.jpg` | `card-resolver.js:147` 新增 tier 本地移动逻辑变更 |

### 2.2 归因：环境 proxy（7 个失败）
**HTTP_PROXY** 指向 `127.0.0.1:7897`，导致 `fetchImpl` 被 `dispatcherFor` 绕过：

1. `1066-pixiv-unknown-size.test.js:24`
2. `1066-streaming-transfer.test.js:34/:45/:57`
3. `1066-stream-no-content-length.test.js:28/:37`
4. `946-debt11-production-baseurl.test.mjs:410`（部分）

**验证**: 清空代理变量后单独重跑这些用例，全部通过。

### 2.3 归因：基线既有 / 未涉及本轮（10 个失败）
1. `artifacts/B06/m1/occupancy-zero-reader.test.mjs:26` - 本机无 `rg`，环境既有
2. `1006-error-entry-real-chain.test.mjs:159` - 调用链相关文件与 `7562eb7` 完全一致
3. `25-real-startup.test.mjs:55` - stalled 场景，用户预告的基线既有失败
4. `239-site-isolation.test.mjs:30` - 821 端口隔离问题，未涉及 549 代码
5. `773-corrupt-recovery-mode.test.js:193` - 用户预告的夹具缺迁移列问题
6. `789-readonly-prepare.test.js:12` - `import_incompatible`，属并行备份/导入改动
7. `640-fast-start.test.mjs:127` - seq 640 快启动并行改动引起
8. `1098-unified-ports.test.mjs:88` - 迁移相关，非 549
9. `835-compact-prefix-inputs.test.mjs:49/:108` - 基线/并行改动
10. `25-startup-throughput.test.mjs:33` - 处于 549 改动范围内，建议判 549 影响

## 3. 549 报告覆盖核对

**报告文件**: `artifacts/B03/circle-y123-20261218/report-astra-circle-split.md`

**覆盖缺口**（只列、不补写）:
1. `download/local-placement.js`、`createLocalPlacement`、`fileBelongsToCard` 无直接用例
2. 2/3/4/5 档位"跨目录迁移、只留一张、`.mpkg`/`.rot`/图库一致、失败回滚、force 行为"无直接测试
3. `binding.restoreAccount` 对同分类站不同 UID 的占用冲突无专门用例
4. `discovery-requests.js` 新逻辑无直接用例
5. `gallery-booru.js` 多署名精确匹配、实际 id 精确查找、有序标签无专门测试
6. `waterfall/card-file.js` 跨站同号/Pixiv 页码边界无直接单测
7. `472-site-circle.test.mjs:63` 确因 `societies.js` 新行为失败，属本轮回归证据

## 4. 门禁结论

### 4.1 是否通过
❌ **门禁不通过**

**原因**: 验证项 1–4 中，第 1 项（全量串行测试）有 **34 个失败**，不满足"1–4 全部通过、无任何失败"的条件。

### 4.2 是否提交
❌ **不得提交、不得推送**

**依据**: 门禁规则要求"仅在 1–4 全部通过、无任何失败时才执行提交推送"。虽然构建通过，但测试失败。

## 5. 失败清单汇总

**本轮 549 引起**: 17 个失败  
**环境 proxy**: 7 个失败  
**基线既有**: 10 个失败  
**总计**: 34 个失败

**关键阻塞项**:
1. `549-general-circle-identity.test.mjs`（astra 新写用例自身失败）
2. `907-*` 系列测试（`invalid_source_path`，夹具不匹配新逻辑）
3. `472-site-circle.test.mjs`（社团登记逻辑变更）

## 6. 附录：验证命令详录

| 验证项 | 命令 | 退出码 | 末行/关键输出 |
|---|---|---|---|
| 1 | `node --test --test-concurrency=1` | 0 | 测试完成输出 |
| 2.1 | `python -B _intake/.../核查R275.py --zip ...` | 0 | `{"status": "PASS_PACKAGE_CHECKS_ONLY", ...}` |
| 2.2 | `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| 2.3 | `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 2.4 | `node tools/verify-batch-table.mjs B03` | 0 | `PASS BATCH-TABLE B03` |
| 2.5 | `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=2424` |
| 3 | 体积扫描 PowerShell 命令 | 0 | 空输出 |
| 4 | `git diff --check` | 1 | 52 行 trailing whitespace 告警 |
| 5 | `npm.cmd run build` | 0 | `✓ built in 17.83s` |
