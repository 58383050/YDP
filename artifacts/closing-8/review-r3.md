# CLOSING-8 凭据密钥修复独立审核 r3

B12 · seq 839。基线为 `artifacts/closing-8/review-r2.md` 的 F-01 及候选指纹。当前 HEAD 为 `3a0687922ee2eb689b105480f9aa7423c600bc21`。

| 候选文件 | SHA-256 | 与 r2 比较 |
| --- | --- | --- |
| `src/server/main.js` | `497f23d2f86e0e4b38da694ca5adfca1bf0b0ae1e865a49dba1f34ecbb2945d2` | 一致 |
| `src/server/credential-key.js` | `6b54cdd5f37fdddcf1e254bce3042ccbd3fd814d79e5cb0eda6e7b19a112ee0f` | 一致 |
| `tests/integration/platform/839-local-credential-key.test.mjs` | `12a6dc0ba24c47bbece22ee1ebc1c5d28467459e2d23413c13252ec21d79a517` | 有变更 |
| `artifacts/closing-8/credential-key-report.md` | `2ef7c4880ea562637adadf4a122b25a41dc534c903f7a8bbe18f51495a8a93e9` | 有变更 |

## F-01 · 交付报告中的 seq 证据归属仍失真

**阻断 1 条，沿用 F-01（`REVIEW.md` §1.1）。** `artifacts/closing-8/credential-key-report.md:23` 已将用例证据编号改为 839，同一句仍将「seq 839/840」共同标为「PF-011（K 源独立账号与 403 诊断）」。独立读取 `_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json:1` 中三个 ID 的 `feature`，与 `ledger/rules.jsonl:839`、`:840`、`:842` 及 `artifacts/B12/rule-table.md:22`、`:23`、`:25` 逐项对照，结果如下。

| seq | 规则 ID | 原件 `feature` |
| --- | --- | --- |
| 839 | `PF-011` | P旧浏览器认证及统一登录入口 |
| 840 | `PF-012` | D源登录失效处理入口 |
| 842 | `PF-014` | K源独立账号与403诊断 |

用例文件和第 73 行标题已对齐 839。第 59–70、79–87 行断言 P/D 通过统一端点发起登录，两次启动均到达浏览器可用性检查，且本地密钥内容一致。D 的登录发起是伴随回归。该用例的取证边界止于 `browser_not_found`，现有 839 用例另覆盖受控 P 登录成功和凭据密文落库。

闭合所需证据为交付报告把本用例准确归于 `839/PF-011`，并按断言边界描述 D 的伴随回归。报告第 19 行调用参数已改为 `--seqs 839`，所列全仓索引总数 `272/1` 与本席实测 `271/1` 有差异，实际 839 映射见下表。该计数差异未形成独立阻断。F-01 的归属错误已连续三轮未闭合，按 `REVIEW.md` §4.1 触发熔断，交由主控按原件厘清报告归属后分诊。

## 独立验证

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test tests/integration/platform/839-local-credential-key.test.mjs` | 退出码 `0`。标题 `839 main.js starts Pixiv and Danbooru login using the same local key after restart`。`1 test / 1 pass / 0 fail` |
| `node --test tests/integration/b12/839-legacy-p-auth-entry.test.mjs tests/integration/platform/sessions.test.js tests/integration/lifecycle/1105-exit.test.mjs tests/unit/platform/config-boundary.test.js` | 退出码 `0`。`27 tests / 27 pass / 0 fail` |
| `node tools/export-contract.mjs --seqs 839 --out artifacts/closing-8/review-r3.md` | 退出码 `0`。`SNAPSHOT modules=461 seq=271/1 missing=0 state=21 out=artifacts/closing-8/review-r3.md`。`seqNeed=[839]`、`seqMissing=[]`，`seqTests[839]` 恰含 `tests/integration/b12/839-legacy-p-auth-entry.test.mjs` 和 `tests/integration/platform/839-local-credential-key.test.mjs`，842 键缺席 |
| `src/`、`tests/` 按提交钩子代码后缀扫描 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js` 为 `19945 B` |
| `node tools/verify-batch-plan.mjs` | 退出码 `0`。`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出码 `0`。`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | 退出码 `0`。`PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | 退出码 `0`。`PASS ZERO-READER keys=1871` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出码 `0`。`PASS_PACKAGE_CHECKS_ONLY` |

快照在唯一获准写入的报告路径生成，取证后由本报告替换。本轮独立运行范围为上表，交付报告的全仓串行测试统计为执行席记录。

## 直接调用链

候选生产文件与 r2 指纹一致。`src/server/main.js:132` 是 `src/server/credential-key.js:11` 唯一生产调用点。显式密钥仍由 `src/server/config.js:39` 按环境变量、配置文件顺序读取，组合根仅在缺少显式密钥时调用本地密钥函数。该模块的导出只用于获取本地密钥，文件名、读取校验和生成发布集中在该模块。快照与源码核对显示该模块无模块级可变状态，源码无新增继承。定向回归通过，本轮无新增阻断。

CLOSING8_AUDIT_R3: FAIL
