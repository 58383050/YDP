# B06 批次第一段收口登记

- **收口结论**：`STAGE1_CLOSEOUT: B06 PASS`（2026-11-27）
- **批次范围**：B06（下载与缓存，76 条 seq，全部 5 个里程碑 M1–M5 施工与终审全部 PASS/0 收口）

## 1. 五个里程碑终局审核链汇总

| 里程碑 | 范围（seq） | 终局审核报告 | 结论 |
|---|---|---|---|
| **B06 M1**（下载执行链与持久化） | 36 条（708–739, 1030, 1031, 1066, 1070） | [B06-m1-build-second-r19.md](review/B06-m1-build-second-r19.md) / [m1-closeout.md](m1-closeout.md) | `PASS 14 / FAIL 0` |
| **B06 M2**（下载前端接线与进度面板） | 17 条（23, 30, 54, 61, 71, 73, 83, 87, 89 + M1 8 条闭环） | [B06-m2-build-second-r6.md](review/B06-m2-build-second-r6.md) / [m2-closeout.md](m2-closeout.md) | `PASS 4 / FAIL 0` |
| **B06 M3**（封面缓存、按需调度与 P 站原比例封面） | 13 条（69, 79, 740–750） | [B06-m3-build-second-r8.md](review/B06-m3-build-second-r8.md) / [m3-closeout.md](m3-closeout.md) | `PASS 2 / FAIL 0` |
| **B06 M4**（补回与待确认） | 16 条（795–809, 1035） | [B06-m4-build-second-r6.md](review/B06-m4-build-second-r6.md) / [m4-closeout.md](m4-closeout.md) | `PASS 1 / FAIL 0` |
| **B06 M5**（格式能力链） | 2 条（77, 80） | [B06-m5-build-second-r3.md](review/B06-m5-build-second-r3.md) / [m5-closeout.md](m5-closeout.md) | `PASS 4 / FAIL 0` |

## 2. 第一段收口三项判据核验（依 `AGENTS.md`「收口判据」第一段）

1. **已交付项均有可运行证据**：
   - 76 条 seq 全部登记于 `artifacts/B06/fill.json`（76/76 键满齐，统计：**`已实现 74` / `待依赖 1` / `未实现 1`**），每条均有 `loc`（`文件:行`）与可运行测试文件 `ev`，经 M1–M5 Codex 终审逐行实跑验证。
2. **全批次门禁全绿**：
   - 全量单元+集成测试：`node --test --test-concurrency=4` → **1708 pass / 0 fail**；
   - 前端构建：`npm run build` → **exit 0**；
   - 单文件体积机检（≤ 20,000 B）：**`CODE_COUNT=0`**；
   - 四条校验器全 PASS：
     - `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
     - `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
     - `node tools/verify-batch-table.mjs B06` → `PASS BATCH-TABLE B06`（76 键全命中：已实现 74 / 未实现 1 / 待依赖 1）
     - `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1456`
   - 终态候选指纹：`FILE=931 BYTES=65553 SHA=4aacd8c0315eb299570465057189bf60caf6cb62689909d9d5ead0beb83bbb21`。
3. **未交付项逐条有明确归属/去向（2 条）**：
   - **`seq 795`（`GM-263`，状态 `待依赖`，`depends: ["@B07"]`）**：无本地文件清单读取面与用例已交付；“管理记录恢复/导入后标出无本地文件项”的导入触发段归属 **@B07**。
   - **`seq 80`（`G-CAND-86`，状态 `未实现`，列入 B06 欠账清单）**：JPEG/PNG/静态 WebP/静态 AVIF 全链及 JXL 嗅探/动图排除/原字节保存/高清原字节预览已落地；仅因当前 Windows 运行期 `sharp@0.34.0`（`libvips 8.16.1`）预编译二进制未编入 `libjxl`（`sharp.format.jxl.input={file:false,buffer:false,stream:false}`），不自造第二套解码器。去向：**终局打包/环境升级阶段更换含 `libjxl` 的 `sharp`/`libvips` 二进制构建**即可零改码闭环。

## 3. 本批沉淀的用户裁定与工程资产

- **用户产品裁定**：P 站封面及本地原图缩放保比例（禁止 1:1 裁切）；未下载作品无下载角标；下载命名格式（seq 1030）；M1 4 项合理边界裁定。
- **工程与流程资产**：根目录落地轻量级 `REVIEW.md`（必拦红线、不拦清单、防幻觉误报三条铁律、3 轮熔断与 r2 起锁问题池），显著提升审核信噪比与收敛速度。
- **下一步路标**：进入 **B07（管理记录备份与导入导出，含承接 seq 795 的导入触发段及 B05 遗留 762/779）**。
