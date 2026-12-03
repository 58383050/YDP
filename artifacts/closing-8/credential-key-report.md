# CLOSING-8 凭据密钥修复

## 根因与修复

`src/server/config.js:39` 读取环境变量和配置文件。两者都缺失时，原 `main.js` 将 `undefined` 注入账号服务，Pixiv 与 Danbooru 走到 `src/server/platform/accounts/login.js:119` 就返回 `credential_key_missing`。

`src/server/main.js:132` 在正常启动时按环境变量、配置文件、本地密钥的顺序取值，并使用数据库启动阶段已建立的数据目录。默认文件为 `.data/credential.key`，重启直接复用。[选择] `src/server/credential-key.js:11` 使用 32 字节随机值和同目录硬链接发布。密钥写完并刷新后才发布，抢先发布的密钥由后启动方复用。文件损坏或读写失败会中止启动并给出错误。首次发布需要数据目录所在文件系统支持硬链接。

## 运行证据

`node --test tests/integration/platform/839-local-credential-key.test.mjs`

- 红态 `1 fail`，Pixiv 发起响应实测 `credential_key_missing`。
- 绿态真实启动 `main.js` 两次，两次均通过回环 HTTP 对 Pixiv（P）和 Danbooru（D）发起登录，均到达浏览器可用性检查，重启前后密钥内容一致。测试隔离本机配置并模拟浏览器未安装，因此该检查预期返回 `browser_not_found`。实站登录与账号绑定未执行。
- 账号会话、退出链与配置定向回归 `35 tests / 35 pass / 0 fail`。
- `node --test --test-concurrency=1` 退出码 `0`，`2647 tests / 2646 pass / 0 fail / 1 skipped`。较早一次全仓运行中，B11 `1080-no-title-sync` 在读取 `work_id` 时失败。单独复跑和最终全仓运行均通过该用例。
- `CODE_COUNT=0`，`src/server/main.js` 为 `19945 B`。
- 四校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1871`。
- 需求包离线校验 `PASS_PACKAGE_CHECKS_ONLY`。`export-contract.mjs --seqs 839` 生成快照，`modules=461 seq=272/1 missing=0 state=21`。

## 范围与结构自证

- 派单编号 839 的回归证据见 `tests/integration/platform/839-local-credential-key.test.mjs:73`。B12 账面原 seq 839（PF-011 P旧浏览器认证及统一登录入口，含 D 源登录发起伴随回归）
- 模块化。`main.js` 通过 `loadLocalCredentialKey(dataDir)` 装配，密钥模块管理本地密钥文件。依赖单向，模块无继承和模块级可变状态。
- 单一权威实现。密钥文件路径、读取、首次生成、发布规则集中在密钥模块，`loadConfig` 保有显式配置的取值顺序。
- 校验与调用面。密钥模块唯一公开函数由正常启动直接调用。格式校验作用于可能损坏的磁盘文件，发布冲突处理对应文件系统的 `EEXIST`。
- 修改空间。密钥存放及创建策略集中在一个文件，平台请求、凭据加解密和 UI 仍走各自既有入口。
