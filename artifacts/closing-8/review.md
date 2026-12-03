# CLOSING-8 凭据密钥修复独立审核

## 候选与范围

审核对象为 `artifacts/closing-8/credential-key-report.md`、`src/server/main.js`、`src/server/credential-key.js` 及 `tests/integration/platform/842-local-credential-key.test.mjs`。对照基线为 `3a0687922ee2eb689b105480f9aa7423c600bc21`，以下为候选文件 SHA-256。

| 文件 | SHA-256 |
| --- | --- |
| `src/server/main.js` | `497f23d2f86e0e4b38da694ca5adfca1bf0b0ae1e865a49dba1f34ecbb2945d2` |
| `src/server/credential-key.js` | `6b54cdd5f37fddcf1e254bce3042ccd3fd814d79e5cb0eda6e7b19a112ee0f` |
| `tests/integration/platform/842-local-credential-key.test.mjs` | `7d63b309238d63cf2a3e452cabe06ad8bea875b7569bb21e26225983a50d80ae` |

## 独立运行

- 在临时工程副本连跑两次 `node src/server/main.js`，无预加载、无 `config.json`、无 `R275_CREDENTIAL_KEY` 或 `R275_DATA_DIR`，仅指定回环端口。实际输出 `health=200,200 .data/credential.key bytes=64 same_bytes=true exits=0,0`。
- 独立回环探针以 `POST /api/platform/login` 发起并用 `GET /api/platform/login/<flowId>` 查询。浏览器发现隔离为未安装，验证止于浏览器检查。基线与候选均从应用自己的 `/api/exit` 正常退出。

| 启动 | Pixiv 发起及终态 | Danbooru 发起及终态 | 默认密钥文件 |
| --- | --- | --- | --- |
| 基线 `main.js` | HTTP 200，发起及终态均 `credential_key_missing` | HTTP 200，发起及终态均 `credential_key_missing` | 不存在 |
| 候选首次启动 | HTTP 200，发起无错误码，终态 `browser_not_found` | HTTP 200，发起无错误码，终态 `browser_not_found` | 生成 64 字节小写十六进制文本 |
| 候选重启 | HTTP 200，发起无错误码，终态 `browser_not_found` | HTTP 200，发起无错误码，终态 `browser_not_found` | 与首次启动逐字节一致 |

`node --test tests/integration/platform/842-local-credential-key.test.mjs tests/integration/platform/sessions.test.js tests/integration/lifecycle/1105-exit.test.mjs tests/unit/platform/config-boundary.test.js` 退出码 `0`，`27 tests / 27 pass / 0 fail`。

## F-01 · 回归用例归属错误（`REVIEW.md` §1.1）

`ledger/rules.jsonl:842` 和 `artifacts/B12/fill.json:99` 将 842 对应到 `PF-014`。原件 `02_现行规则原件_已修正/PF_CURRENT.json:1` 的义务为「K源独立账号与403诊断」，`FS_CURRENT_EFFECTIVE.json:53` 的 `FS010` 要求实现前完成 403 可用性验收。`tests/integration/platform/842-local-credential-key.test.mjs:73` 的用例只验证 P/D 启动与密钥复用。

复跑 `node tools/export-contract.mjs --seqs 842 --out <临时快照路径>`，实际输出 `SNAPSHOT modules=461 seq=272/1 missing=0 state=21`，快照字段如下。

```json
{"seq842":["tests/integration/platform/842-local-credential-key.test.mjs"],"seqMissing":[]}
```

`tools/export-contract.mjs:78` 按文件名前缀自动建立归属，报告第 23 行的文字说明无法改变该映射。改正用例文件名和报告中的归属，再用快照核对。现行 P/D 登录相关条目为 `839/PF-011`、`840/PF-012`、`954/FS006` 与 `955/FS007`。842 的 Konachan 验收仍按现有账目归 `@B02`。

## 实现核对

`src/server/config.js:39` 保留环境变量覆盖配置文件的顺序。`src/server/main.js:132` 在正常启动中补齐缺省密钥，并经现有账号服务完成注入。`src/server/credential-key.js:11` 是密钥文件管理的唯一导出，调用方只有组合根。移除本地密钥文件职责，模块全部输出随之失效。模块使用函数组合，无新增继承、模块级可变状态或对其他模块的内部引用。

密钥读取、格式校验和首次发布集中于该模块。格式校验面向磁盘内容，发布冲突由 `fs.linkSync` 的 `EEXIST` 分支读取已发布密钥。首次发布依赖文件系统支持硬链接，当前审核环境已实测通过。登录及凭据加解密继续由账号服务处理。

## 门禁

| 命令或检查 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1871` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY` |
| `src/` 和 `tests/` 按钩子代码后缀检查 | `CODE_COUNT=0`，`src/server/main.js` 为 `19945 B` |

本席显式扫描 `tests/unit` 与 `tests/integration` 中的 `.test.js` 和 `.test.mjs`，执行 `node --test --test-concurrency=1 "tests/unit/**/*.test.js" "tests/unit/**/*.test.mjs" "tests/integration/**/*.test.js" "tests/integration/**/*.test.mjs"`，退出码 `0`，`2531 tests / 2530 pass / 0 fail / 1 skipped`。交付报告中的 2647 是其默认发现口径。

默认密钥生成、重启复用与 P/D 登录发起均通过独立验证。F-01 的 seq 证据归属错误阻断本轮审核。

CLOSING8_AUDIT: FAIL
