# CLOSING-25 执行报告

执行门禁通过，工作树交付，未提交 Git。

批次 B02，派单 seq 1098。验收依据为派单中的两条跨站补源指令。规则账的 1098 原文登记为 `S08-3/Pixiv`（专用浏览器登录），本报告沿用派单编号，验收范围为本次跨站建联。

## 实现与证据

| 义务 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| 1098① 已有本地 Y 作品使用直接证据，仅 Pixiv 本地作品进入 Y 补源 | `src/server/identity/startup-discovery.js:86` 的直接证据与补源入口 | `1098 two local Y works use direct evidence without reverse searches` |
| 1098① 优先查 Y 作品的 Pixiv 来源回链，严格比较解析后的 PID | `src/server/wiring/startup-identity.js:47` 查询，`src/server/identity/cross-source-evidence.js:15` 过滤并复核作品，`src/server/platform/adapters/yandere.js:110` 返回匹配作品元数据 | `1098 Pixiv-only startup matches parsed source PIDs before searching images`，覆盖作品页、Pixiv 图片链接和误命中 PID |
| 1098① 回链没有命中时，接通默认 IQDB 的图片上传和 URL 查询；核实图片和作者 | `src/server/misc-search/sources.js:15` 注册来源，`src/server/misc-search/iqdb.js:20` 提交与解析，`src/server/platform/http-get.js:76` 共用传输，`src/server/wiring/startup-identity.js:18` 装配，`src/server/identity/cross-source-evidence.js:15` 核验 | `1098 default IQDB source uploads library bytes and also accepts an image URL`；`1098 reverse-search hits require image and Y author verification` 的成功、异图、多作者三种用例 |
| 1098② Y/D 来源链接定位 Pixiv 作品及作者，多对独立对应仅汇到一个 UID 时自动绑定 | `src/server/platform/adapters/yandere.js:110`、`src/server/platform/adapters/danbooru.js:101` 提供来源，`src/server/identity/cross-source-evidence.js:8` 取回链，`:42` 核对两侧作品去重和证据组，`src/server/identity/startup-discovery.js:23` 调用既有绑定仲裁 | `1098 Y/D backlinks with same/single/duplicate/conflict Pixiv evidence` 与 `1098 a previously bound D source still contributes conflicting Pixiv evidence`，验证自动绑定、无待确认候选、单链接/重复 PID/同名不同 UID 留待确认 |

上述用例位于 `tests/integration/identity/1098-cross-source-discovery.test.mjs`，经回环 HTTP 和临时数据库验证持久化账号状态。

## 实现选择与核验边界

- [选择] Pixiv-only 补源沿用启动识别的两件本地作品取样。每件优先取能解析到相同 PID 的来源链接，再对候选 Y 作品读取作者。已有本地 Y 作品走直接证据。相比逐张扫描，本次沿用现有启动取样边界。
- [选择] IQDB 命中以 Y 作品的原图 MD5 和库内内容指纹一致作为同图证据，并检查作品作者唯一。该方式覆盖原图字节相同的文件。重新编码、裁剪或缩放的图需额外的同图证据，IQDB 相似度本身只提供候选。
- [选择] IQDB 本地上传限制为 8 MiB，请求超时为 15 秒。超限返回 `image_too_large`，避免把大文件上传拖进启动识别；本次采用单次上传，分块上传需要来源支持。
- [选择] Pixiv 作品链接沿用现有来源解析器识别明确的作品 ID。需要先解析跳转的短链仍缺最终 URL 证据。
- 默认 IQDB 协议、图片上传和 URL 请求通过回环测试核验。真实站点响应和真实账号未做联调。

## 门禁证据

| 门禁 | 实际输出 |
| --- | --- |
| 初始红测 `red.log` | 9 tests / 1 pass / 8 fail |
| 补充红测 `red-followup.log` | 已绑定 D 漏读冲突回链、默认 IQDB 文件表单未按 multipart 发送，2 tests / 2 fail |
| 定向绿测 `node --test tests/integration/identity/1098-*.test.mjs tests/unit/misc-search/522-source-order.test.js tests/unit/platform/egress-whitelist.test.js` | `green-final.log`，47 tests / 47 pass / 0 fail |
| 组合根 `node --test --test-name-pattern 'production startup discovers the Pixiv author' tests/integration/crawl/1098-catalog-start.test.mjs` | `red-startup-fixture.log` 超时。测试替身补上 Y 回链服务返回 503 后，`green-startup-fixture.log` 为 1 test / 1 pass / 0 fail，Pixiv 识别与抓取继续完成 |
| `node --test tests/integration/platform/danbooru-fetch-post.test.mjs tests/integration/identity/1098-cross-source-discovery.test.mjs` | Danbooru 来源字段仅由验证作品 ID 的入口返回。`green-adapter-compat.log`，12 tests / 12 pass / 0 fail |
| `node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-25/contract-snapshot.json` | `SNAPSHOT modules=483 seq=274/1 missing=0 state=28` |
| `node --test --test-concurrency=1` | `full-test-r3.log`，2747 tests / 2746 pass / 0 fail / 1 skipped，退出码 0。上一轮 `full-test-final.log` 的单项失败是 Danbooru 普通作品读取结果多了一个键，修正后已通过全量复跑 |
| PowerShell 枚举 `src/`、`tests/` 的钩子代码后缀，筛选 `Length -gt 20000` | `CODE_COUNT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1970` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G，572 非 G，`zip_compared: true` |

体积门禁命令使用提交钩子的后缀范围。

```powershell
$extensions = '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
$over = @(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -in $extensions -and $_.Length -gt 20000 })
'CODE_COUNT=' + $over.Count
```

## 最高要求第 2—5 项自证

2. **模块化**。来源适配器输出已核作品元数据，跨站证据模块负责构造逐件对应，启动识别负责取证调度和仲裁，装配层注入 IQDB 查询，传输层处理请求与超时。各层通过函数和结果字段连接。缓存和退避状态限于单次启动发现调用。无新增 `extends`，代码体积门禁为零超限。
3. **禁止补丁套补丁**。本地与跨站证据在同一个 `reconcileSource` 进入 `autoAssociate`，复用人工优先及解绑记录。IQDB 文件字段和 URL 字段共用一次 HTTP 表单提交实现。
4. **禁止给不存在的东西加判定、校验**。PID、远端图像指纹、作品作者和作品归属核验均用于决定是否允许自动绑定。新导出的证据函数由启动识别消费，`httpPostForm` 由 IQDB 消费，`verify-readers` 通过。
5. **必须留下良好的修改空间**。Pixiv PID 从共享来源 URL 解析器派生，IQDB 来源顺序沿用共享目录，跨站对应数量和两侧作品独立性由 `crossSourceBatch` 判断，账号冲突与最终写入沿用既有仲裁入口。
