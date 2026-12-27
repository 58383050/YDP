# 端口卡片与平台账号管理中心统一

2026-12-13，基线 `9525639`，执行席自测。未部署、未改生产数据库、未做启动迁移。测试使用临时 SQLite 库、模拟站点、回环 HTTP 服务和系统 Chrome。未修改规则账、冻结原件或其他在途工作。

## 复现与处理

旧入口按是否传入 port 分流，卡片验证成功只写 port_account，平台账号的凭据与在线核验事实没有更新。原集成测试中 7911 手动绑定 777，7912、7913、7914 分别导入 777、888、999。先改期望后运行 `node --test --test-name-pattern=7912 tests/integration/platform/1098-account-port-binding.test.mjs`，1 fail，后三口 savedAccountUid 实际均为 null。Chrome 初次有效复现显示「独立登录 777 pixiv-user重新登录退出保存备注」。

现在 P、D 两个入口都经 savePlatformSession。站点确认 UID 后在同一事务内按平台和 UID 更新账号、加密保存唯一 Cookie、按需绑定端口。提交后才登记核验事实、激活会话并通知组合根。端口行不存 P/D 的 Cookie、IV、UID 或用户名。端口备注和加密邮箱仍是卡片元数据。重登同一 UID 会更新其全部绑定口使用的凭据。账号中心的校验代理选择仍只指定核验线路。

卡片和账号中心都可解绑，解绑保留账号及其他端口。已占用端口须先解绑再换号。停用删除该账号的凭据和关联绑定。并发测试初次发现停用 777 会连带取消 7913 的 888，现按验证返回的 UID 排除已停用账号的迟到结果。另一项红态为账号中心未打开时 7911 仍显示「777 old平台绑定 · 暂无可信状态」，现同页同平台同 UID 的卡片会重新读取服务端数据。没有跨标签页同步。

[选择] 沿用账号中心已有的 P/D 范围，Y 8377 保留原有卡片入口，遵守 841 无 Y 平台独立登录入口。另一种做法需要扩展账号中心的平台范围。既有 P/D 独立密文不再参与读凭据或授权，也不会自动转为可信登录。升级后这种旧端口需重新导入一次，或从账号中心绑定已保存的有效账号。显式操作将替换旧端口行，不自动推断哪个旧 Cookie 有效。

## 义务与证据

| seq | 实现位置 | 可运行证据 |
|---|---|---|
| 1098、1096 | src/server/platform/accounts/login.js:141、167，repository.js:86、125 | tests/integration/platform/1098-account-port-binding.test.mjs:71、181、211，覆盖同 UID 更新、四口绑定、无凭据副本、绑定失败回滚。tests/unit/platform/accounts-repository.test.js 核身份白名单 |
| 504、262、654 | src/server/platform/routes.js:23、62、93，src/web/dashboard/PortAccount.vue:11、58、62，src/web/platform/AccountPanel.vue:119 | tests/e2e/dashboard/1098-port-account-note.spec.js:63 从旧账号未知态起步，7912 导入后双卡有效，中心仅一行 777，解绑 7912 无需刷新。262-source-ports-and-gallery-import.spec.js:30、85 覆盖十卡及失败重试 |
| 1097 | login.js:129、137、337 | tests/integration/platform/1097-port-disable.test.mjs:5，停用与验证竞争。1098-account-port-binding.test.mjs:181 核停用后同 UID 两口清空、另一 UID 保留 |
| 90、92、239 | src/server/main.js:162，src/server/platform/authorization.js:32 | tests/integration/platform/1098-port-credentials.test.mjs:15、68、115，核目录、详情、失效与出口观测。全池重验原先对新口观测为 []，修复后为 [7911]。tests/integration/crawl/1098-catalog-start.test.mjs 的 239 旧密钥共享节点场景 |
| 839、1099 | login.js:200、272，原系统浏览器与恢复入口 | tests/integration/platform/839-local-credential-key.test.mjs 的 main.js 重启核验，sessions.test.js 的 1099 路由检查，tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js 的 403 后显式重试 |

## 验证记录

本轮按派单运行相关单元、集成和浏览器回归，未跑全仓。临时目录为 `D:/tmp/uport-dhOXsg`。下列 PowerShell 命令从项目根执行。首次扩围发现重启用例还在断言旧字段，已改为核对 bound 和 savedLoginState。835 的模拟 challenge 因环境代理绕开 MockAgent 而收到 ok，单独复现后只在测试进程给 NO_PROXY 增加模拟站点，原断言不变，复跑通过。

```powershell
$env:NO_PROXY+=',www.pixiv.net'
node --test --test-concurrency=1 "tests/unit/platform/**/*.test.*js" "tests/integration/platform/**/*.test.*js" tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/closing29/1098-f02-reauth-resume.test.mjs tests/integration/b12/837-account-panel-field-surface.test.mjs tests/integration/b12/841-no-y-standalone-login.test.mjs
```

实测 `tests 300 / pass 299 / fail 0 / cancelled 0 / skipped 1`，耗时 68.97 秒。唯一跳过为 r5 B1 的无监听端口测试，所有候选口均被占用，未停止外部服务制造空口。7912 和本轮新增用例全部执行。

Chrome 使用项目配置的 chromium 项目。选中的用例都自建隔离服务，临时配置继承项目 Playwright 配置，将 testDir 指向仓库 tests/e2e，关闭额外的默认 webServer。最初一次测试脚本被 PowerShell 管道替换了中文，已用 UTF-8 修正并重跑取得上述有效红态。十卡与重试用例的旧模拟在打开浏览器后直接宣告成功，已按实际流程提交 Cookie 并核对解绑请求。跨用例的进程会话在预置未知态前清除。

```powershell
$tmp='D:/tmp/uport-dhOXsg'
$env:R275_DATA_DIR="$tmp/data"
$env:R275_LIBRARY_ROOT="$tmp/library"
$env:R275_E2E_WEB_ROOT="$tmp/web"
$env:R275_E2E_SCREENSHOTS="$tmp/shots"
node node_modules/vite/bin/vite.js build --outDir "$tmp/web"
node node_modules/@playwright/test/cli.js test --config "$tmp/isolated.mjs" dashboard/1098 1098-account-port-binding dashboard/262-source-ports-and-gallery-import --workers=1 --output="$tmp/isolated-pw"
```

Vite 构建成功。Chrome 最终 `11 passed (21.8s)`。临时配置内容如下。

```js
import config from 'file:///D:/program%20files/tools/codeg-YDP/playwright.config.js';
export default {...config, testDir:process.cwd()+'/tests/e2e',webServer:undefined};
```

| 门禁 | 实测输出 |
|---|---|
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS_PACKAGE_CHECKS_ONLY，102 文件，G 536，nonG 572 |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B02`，另跑 B03、B04 | PASS BATCH-TABLE B02、B03、B04 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=2165 |
| `node tools/export-contract.mjs --seqs 90,92,262,504,654,1097,1098 --out D:/tmp/uport-dhOXsg/contract.json` | SNAPSHOT modules=529 seq=383/7 missing=0 state=33 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | 无输出 |
| src、tests 递归按钩子代码后缀筛选 Length 大于 20000 | CODE_COUNT=0，main.js 19966 B |

快照只按测试文件名前缀收录。扩大检索时 239、1096、1099 在其他前缀或无前缀文件内，实际测试位置见上表。1097 新增独立前缀用例。未改终局矩阵，未作独立审核结论。

## 第 2—5 项自证

2. **模块化**。账号仓储负责持久化和关联查询，登录域持有核验流程，路由复用 loginStateOf，授权模块判断哪个口需要重新观测，组合根传入变化端口。UI 只走 API 和根事件，销毁时解除订阅。删除端口关联问题时，绑定查询、端口变更通知与界面绑定操作一并失效。无新增继承或模块级状态，停用标记随已登记的 login-flows 生命周期释放。体积机检为零超限。
3. **禁止补丁套补丁**。P/D 只有一条会话保存路径和一份平台凭据，端口通过账号外键取用。已去掉独立 UID 列表与本地密文回退，没有启动时改库或事后合并。
4. **不添加无对象的校验**。保留真实的端口占用、错 UID 解绑、停用竞争及事务失败约束，均有对应测试。删除失去调用方的通用独立凭据写入口和单独取消接口。Y 入口仍由 8377 使用。
5. **修改空间**。平台和 UID 唯一性沿用原账号约束，登录状态两处展示共用同一判定。7911 至 7918 共用端口映射与组件，无逐口分支。账号刷新与解绑不复制 Cookie 或维护第二套前端登录事实。
