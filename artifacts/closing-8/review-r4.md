# CLOSING-8 凭据密钥修复独立审核 r4

范围为 `artifacts/closing-8/review-r3.md:12` 的 F-01、B12 `839 / PF-011` 的证据归属及代码体积。候选 HEAD 为 `3a0687922ee2eb689b105480f9aa7423c600bc21`。

| 候选文件 | SHA-256 | 与 r3 比较 |
| --- | --- | --- |
| `src/server/main.js` | `497f23d2f86e0e4b38da694ca5adfca1bf0b0ae1e865a49dba1f34ecbb2945d2` | 一致 |
| `src/server/credential-key.js` | `6b54cdd5f37fdddcf1e254bce3042ccbd3fd814d79e5cb0eda6e7b19a112ee0f` | 一致 |
| `tests/integration/platform/839-local-credential-key.test.mjs` | `12a6dc0ba24c47bbece22ee1ebc1c5d28467459e2d23413c13252ec21d79a517` | 一致 |
| `artifacts/closing-8/credential-key-report.md` | `7b567fcd430f053383f0ff1cf5cb61ff62e39f1b32a10a76d8e6edaac15c360a` | 有变更 |

## F-01 已闭合

独立读取原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json:1`，并对照 `ledger/rules.jsonl:839`、`:840`、`:842` 与 `artifacts/B12/rule-table.md:22`、`:23`、`:25`。原件将 `839 / PF-011` 归于 P 旧浏览器认证及统一登录入口，将 `840 / PF-012` 归于 D 源登录失效处理入口，将 `842 / PF-014` 归于 K 源独立账号与 403 诊断。`credential-key-report.md:23` 现将用例准确归于 `839 / PF-011`，并注明 D 的登录发起为伴随回归。原报告的 seq 与规则名错配已消除。

`839-local-credential-key.test.mjs:59` 至 `:70` 通过回环 HTTP 发起登录并核对浏览器检查结果，`:73` 的用例覆盖两次启动时 P、D 都到达 `browser_not_found`，`:79` 至 `:87` 核对密钥生成和重启复用。既有 `839-legacy-p-auth-entry.test.mjs:19` 通过受控站点覆盖 P 统一入口认证成功、账号转 `valid` 和凭据密文落库。本轮验证使用受控环境。

生产文件与用例和 r3 指纹一致。`src/server/main.js:132` 通过唯一导出 `loadLocalCredentialKey(dataDir)` 装配本地密钥。`src/server/credential-key.js:11` 集中承担密钥文件读取、生成和发布。模块以磁盘读取结果判定文件有效性，无新增继承或模块级可变状态。本轮增量未发现阻断。

## 独立验证

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/platform/839-local-credential-key.test.mjs tests/integration/b12/839-legacy-p-auth-entry.test.mjs` | 退出码 `0`，`2 tests / 2 pass / 0 fail` |
| `node tools/export-contract.mjs --seqs 839 --out artifacts/closing-8/review-r4.md` | 退出码 `0`，`SNAPSHOT modules=461 seq=271/1 missing=0 state=21`。`seqNeed=[839]`、`seqMissing=[]`，`seqTests[839]` 为上述两条测试文件。取证后在同一路径写入本报告。 |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File`，按 `.git/hooks/pre-commit:18` 的代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js` 为 `19945 B` |

观察项。`credential-key-report.md:19` 仍记全仓索引总数 `272/1`，本轮实测 `271/1`，与 r3 实测一致。839 的快照映射和测试均通过，沿用 r3 的非阻断判定。本轮独立执行上述两条 839 用例。

CLOSING8_AUDIT_R4: PASS
