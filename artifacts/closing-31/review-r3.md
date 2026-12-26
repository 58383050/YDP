# CLOSING-31 独立审核 r3

基线为同席 `artifacts/closing-31/review-r2.md`。本轮复核 F-01、F-03、F-07、F-08 的根因，以及 `rem-r2.md` 改动和直接消费方。全仓串行测试已启动。

## 一、问题复核

### F-01 · 主页证据恢复已通过，同一平台主页的判据仍分叉

**未关闭（REVIEW §1.1、§1.4，最高要求 1、3、5）。** 对现行 R275 已存 UID 写入与本轮写入做了独立对照。通过同一个 `createIdentifyRoutes` 入口，分别使用当前 HEAD 和候选的 `input-resolve.js` 识别 UID 12345，源站边界返回同一 UID。两份内存 SQLite 都由当前 `listArtistPanel` 读取，得到 `base strong false cross_link https://www.pixiv.net/users/12345` 和 `candidate strong false homepage_link https://www.pixiv.net/users/12345`。真实主页恢复，作品 `/artworks/12345`、其他 UID 和无证据账号仍无链接。

本轮新增的 `src/server/platform/profile.js:90–104` 只用 `pixivUidOf` 识别路径，跳过同文件 `:55–73` 已实行的可信主机限制和测试路径的同源约束。将 `cross_link` 分别设为 `https://not-pixiv.example/users/12345` 和 `https://not-pixiv.example/profile/P/12345`，已有 `parseHomepageUrl(url, 'https://www.pixiv.net')` 均返回 `null`，新 `isAccountHomepage` 均返回 `true`，经生产投影 `src/server/identity/account-homepage.js:14` 变成 `homepageUrl`，随后 `SourceButtons.vue:22` 用作链接。该探针验证的是进入面板的已存证据分类。标准 UID 写入端的正例仍是可信站点。新读取点应服从同一主页核对规则，保留已存合法证据，同时覆盖错误主机、作品及其他 UID 的负向用例。

### F-03 · 桌面启动入口已准入，npm 恢复入口仍被截断

**未关闭（REVIEW §1.1、§1.2、§1.3、§1.4，最高要求 1–4）。** `src/server/main.js:57–73` 已把真实 JXL 预检放在正常模式监听与发出就绪地址之前。`80-desktop-entry-jxl.test.mjs` 的缺失/可用正反例通过。文档的显式解码器配置也已通过独立复跑，结果见门禁节。

`package.json:12` 仍先执行 `tools/check-jxl-decoder.mjs`，然后才运行 `main.js`。解码器缺失时，命令在 `db-bootstrap.js` 区分正常态和恢复态前退出，违反本次交付说明 `docs/jxl-runtime.md:19–22` 的恢复模式边界，破坏既有 seq 773 的用户恢复路径。复现用临时库写入一个损坏的 SQLite 文件，`PATH` 只保留 Node 和 System32，清除 `R275_JXL_DECODER`。执行真正的 `npm start --silent` 得到 `code=1, stdout="", stderr=JXL_DECODER_UNAVAILABLE command=ffmpeg reason=ENOENT`。相同库和环境，通过桌面启动器使用的 `node src/server/main.js` 加 IPC 启动，收到就绪 URL，`GET /api/health` 返回 `200`、`status=db_corrupt`。解码器可用时，npm 则按 `package.json:12 → check-jxl-decoder.mjs:7 → main.js:61` 先后运行两次同一真实探测。

`src/server/image/jxl-decoder.js:10` 还把启动读入的 `Buffer` 作为公开常量导出。它是可写的共享模块值，快照中未登记 `@state-holder`，`tools/check-jxl-decoder.mjs:13` 仅需字节数。`:25` 的 `probeJxlDecoder` 生产中只供模块内部的准入调用，公开导出由测试读取。二者应按真实运行调用面收口，保留独立预检命令及正常/恢复模式的共同启动判定。

### F-07 · 默认缩略档可读时恢复，损坏的缩略档仍会掩盖有效样本

**未关闭（REVIEW §1.1、§1.2，最高要求 1、5）。** 真实缓存、清单和 `localOnly` 路由已能传递同一个 `thumb` 或 `sample`。`src/server/restore/routes.js:17–18` 选变体用 `cache.has`。该接口在 `src/server/cover/cache.js:120–130` 只查索引和二进制文件存在，路由则经 `cover/routes.js:46–48` 消费 `cache.read`。一份已存在的有效 `sample` 因此可被无法读出或无法解码的 `thumb` 挡掉，违反 G-CAND-524 的「显示已有可信缓存」。

- 用真实缓存写入两个 `p0` 变体。初始清单为 `thumb`，两个只读 URL 都返回 200。清空临时目录内 `thumb` 的元数据后，清单仍报 `thumb`，实际 `localOnly&variant=thumb` 返回 404，同页 `sample` 返回 200、97 字节，生成器调用 0 次。
- 另以真实回环图源、封面生成器、缓存与补回路由复核实际取图路径。`/sample` 产生可解码 442 B 图像，`/preview` 返回能读出元数据但像素截断的 264 B JPEG。两个默认生成请求均返回 200，补回清单选 `thumb`。本地读出的 `thumb` 返回 200 但完整解码报 `download_integrity_rejected`，同一作品 `sample` 完整解码通过。补回清单与本地读取没有新增源站请求。`RestoreCard.vue:7–15` 在图片错误时只显示占位。即使有另一份可靠缓存，该卡也不会显示。

Chrome 158 单独挂载候选 `RestoreCard.vue`，接入同一套真实回环路由，并按 `RestoreGrid.vue:6` 的作品身份保持同一卡实例。首读 `thumb` 得 404 并显示占位，再取清单已返回 `sample`，卡内仍为 `placeholder=true, images=0`。浏览器没有发出 `sample` 的 GET，因为 `broken` 仍拦住 `RestoreCard.vue:7`。两个阶段生成器调用均为 0。

整改需让可用性的定义与实际读出一致，保留同一作品和页面边界、原图缺失事实以及零远程请求。覆盖优先档有效、优先档失效而另一档有效、两档均不可用。

### F-08 · 重解码与死字段已删除，文件分类仍重复读取同一输入

**未关闭（REVIEW §1.4，最高要求 3–5）。** `src/server/cover/fetcher.js:104–139` 的远端成功结构必带 `input`，`renderCover` 直接消费它。`src/server/image/format.js:397–409` 的 `decodeImage` 只返回 `{input, meta}`，封面、相似度和 `decodeProbe` 都有实际消费。上轮两项死分支/死字段已清除。

文件入口 `format.js:428–434` 先打开文件运行一次 `sniffSource`，对原生格式再打开同一文件进入 `classifyImageSource`。该分类器在 `:359–365` 先经 `isAnimatableSource` 嗅探一次（`:305–306`），再直接嗅探一次。JXL 适配分支则因重新调用缓冲的 `decodeProbe` 重做同一内容嗅探和能力判定。独立对临时 2×2 PNG 运行 `decodeFileProbe`，记录标准 `fs.openSync` 和 `fs.readSync`，得到 2 次同步打开，同一偏移的头部读取 `[0,12]` 实际发生 3 次。对同一 JXL 夹具实测先读 12 B 头，再整读 67 B 重走准备路径。已有测试只计 `classifyImageSource` 的声明和引用，未观察该入口的重复判定。应先生成一份分类结果供动图策略、能力选择、缓冲及流式装配消费，同一文件不需多个分类入口。

## 二、候选、定向验证与账目

- 基座 `52c76def03e804217575200a8f53b1025c9f8023`。指纹覆盖相对 HEAD 的相关源码、测试、JXL 启动与说明、五批账目、矩阵、施工报告及快照，排除截图和运行日志。按排序后的相对路径和逐文件 SHA-256 计算，67 文件，`27850909f5f9d4b6886aa58640a4588356474e23367a16fce2d211e6976cb447`，开审与收尾一致。
- 独立跑主页绑定、桌面入口、补回卡片网格和只读缓存、真实缺图清单及样本图变体，`20 tests / 20 pass / 0 fail / 0 skipped`。静态格式与重开画师的封面排程回归 `11 tests / 11 pass / 0 fail / 0 skipped`。
- 显式配置复验在 Windows System32 PATH 下通过绝对路径指定 FFmpeg。`node tools/check-jxl-decoder.mjs` 输出 `JXL_DECODER_READY … bytes=67`，退出 `0`。`node --test --test-concurrency=1 tests/integration/image/80-static-jxl-chain.test.js` 为 `3 tests / 3 pass / 0 fail`。高清坏 JXL 502 与完整样本 200 仍通过。
- 共享探针实测 `Object.isFrozen(JXL_PROBE_BYTES) === false`。在一次性 Node 进程中修改一个字节，再经第二次导入读取，得到 `sameObject=true, before=255, after=0`。写入只发生在探针进程内存。
- 在内存截取现有 `tools/export-contract.mjs` 输出，使用同一组 `5,8,80,461,463,464,503,521,532,533`，得到 `SNAPSHOT modules=509 seq=311/10 missing=0 state=29`，与 `rem-r2-contract-snapshot.json` 逐字段一致。`profile.js` 新增的生产消费方为主页证据投影，`restore/routes.js` 的生产消费方为 HTTP 组合层。无新增继承。JXL 探针的可变公开值见 F-03。
- CSV 555 条、555 个不同 ID。G-CAND-05、08、86、482、524、553 六行的实现位置、验收计划、证据和状态与五个 `fill.json` 逐字段相同。B05/B06/B07/B10/B11 再生批次表均通过，六行仍记为 `已实现`。本报告中的反证继续阻断对应义务的终态采信。

## 三、全仓门禁

- 首次运行继承了会话 `HTTP_PROXY`、`HTTPS_PROXY`。`src/server/platform/http-get.js:70–75,92–96` 对环境代理使用单独 dispatcher，绕过 831/835 夹具的全局 MockAgent，也绕过 1066 夹具替换的 `fetch`。出现与夹具冲突后停止本次运行。仅在验证子进程内清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY`、`NODE_USE_ENV_PROXY`，三个失败组以相同测试文件复跑得到 `11 tests / 11 pass / 0 fail`。随后在同样进程环境运行全仓串行门禁。
- `node --test --test-concurrency=1 --test-reporter=spec` 独立全仓复跑结束，`3008 tests / 3007 pass / 0 fail / 1 skipped`，`cancelled 0`，耗时 `1202297.5584 ms`，`NODE_TEST_EXIT=0`。
- 代码后缀体积 `CODE_COUNT=0`。最大 `tests/integration/waterfall/view.test.js` 19,926 B，`src/server/main.js` 19,879 B。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。均退出 `0`。
- `node tools/verify-batch-table.mjs` 分别核 B05、B06、B07、B10、B11，五个末行均为 `PASS BATCH-TABLE <批次>`，均退出 `0`。B07 为本轮 F-07 直接改动的账目。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2091`，退出 `0`。
- 离线原件核查 `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G 行，完成 ZIP 字节比对。

## 四、最高要求判定

1. **功能完整未通过。** F-01 的主机边界、F-03 的恢复入口，以及 F-07 的可信缓存选择仍有独立反证。
2. **模块化未通过。** 新接线使用导出函数及组合层注入，无新增继承，单文件体积通过。F-03 新增的模块级可变探针字节没有登记，公开读写边界也无法保证常量语义。
3. **禁止补丁套补丁未通过。** 主页可信范围由两个路径分别判断，启动准入重复执行，图像文件源仍重复分类，分别见 F-01、F-03、F-08。
4. **禁止无调用方与重复判定未通过。** 冗余的解码结果和覆盖分支已移除，启动探针的公开面及文件入口重复分类仍待收口。
5. **修改空间未通过。** 主页可信判据、补回卡缓存可用性与实际读出、图像分类结果仍不能各由一处维护。

CLOSING31_AUDIT_R3: FAIL
