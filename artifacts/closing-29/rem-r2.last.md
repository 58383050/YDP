**整改完成**
F-01 至 F-08 已全部落地，报告写入 `artifacts/closing-29/rem-r2.md`。

- F-01：实例验收改走真实适配器取作品/画师/标签，原图字节交正式尺寸准入。
- F-02：启动轮消费 `refresh_check_pending`，恢复成功后写 `refresh_check_recovered`。
- F-03：详情队列新增 `status()` 与 `GET /api/preview/detail/status`。
- F-04：详情请求统一经 Ajax 槽准入、端口 Cookie 与 429 冷却。
- F-05：普通预取在途时打开当前页，详情立即独立取图。
- F-06：已完成缓存落盘复用，未校验字节不缓存；退出只清内存。
- F-07：版本键含 `content_key`，旧版本在途结果不得写新版本缓存。
- F-08：移除 `pending-queue.get` 公开面与无读点 `task.result`。

**门禁**
- 定向回归：45 tests / 45 pass / 0 fail（`artifacts/closing-29/rem-r2-targeted.log`）
- 全量：2870 tests / 2869 pass / **0 fail** / 1 skipped（`artifacts/closing-29/rem-r2-full.log`）
- 体积：`SCANNED=1483 CODE_COUNT=0`
- 四支校验器及需求包核查全部 PASS
- 未执行 git 提交

全量首跑发现 seq 77 的 ugoira 分支被“非图像字节”检查提前拦截，已调整 `hd.js` 的动图排除顺序，定向 6/6 与全量均转绿。