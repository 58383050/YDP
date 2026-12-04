SECOND_REVIEW_FULL: PASS/0

# CLOSING-15 独立二审 r3

B02 · SEQ 1098 · 基线 [独立二审 r2](review-r2.md) · 候选 [整改 r2](rem-r2.md)

## 候选与范围

HEAD `0e4fb92d443d1e4b660072e2cb6cba92f968618a`，Node v24.21.0。按 r2 同法对 `src/`、`tests/`、`dist/web/` 的 1,555 个文件计算候选指纹 `a0ea9e2ec19afe8ed2197bc513e8969843cf3164987c2fc36d2f438808ada04c`。在内存中将候选的 F-03 断言还原为 r2 所记录的四行，重算得到 `ba5d7bf89718abea1a2963a670ef164856353eaca4104323efe30d411169f552`，与 r2 指纹相同。`R2_SCOPE_MATCH=1` 确认本轮代码差异限于这一处测试断言，生产代码、构建产物和其余用例均与 r2 一致。门禁完成后复算候选指纹一致。

## F-03 独立复核

**闭合。** `tests/integration/platform/1098-danbooru-cookie-import.test.mjs:113–118` 按事件 `type === 'login_invalidated'` 过滤后整体深比较结果。缺失、重复、多余的失效事件、平台或 UID 不符仍会失败。第 111–112 行继续核对 `d1` 为 `lapsed`，第 119–120 行继续核对 `A02:D`。

- `node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern 'startup records the expired Danbooru UID' tests/integration/platform/1098-danbooru-cookie-import.test.mjs`，独立连续运行 15 次。每次 exit 0、恰运行 1 项、通过 1、跳过 0。汇总 `R3_REPEAT_COUNT=15 FAIL=0`。
- 独立运行真实 `main.js` 和临时 SQLite，先通过真实导入 API 写入有效本地凭据，再以同一目录复启。本机假站在复验时等待 Pixiv 的 `refresh_cache_displayed` 写入共享日志，再返回 Danbooru 匿名 JSON。实测 `SHARED_LOG_R3 PASS event_types=refresh_cache_displayed,refresh_round_completed,login_invalidated invalidations=1 uid=D:d1 reminder=A02:D old_assertion=rejected`。同一真实日志中，r2 的整日志断言失败，r3 的失效事件断言通过，通知 API 仍返回 `A02:D`。

## 独立门禁

| 验证 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | 2,680 项，2,679 通过、0 失败、1 跳过，`FULL_NODE_EXIT=0`。`ok 897` 为 F-03 对应用例。 |
| `src/`、`tests/` 按项目代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1906`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，exit 0，536 G / 572 nonG，`zip_compared=true` |

## 五项判定

| 最高要求 | r3 增量复核 |
| --- | --- |
| 1 功能完整 | F-03 闭合。共享日志同时写入正常刷新事件时，1098 的 UID、失效事件数量和 A02 提醒仍有可运行证据。 |
| 2 模块化 | 断言继续通过现有 HTTP 与日志契约核验，无新增导入、继承或可变状态。已有状态持有者清单与 r2 一致。`CODE_COUNT=0`。 |
| 3 禁止补丁套补丁 | 单一现有用例直接按事件类型读取真实日志，生产写入和通知路径均沿用原实现。 |
| 4 禁止给不存在的东西加判定、校验 | 条件命中生产写出的实际事件类型。整组失效事件仍作等值断言。 |
| 5 必须留下良好的修改空间 | 失效事件类型只在查找条件中写一次。其他启动事件无需同步到此用例。 |

F-03 闭合 1/1，本轮新增阻断 0。

CLOSING15_AUDIT_R3: PASS
