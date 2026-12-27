# 画师发现与 Pixiv 目录抓取

基线 `768c8b6`。本单覆盖 835 识别、90 查新、594 补捞与 203 页事实。隔离假站和临时库验证。

## 参考与边界

- [yandere-auto-tagger](https://github.com/nvanadium/yandere-auto-tagger) 综合来源、作者与相似图线索。[gelbooru-source-lookup](https://github.com/lordnord/gelbooru-source-lookup) 将 Pixiv ID 与作者标签关联。本项目仍用站点记录核实身份，保留人工否认、合绘和冲突仲裁。
- [PixivUtil2](https://github.com/Nandaka/PixivUtil2) 区分关注画师和新增作品抓取。[PixivBatchDownloader 的 API.ts](https://github.com/xuejianxianzun/PixivBatchDownloader/blob/master/src/ts/API.ts#L279-L302) 按作品类型取 profile/all 索引键。仅借鉴设计，无第三方代码或新依赖。
- [选择] 工程现有入口枚举已托管的活跃 P 账号。未找到远程关注列表消费方，未增设关注同步 API。目录一次取得插画与漫画 PID，作品按 /pages 原顺序建页。未用标签分页替代全量目录，也未将小说送入图片链。

## 实现与运行证据

| seq | 变动与位置 | 断言位置 |
| --- | --- | --- |
| 835 | `src/server/identity/work-artist.js:18` 的 D 署名拆分由手动识别、反查和拆分共用，保留大小写和首现顺序。Y 继续只认 artist 类型。 | `tests/unit/identity/835-discovery-normalization.test.mjs:9,34`，重复署名只查询一次，异名仍有歧义。 |
| 835 | `src/server/platform/source-url.js:262` 核对短链终点，`identity/input-resolve.js:85,290` 复用提交时的主页解析，`identity/cross-source-evidence.js:13,70,138` 合并来源 PID、内容键和目标 PID 的传递关联。 | 同文件第 9、19、74 行，错站、错号、主页终点均不查作者，四对线索计为两组。 |
| 835 | `src/server/identity/discovery-requests.js:34,63` 在一次画师访问内按类型与 UID 或 URL 共用核验，队列仍检查生命周期和站点重试。 | 同文件第 54 行，并发重复短链共享一次失败，等待后新访问可重取。 |
| 90 | `src/server/platform/adapters/pixiv.js:20,103` 合并 illusts、manga 及既有 illustIds，拒绝损坏目录与业务错误。 | `tests/integration/platform/90-pixiv-catalog-retry.test.mjs:5`，跨类别去重、数字与字符串同号、合法空目录及无效载荷。 |
| 90 | `src/server/platform/refresh.js:94–119` 在准入后写目录，单列待补 PID。下次在线目录仍有该 PID 才补取，保留新作计数。 | 同文件第 20、31、44 行，429 仅登记一次 2000 ms，503 恢复只重取 7，缺页补到 p1 后不再重发。 |
| 594、203 | `src/server/platform/works/record-fetcher.js:18–45,58–66` 同批按 PID 首次出现取数，真实批量传入端口池，单次遍历建页并计数。 | `tests/integration/platform/594-pixiv-page-batch.test.mjs:5`，三个等价 ID 合计两次 HTTP，保留两页顺序，再访问读到新尺寸。原有 `tests/integration/crawl/203-page-info-fetcher.test.mjs` 核对总页数。 |

[选择] 只缓存目录与待补 PID，跨批重新读取作品元数据。长期缓存整份详情会遮蔽标签与页变化。详情缺失或已知页数未齐时等下次正常核验，不引入立即补发、固定退避或新计时器。目录失败仍走原有同轮重试，线路换口与 Retry-After 由原池处理。

## 验证

Node v24.21.0。首轮新增 6 项在原实现上 0 通过、6 失败。随后补充短链错号和实际批量测试，8 项中 2 项失败。增加截断页测试后 10 项中 1 项失败。均先复现再修复。594 用例按 seq 移入独立文件。

```powershell
node --test tests/unit/identity/835-discovery-normalization.test.mjs tests/integration/platform/90-pixiv-catalog-retry.test.mjs tests/integration/platform/594-pixiv-page-batch.test.mjs
# tests 10 / pass 10 / fail 0 / skipped 0
```

修改前后包核查均为 `PASS_PACKAGE_CHECKS_ONLY`，102 文件。以下为最终门禁结果。

```text
node tools/verify-batch-plan.mjs      PASS V1–V7
node tools/verify-schedule.mjs        PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs     B02、B03、B04、B05、B07、B08、B12 分别运行，均 PASS BATCH-TABLE
node tools/verify-readers.mjs         PASS ZERO-READER keys=2227
node tools/export-contract.mjs --out "$env:TEMP/astra-mature-768c8b6-verified.json" --seqs 90,203,594,835
SNAPSHOT modules=541 seq=406/4 missing=0 state=33
git -c core.whitespace=cr-at-eol diff --check -- src tests    exit 0
```

按 pre-commit 扩展名检查 src、tests，超过 20000 B 的代码文件 `CODE_COUNT=0`。不筛扩展名时有 101 个 PNG、2 个 JSON，改前改后相同。夹具沿用仓库 CRLF。

### 全量回归分诊

首轮继承了 HTTP_PROXY、HTTPS_PROXY。1066 流式测试的本地 fetch 替身未收到图片请求，任务报 download_http_403。仅在测试子进程清除两项变量，原文件 2/2 通过。系统代理、LIMITS 及生产数据库均未修改。

无代理并发回归出现 5 项失败。746 文件单独复跑 6/6 通过。其余 4 项用 Node 的 registerHooks 在内存加载 `git show 768c8b6:<路径>` 对应的改前模块，按用例名复跑同样 0/4。以下只改测试，不改对应生产逻辑。

| 文件（tests/integration 下） | 旧失败与校正 |
| --- | --- |
| import/783-cover-drain.test.js | 夹具未提供 pick，封面尚未入队即异常。补齐可用版本和选源，继续断言在途数、导入闸和生成顺序。 |
| library/640-startup-library-scan.test.mjs | D 站被喂给 P 站的 observation 格式。按来源返回名字，分别断言 P 请求 101、102 以及 D 请求 103，保留无改名、无跳过。 |
| notifications/1048-crawl-failure-provider.test.js | 首轮重试耗尽后状态为 failed_retryable。增加该断言，下一轮实际回队后用导入闸暂停认领，继续核对 queued、两条失败及恢复撤卡。 |
| waterfall/683-artist-of-crawl-work.test.js | 轮次导出清单漏 artistRoundWorks。补入精确集合，另断言移除归属查询后仍能读出该轮作品。 |

上述四项及轮次独立性用例定向复跑 5/5。Windows 沙箱拒绝夹具 80 的 taskkill /T，导致 npm 恢复模式测试在退出钩子等待。对照本次测试进程树后仅结束该夹具派生的临时服务，未更改断言、生产进程或系统权限。

### 最终全量结果

```powershell
$env:HTTP_PROXY=$null
$env:HTTPS_PROXY=$null
node --test --test-concurrency=4 --test-reporter=spec
# tests 3527 / pass 3526 / fail 0 / cancelled 0 / skipped 1
# duration_ms 263680.7798 / EXIT=0
```

测试只使用隔离数据。未对真实账号执行关注同步，未写生产数据库。以上为执行席自测，未提交、推送或作独立审核结论。

## 第 2—5 项自证

2. **模块化**。URL 判定与署名提取为可脱离 UI 的纯函数。发现请求仍由站点队列调度，证据计数组合来源与目标，适配器负责解码，记录获取负责页事实，查新负责跨轮差分。依赖通过公开导出与注入，未新增继承或模块级可变状态。新增 Map、Set 仅存在于访问或函数内部。代码超限 0。
3. **禁止补丁套补丁**。手动识别和自动回链共用同一短链核验，三处 D 署名复用同一拆分函数。直接改原职责文件，未引入第二条请求、准入、迁移或重试链。
4. **禁止无对象判定**。两个新导出均有生产调用方。目录结构检查位于外部 JSON 边界，拒绝错误载荷覆盖有效目录。没有新增无消费者的关注接口、开关或兜底服务。零读者校验通过。
5. **保留修改空间**。调整目录字段只需改适配器，调整署名规则只需改 work-artist，调整短链信任条件只需改 source-url。待补项复用原缓存治理和端口池，限速数值仍只由既有 LIMITS 提供。
