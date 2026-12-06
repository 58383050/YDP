**F-04 已修复**
- 根因：`readPixivLink` 只回传 `finalUrl`/`retry`，丢掉了 `outcomeFromResponse` 已判出的 404；`readPixivBacklink` 仅比对 PID，于是 404 终点仍被当作证据。
- 改法：`src/server/wiring/startup-identity.js:105` 回传 `ok: outcome === 'ok'`；`src/server/identity/cross-source-evidence.js:13` 仅在 `ok` 为真时接受终点 PID。手动路径与启动路径由此共用同一判定。
- 回归用例：`tests/integration/identity/1098-cross-source-discovery.test.mjs:203`，真实 302→404 回环链路，断言 P 无绑定、无候选、无 `/ajax/illust/*` 请求，并核对手动路径返回 `uncertain`。

**证据**
- 红态：`actual [['P','610','auto']]` vs `expected []`，退出码 1，与审核复现同形。
- 绿态：该文件 19/19 pass；identity 四文件 46/46；审核六文件 44/44；短链四文件 22/22。
- 全仓：`tests 2755 / pass 2754 / fail 0 / skipped 1`。
- `CODE_COUNT=0`（最大 19,926 B）；四校验器 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`。

整改报告已写入 `artifacts/closing-25/rem-r2.md`（含第 2—5 项逐条自证，`CLOSING25_REM_R2: DONE`），未提交 git。