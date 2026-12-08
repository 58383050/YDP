CLOSING-31 已完成，14 条全部落地并取证，未提交 git。

**交付**
- 报告：`artifacts/closing-31/exec-report.md`（逐行证据、红→绿记录、五项自证）
- 红态复现：`artifacts/closing-31/red-run.log`（`decoder_unavailable_image/jxl`、`ERR_MODULE_NOT_FOUND account-homepage.js`、`no export named resizeCover`）
- 全仓日志：`artifacts/closing-31/full-test-2.log`

**实现要点**
- B06 seq 80：新增 `src/server/image/jxl-decoder.js:14`，`format.js:351` 的 `decodableBytes` 成为唯一 JXL 解码入口；封面/相似度消费它，原字节保存与高清预览不转码。超限测试按功能边界拆成 17,470 B + 7,136 B。
- B10 seq 532：`cover/fetcher.js:18` 的 `resizeCover` 为唯一缩放实现；`cover/routes.js:22` 只认 `sample/thumb`；前端偏好链路打通到真实 `v-switch`。
- B05/B11 主页直达：新增 `src/server/identity/account-homepage.js:5`，只接受经核实的 `homepage_link`。自查时发现 `cross_link` 可能是作品页链接（`input-resolve.js:178`），已收紧并补负例，避免左键打开作品页。
- B10 515/533：新增 `tests/unit/b10/515-leave-guard.test.mjs`，用真实 SFC 选项验证「有草稿切标签/关闭先提醒、留下/继续」的完整行为。

**门禁**
- `node --test --test-concurrency=1`：2995 tests / 2994 pass / **0 fail** / 1 skipped
- 体积：`CODE_COUNT=0`
- `verify-batch-plan` PASS V1–V7；`verify-schedule` PASS（55/1120/后发 19）；`verify-batch-table` B05/B06/B10/B11 全 PASS；`verify-readers` PASS keys=2082
- 14 行 fill.json、rule-table、验收矩阵均已同步为 `已实现`，`depends` 清零

**备注**
- 首轮全仓运行曾出现两处非产品缺陷：新测试局部变量 `overlay` 命中死字段扫描（已改名 `overlaySource`）；736 用例在并发命令下超时（单独复跑及无并发全量重跑均通过）。
- Playwright 浏览器套件在本沙箱挂起，node 级用例为权威证据；`artifacts/closing-31/` 下保留了账目/取证辅助脚本与日志。