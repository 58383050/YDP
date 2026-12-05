# CLOSING-20 整改 r4 · B04 / seq 239

## F-01.b.1 红态

`tests/integration/crawl/1098-catalog-start.test.mjs:250` 通过真实应用入口启动回环夹具。7912 的绑定用旧夹具密钥写入，启动前通过 `portCredentials(7912)` 断言得到 `{ accountUid: '777', cookies: null }`。两口使用相同节点、不同且已验证的出口。

`node --test --test-name-pattern='previous-key credentials' tests/integration/crawl/1098-catalog-start.test.mjs`（`R275_CLASH_RUNTIME_FILE=NUL`）实得 1 项失败，退出 1。查新断言期望 `[1, 0]`，实得 `[0, 1]`。目录请求 0 次，S04 两口均为 `pending`。

## 实现与绿态

核对了 `main.js` 的注入、`port-observer.js` 的两个隔离调用点及资格器对 `nodeRefs()` 的读取。观察器唯一获得的授权信息是 `isolationAccountUid(port)`。原实现对可读绑定与不可读绑定都返回同一个 UID。池内 Cookie 只在资格通过后保存，而资格本身先要进行节点比较，因此池里的资格结果不能用作比较输入。

拟在现有授权接口内检查 `portCredentials(port).cookies`，让 `isolationAccountUid` 只为有可读 Cookie 的端口返回 UID。该位置在原 `MUTATE` 以外，等待写入授权。

用 Node `registerHooks` 仅在测试子进程内装载该候选逻辑。启动集成文件 6 项全过，退出 0。旧密钥样本实得 `completed=1, pending=0`，目录请求 2 次，S04 为 `running/pending`。两口凭据均可读时，共享节点对照仍为 `completed=0, pending=1`，目录请求 0 次，S04 为 `pending/pending`。

## 门禁

本轮代码体积检查 `CODE_COUNT=0`。`verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B04`、`verify-readers.mjs` 均退出 0，末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1974`。需求包核查输出 `PASS_PACKAGE_CHECKS_ONLY`。工作树仍能复现红态，候选落盘后的全量串测待执行。

## 最高要求第 2—5 项自证

2. **模块化**。回归经真实启动、账号仓储和端口凭据读接口验证。候选位置在授权模块，现有注入接口保持 UID 或 `null` 的返回形态。两者均无需继承和模块级可变状态。
3. **禁止补丁套补丁**。夹具通过已有仓储写入绑定。候选复用既有解密结果，将凭据可读性留在授权读取边界。观察器继续通过 `comparableNodeRefs` 提供节点比较集合。
4. **禁止给不存在的东西加判定、校验**。期望行为覆盖真实的解密失败分支。候选收紧现有 `isolationAccountUid` 的返回条件，调用点为观察器的节点比较和 S04 投影。
5. **必须留下良好的修改空间**。绑定 UID 与 Cookie 由既有 `portCredentials` 一次读取。资格核验和 S04 的节点隔离继续消费同一比较集合。
