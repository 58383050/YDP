# 手动识别 Y、D 画师标签网址

2026-12-13，工作树基线 `69e61197f2bd94ab34c6689c0a49f633d6543ce8`。本轮对应 seq 835 的输入归一、seq 10 的手动识别入口及 seq 1098 的关联查找。保留工作树原有修改。

## 复现和原因

侧栏 `src/web/misc-search/artist-search.js:161,176,190–192` 将完整地址放在 url 字段中。已有画师时先预览，由用户选目标，空列表时直接请求新建。原入口只分主页和作品，Y 的 /post 和 D 的 /posts 列表均没有作品号，也不符合主页标识规则。即使返回 200，同一终点仍无法反解，结果为 uncertain 和空数组。原有 yTag、dTag 分支没有收到标签，识别在 `src/server/identity/identify.js:12` 返回。另一个缺口是手动识别路由未接入已有的单画师发现服务，绑定触发的历史回捞只负责取作品。

## 改动与证据

- 835 · `src/server/platform/source-url.js:43` 复用平台主机判定，分别匹配 /post 和 /posts。只从 URLSearchParams 取一个非空单标签。分页等其它参数不进入画师名。多个 tags 或多词不选第一项。作品页仍走作品解析。
- 10、835 · `src/server/identity/input-resolve.js:61–73,276–290` 复用平台及 UID 约束和 resolveNamedArtist。Y 查 /artist.json 的 name，D 查 /artists.json 的 search[name]。适配器精确命中画师记录后才有候选。测试 `tests/integration/identity/835-artist-tag-url.test.mjs:16,34` 走本地 HTTP、真实适配器和临时库，核请求、预览、指定目标、编码、空结果和冲突。
- 1098 · `src/server/http/routes.js:180–183`、`src/server/identity/identify.js:52–62` 接入 `src/server/main.js:381` 的 discoverArtist。[选择] 按手动识别的 Y/D 绑定结果统一触发，避免按 URL 和直接标签分两套规则。预览时还没有选定本地目标，故不在预览时发起跨站绑定。跳过和弱候选没有 account。测试同文件第 50 行验证新建后只启动一次，隔离站点 Y 710 → P 610，重复提交不再启动。两编号均为夹具数据。

## 现场核查

运行实例 GET http://127.0.0.1:3001/api/health 返回 {"status":"ok"}。另用 Node 加载修改后的 createIdentifyRoutes，生产库 .data/r275.db 只以 DatabaseSync 的 readOnly 模式打开，PRAGMA query_only 返回 1。只给 createPlatformClientFactory 读取站点配置，不传写库仓库、目标或新建标记。用原 URL 调用 handler，经实际 https://yande.re 得到以下结果。

```json
{"outcome":"ok","candidates":[{"platform":"Y","accountUid":"23887","homepageUrl":null,"displayName":"criin","strength":"strong","evidence":[{"kind":"cross_link","url":"https://yande.re/post?tags=criin"}]}]}
```

未修改生产数据库，未重启实例，未在生产上执行绑定。真实站点验证到候选为止，后续绑定和关联以隔离集成为证。

## 验证

`node --test tests/integration/identity/835-artist-tag-url.test.mjs` 改前 4 例全失败，实际 Y、D 画师请求列表均为空，发现次数为 0。改后 4/4 通过，日志含 `artist=1 changed=true retry=false`。

扩大回归首轮 221/230。环境 HTTP_PROXY、HTTPS_PROXY 使 http-get.js 的 dispatcherFor 选用显式代理，绕过旧测试的全局 MockAgent，9 个主页、作品、短链用例失败。仅在复跑的 PowerShell 子进程设置 NO_PROXY，保留显式代理用例，不改生产配置。

```powershell
$env:NO_PROXY='*'
node --test --test-concurrency=1 "tests/unit/b12/835-*.test.mjs" "tests/unit/b12/940-*.test.mjs" "tests/integration/b12/835-*.test.mjs" "tests/integration/identity/*.test.mjs" tests/integration/platform/1098-identify-egress.test.mjs tests/unit/platform/egress-whitelist.test.js
```

实际输出 `tests 230 / pass 230 / fail 0 / skipped 0`，耗时 123342.5409 ms。范围为相关单测与集成测试，未跑全仓。

改动前后需求包核验均为 PASS_PACKAGE_CHECKS_ONLY。改后 `node tools/export-contract.mjs --seqs 835 --out <临时文件>` 输出 modules=533 missing=0 state=33，seqTests[835] 含新增用例。四项校验末行如下。

| 命令 | 结果 |
| --- | --- |
| node tools/verify-batch-plan.mjs | PASS V1–V7 |
| node tools/verify-schedule.mjs | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| node tools/verify-batch-table.mjs B03 及 B12 分别执行 | PASS BATCH-TABLE B03、PASS BATCH-TABLE B12 |
| node tools/verify-readers.mjs | PASS ZERO-READER keys=2190 |

src、tests 递归检查大于 20000 B 的文件，按钩子代码扩展名统计 `CODE_COUNT=0`。不筛扩展名时有 101 个 PNG 和 2 个 JSON。四个修改过的源文件 git diff --check 通过。

## 第 2–5 项自证

2. 模块化。source-url 只解释 URL，input-resolve 负责核实身份，identify 消费绑定结果，组合根注入现有发现服务。无新增继承、模块可变状态或跨模块内部字段访问。代码文件均未超限。
3. 单一实现。复用 resolveNamedArtist、适配器精确匹配、原绑定写入及 discoverPendingArtists。未添加第二套查询、写库或补偿流程。
4. 判定有调用依据。新增导出由输入分派调用，重复参数、多词、查无、平台及 UID 冲突有负例。成功返回账号才触发关联，预览和重复提交有次数断言。
5. 修改空间。列表页格式集中在平台解析函数，作品和标签共用目标约束，查询参数、证据强度、关联仲裁分别沿用原有实现。前端和数据库结构不变。
