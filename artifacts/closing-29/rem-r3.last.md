已完成 CLOSING-29 整改 r3，报告写入 `artifacts/closing-29/rem-r3.md`，未提交 git。

**整改结果**
- F-01：`registry.runVerification` 的协议段改为消费真实适配器 `fetchPosts` 结果，原图段走 `createHttpTransfer + createOriginalSink + assertOriginalFileAdmission`；删除无调用方的 `verifyOriginal` 注入项。
- F-02：429 冷却到期后同轮重试一次，恢复标记随重排保留；pending 事实仍由 `pendingRecovery()` 消费。
- F-03：详情队列真实上报 `phase/admissionPosition/upstreamStarted`，槽满时读面为 `waiting_admission`。
- F-04：`port-pool` 的 `settleGrant` 成为 429 冷却、槽位释放与下一槽仲裁的唯一入口；详情、封面、原图传输统一 `grant.release(result)`。
- F-06：远端/本地字节均完整解码；运行期缺解码器时返回原字节但标记 `cacheable:false`；文件与内存共用 `overflowKeys` 容量统计，过期旧条目清盘。
- F-07：scope 在路由入队边界采样并贯穿详情出网；缓存完成时用 `versionOf(args)` 重算版本，旧版本在途结果拒写。

**证据**
- 红态：`rem-r3-red.log`，13 tests / 1 pass / 12 fail。
- 定向绿：`rem-r3-targeted-green.log`，13/13 pass；池消费方 `rem-r3-targeted-pool.log`，24/24 pass。
- 全量：`rem-r3-full.log`，2883 tests / 2882 pass / 0 fail / 1 skipped。
- 门禁：`CODE_COUNT=0`、`MAX=19926`；`verify-batch-plan`、`verify-schedule`、`verify-batch-table B02`、`verify-readers` 全 PASS；需求包核查 `PASS_PACKAGE_CHECKS_ONLY`；`git diff --check` exit 0。

旧断言更新已写入报告 §7：429 同轮重试使原「1 次请求/1 条冷却」变为「2 次/2 条」，属 G-CAND-96 原文义务；`hd-fetch` 夹具改为真实可解码图片以匹配 F-06。F-05、F-08 未改动。