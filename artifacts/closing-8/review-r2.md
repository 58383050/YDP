# CLOSING-8 凭据密钥修复独立审核 r2

审核范围为上轮 `artifacts/closing-8/review.md` 的 F-01、本轮用例及交付报告变更，以及直接调用链回归。基线为 r1 报告所列候选，仓库 HEAD 为 `3a0687922ee2eb689b105480f9aa7423c600bc21`。

| 候选文件 | SHA-256 |
| --- | --- |
| `src/server/main.js` | `497f23d2f86e0e4b38da694ca5adfca1bf0b0ae1e865a49dba1f34ecbb2945d2` |
| `src/server/credential-key.js` | `6b54cdd5f37fdddcf1e254bce3042ccbd3fd814d79e5cb0eda6e7b19a112ee0f` |
| `tests/integration/platform/839-local-credential-key.test.mjs` | `7d63b309238d63cf2a3e452cabe06ad8bea875b7569bb21e26225983a50d80ae` |
| `artifacts/closing-8/credential-key-report.md` | `2cf7393a0e36a34596dd23e5422864c355f63da3ccd8856faaf1045727ef7974` |

## F-01 · seq 证据归属失真，仍阻断（`REVIEW.md` §1.1）

- **文件名与归属快照已修正。** `node tools/export-contract.mjs --seqs 839 --out artifacts/closing-8/review-r2.md` 退出码 `0`，实际输出 `SNAPSHOT modules=461 seq=271/1 missing=0 state=21 out=artifacts/closing-8/review-r2.md`。快照的 `seqNeed=[839]`、`seqMissing=[]`，`seqTests[839]` 包含 `tests/integration/b12/839-legacy-p-auth-entry.test.mjs` 和 `tests/integration/platform/839-local-credential-key.test.mjs`，`seqTests` 中 842 键已消失。快照取证后，唯一获准写入的路径用于保存本报告。
- **用例名和交付报告仍指向错误的 seq。** `node --test tests/integration/platform/839-local-credential-key.test.mjs` 退出码 `0`，实测 `1 test / 1 pass / 0 fail`，Node 测试输出的用例标题为 `842 main.js starts Pixiv and Danbooru login using the same local key after restart`，对应测试文件第 73 行。`artifacts/closing-8/credential-key-report.md:19` 仍引用 `--seqs 842` 及 r1 的快照统计，第 23 行把该用例列为 842 的回归证据，并把 839/840 都记作 `PF-014`。
- **原件与账目给出不同归属。** `ledger/rules.jsonl:839`、`:840`、`:842` 对应原件 `02_现行规则原件_已修正/PF_CURRENT.json:1` 的 `PF-011`（P 旧浏览器认证及统一登录入口）、`PF-012`（D 源登录失效处理入口）、`PF-014`（K 源独立账号与 403 诊断）。`artifacts/B12/fill.json:99` 登记 842 为待依赖，去向 `@B02`。本用例第 79–87 行覆盖 P、D 登录发起和本地密钥重启复用，实际验证到浏览器可用性检查。

闭合条件为统一第 73 行的用例名和交付报告第 19、23 行的运行证据归属至 `839/PF-011`，报告可记录 D 的伴随回归。复跑后以实际用例标题及 839 快照核对。

## 直接调用链与门禁

生产文件指纹与 r1 一致，`src/server/main.js:132` 是 `src/server/credential-key.js:11` 唯一调用点。密钥文件管理集中在该模块，归属快照中该模块状态登记为 `[]`，两文件的本轮候选沿用 r1 的接口与装配。定向回归通过，涵盖 P 受控登录成功及密文持久化、P/D 会话、退出和配置覆盖。命令 `node --test tests/integration/b12/839-legacy-p-auth-entry.test.mjs tests/integration/platform/sessions.test.js tests/integration/lifecycle/1105-exit.test.mjs tests/unit/platform/config-boundary.test.js` 退出码 `0`，`27 tests / 27 pass / 0 fail`。

| 独立检查 | 实际输出 |
| --- | --- |
| `src/`、`tests/` 按提交钩子后缀检查超过 20,000 B 的文件 | `CODE_COUNT=0`，`src/server/main.js` 为 `19945 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1871` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY` |

本轮阻断共 1 条，沿用 F-01。定向测试及四项校验通过。

CLOSING8_AUDIT_R2: FAIL
