# CLOSING-25 独立二审 r1

批次 B02，派单 seq 1098。审核对象为 `8747cd0988f2f21da26a1eb73dd2c36ff7c968d5` 上的 CLOSING-25 工作树候选，含未跟踪的实现与用例。17 个变更文件的 SHA-256 清单指纹为 `93abd7dfe56e78d3f1f628a884539ad5588204a3432ba66ae34c7af5dc095a66`。`node tools/check-dispatch.mjs artifacts/closing-25/dispatch-review.md` 返回 `OK`，11 行逐字匹配。

## 审核范围与证据

派单的两项跨站义务以本轮用户明确指令为准。规则账 seq 1098 对应 `S08-3/Pixiv` 的登录义务（`ledger/BATCH_PLAN.csv:1099`），现有账目保留其登录证据。本轮审核覆盖跨站补源、自动建联和受改动影响的直接消费方。

| 派单义务 | 独立核验 |
| --- | --- |
| 本地已有两件 Y 作品直接使用 Y 证据，只有 Pixiv 图才启动 Y 补源 | `src/server/identity/startup-discovery.js:86` 先构造本地证据，`:130` 将补源限定为仅 P 的画师。`1098 two local Y works use direct evidence without reverse searches` 通过，Y 和 P 账号均自动绑定。 |
| 先用 Pixiv PID 找 Y 站来源回链，再读取 Y 作品作者 | `src/server/wiring/startup-identity.js:47` 查询来源，`src/server/identity/cross-source-evidence.js:23` 比较解析后的 PID，`:31` 对详情再次核实。`1098 Pixiv-only startup matches parsed source PIDs before searching images` 通过，覆盖作品页、Pixiv CDN 图片直链和误命中 PID。短链缺口见 F-04。 |
| 无回链时使用默认 IQDB，以候选图核实同图和唯一明确的 Y 作者 | `src/server/misc-search/sources.js:15` 装配 IQDB。`1098 default IQDB source uploads library bytes and also accepts an image URL` 通过，实测文件和 URL 均以 multipart 提交。`1098 reverse-search hits require image and Y author verification` 的字节相同、异图与作者不唯一三例通过。像素相同的无损重编码被丢弃，见 F-03。 |
| Y/D 跟进 Pixiv 来源链接，两件独立作品一致且无冲突时自动绑定 | `1098 Y/D backlinks with same/single/duplicate/conflict Pixiv evidence` 四例通过，覆盖两个不同 PID 自动绑定、单条和仅重复链接保持待确认、同名不同 UID 保持待确认。临时失败、可折叠重复和短链的独立结果见 F-01、F-02、F-04。 |

Moebooru 上游将 `source:` 解析为检索元标签。本轮用回环验证候选请求和 PID 过滤。 [Moebooru 查询解析实现](https://github.com/moebooru/moebooru/blob/master/app/models/tag/parse_methods.rb#L68-L101)

## 阻断项

独立探针使用 `node --input-type=module`、`node:test` 及 `tests/integration/identity/_startup-source-discovery-fixture.mjs:20`。夹具经回环 HTTP 调用实际适配器、启动发现和身份仓库，断言读取临时库中的绑定与待确认记录。两次探针共 4 项断言失败。以下是复现输入、执行路径和实际输出。

### F-01 · D 站回链延迟使冲突账号被自动绑定

**类别** `REVIEW.md §1.1` 证据义务失真。`src/server/identity/startup-discovery.js:93` 对尚未绑定 P 的画师收集 Y/D 回链，`:101` 记录 Y/D 请求需要重试，`:108` 只在已有可解析链接时才让未完成的证据参与 P 仲裁。首次 D 读取失败、`links` 为空时，P 的本地证据直接进入 `:38` 和 `:53` 写入自动绑定。第二次进入 `:93` 时已绑定 P，D 作品可以取得元数据，但 Pixiv 冲突链接不再进入仲裁。

**复现** 单个画师文件夹含 `61 p0 artist.jpg` 和 `D_81 artist.jpg`。Pixiv PID 61 属 UID `610`，D 81 的 `source` 指向 PID 62，属 UID `611`。同一组数据分别让 D 立即成功、首轮 D 返回 503 后恢复。`wait` 使用即时测试回调，两个分支都走完整的启动发现重试。

```text
DELAYED_CONFLICT=[{"delayed":false,"waits":0,"bound":[],"pending":["610","611"],"P62":true},{"delayed":true,"waits":1,"bound":[["610","auto"]],"pending":[],"P62":false}]
```

### F-02 · 重复转载抵消两件独立作品的有效证据

**类别** `REVIEW.md §1.1` 证据义务失真。`src/server/identity/cross-source-evidence.js:42` 将所有链接作为同一批，`:50` 要求目标 PID 数等于所有链接数。已核对的同图转载重复指向一个 PID 时，会把整组证据降为待确认。`src/server/identity/startup-discovery.js:118` 将该批的不足判定送入 `:23` 仲裁。

同一归并函数也在 `src/server/identity/cross-source-evidence.js:39` 用于 Y 补源，该消费方同样需要保留独立作品数量和冲突判定。

**复现** 同一画师中，Y 71 和 D 81 是同一份图片，均回链 PID 61。D 82 是另一件作品，回链 PID 62。Pixiv API 分别核实 PID 61、62 均归 UID `610`，无其他 UID 或归属冲突。重复转载只提供一件作品的证据，仍有两件不同作品逐一对应，派单要求自动绑定。

```text
DUPLICATE_AND_DISTINCT={"bound":[],"pending":["610"],"pixiv":["/ajax/illust/61","/ajax/illust/62"]}
```

### F-03 · IQDB 候选仅凭文件 MD5 排除像素完全相同的图

**类别** `REVIEW.md §1.1` 同图核验缺失。`src/server/identity/cross-source-evidence.js:32` 至 `:35` 只用文件内容指纹判断 IQDB 候选是否同图，指纹不同就丢弃候选。`src/server/library/content-key.js:5` 的 MD5 表示编码后的文件字节。

**复现** 本地两件不同的 Pixiv 图各有一个 IQDB 返回的 Y 作品，均无来源回链，两件 Y 作品的唯一作者均为 UID `710`。每对图都由相同 RGB 像素用 PNG 压缩等级 0 和 9 无损编码。独立用 Sharp 解码比较原始像素，两对均完全一致，文件 MD5 均不同。候选 Y 作品和作者均已查询，启动发现没有留下 Y 绑定或待确认记录。

```text
SAME_PIXELS={"bound":[],"pending":[],"equalPixels":[true,true],"equalFileHashes":[false,false],"authorLookups":2}
```

### F-04 · 已识别的 Pixiv 作品短链没有进入链接核实

**类别** `REVIEW.md §1.1` 按来源链接核实作品及作者的路径缺失。共享解析器在 `src/server/platform/source-url.js:119` 将 Pixiv `/i/<PID>` 识别为待核线索，`:233` 仅返回无需核对跳转的作品链接。`src/server/identity/cross-source-evidence.js:3` 至 `:11` 只接受 `workLinkOf` 的返回值，短链被丢弃。`src/server/identity/startup-discovery.js:107` 随后无链接可查。补源方向在 `src/server/identity/cross-source-evidence.js:23` 也使用同一筛选。

**复现** Y 71 和 D 81 分别链接 PID 61、62，两件作品都归 UID `610`。将来源从 `/artworks/<PID>` 换成 `/i/<PID>`。短链的测试传输预置同一 Pixiv 主机上的 `/artworks/<PID>` 为最终地址，并记录跳转读取和 Pixiv 作品读取。作品页组自动绑定，短链组两个读取数均为零。

```text
PIXIV_SOURCE_LINK={"short":false,"lead":false,"bound":[["610","auto"]],"redirectChecks":0,"pixivChecks":2}
PIXIV_SOURCE_LINK={"short":true,"lead":true,"bound":[],"redirectChecks":0,"pixivChecks":0}
```

## 直接消费方与归属快照

生产入口 `src/server/main.js:427` 在图库扫描后装配启动发现，复用 `src/server/identity/binding.js:178` 的绑定仲裁以及原有通知和抓取入队路径。`1098 production startup discovers the Pixiv author of a new library folder`、`1098 startup discovers existing and new folders; verified work binds and wakes historical crawl` 和 `1098 F-04 late candidate confirmation refreshes S04 with queued and completed tasks` 通过。已有两条本地 Y 证据在 P 重试时仍完成绑定，对应用例 `1098 #715 two Y works promote the existing candidate before either P work recovers` 通过。

直接读取面中，`src/server/identity/input-resolve.js:237` 通过作品核验接口读 `originUrl` 与 `contentKey`。Y 与 D 的普通读取分别沿 `src/server/platform/adapters/yandere.js:119`、`src/server/platform/adapters/danbooru.js:101` 保留原返回形状。杂图搜图经 `src/server/main.js:277`、`src/server/wiring/misc-search.js:23` 使用同一来源目录，`src/server/misc-search/verify.js:7` 的原创判据排除 IQDB 的 `similar` 候选。HTTP GET 与 IQDB POST 共用传输层。

已逐个检查改动模块的导出与生产调用。跨站证据、启动仲裁、平台适配、来源目录、IQDB 协议及 HTTP 传输的生产依赖均通过函数或返回契约。移除跨站取证会同时消除 `cross-source-evidence.js` 的三个输出。移除 IQDB 查询会同时消除 `iqdb.js` 的来源对象和候选解析。新增的缓存和退避变量都在单次发现调用内部，`http-get.js:25` 的共享代理缓存保留已有登记。候选无新增 `extends`。发现的阻断分别落在证据完整性、证据归并与核验上。

独立运行 `node tools/export-contract.mjs --seqs 1098 --out <临时路径>`，得到 `SNAPSHOT modules=483 seq=274/1 missing=0 state=28`。再生快照与 `artifacts/closing-25/contract-snapshot.json` 的 SHA-256 同为 `b3e51fd3b0942453d3b8d79a94b4c83eebed33a8cd0a1ebab9dd865229915640`。

## 独立门禁

| 检查 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出码 0，0 fail。可见 1 条监听端口环境条件跳过。独立输出筛选保留了相关用例、跳过行和退出码。全仓通过总数 2746 为执行席报告记录。 |
| 跨站发现、独立平台、D 作品端点、杂图来源顺序和出网白名单五个测试文件 | `node --test --test-concurrency=1` 指定这五个文件，29 tests / 29 pass / 0 fail，退出码 0。 |
| 钩子后缀范围内的 `src/`、`tests/` 文件体积 | `CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js` 为 19,926 B，`src/server/main.js` 为 19,921 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出码 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出码 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出码 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1970`，退出码 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，`zip_compared: true`，退出码 0。 |

定向复跑命令

```powershell
node --test --test-concurrency=1 tests/integration/identity/1098-cross-source-discovery.test.mjs tests/integration/identity/1098-startup-independent-platforms.test.mjs tests/integration/platform/danbooru-fetch-post.test.mjs tests/unit/misc-search/522-source-order.test.js tests/unit/platform/egress-whitelist.test.js
```

平台功能使用回环 HTTP 和本地临时库核验。IQDB 对真实站点的联调未执行。

全仓门禁完成后再次计算 17 个候选文件的指纹，与审核开始时一致。测试门禁通过，F-01 至 F-04 的独立复现仍阻断本轮收口。

CLOSING25_AUDIT_R1: FAIL
