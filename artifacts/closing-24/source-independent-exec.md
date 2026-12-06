# B02 · 1098 平台独立启动关联

## 入口、根因与人工解绑

`main.js` 的启动扫描完成后经 `wiring/startup-identity.js` 进入 `identity/startup-discovery.js`。原实现用整位画师的结果计算共用强证据条件，并在重试时以 `pending_identity` 过滤，导致 P 失败阻挡 Y，且 Y 一旦转正便会丢掉 P 的重试。

历史 `binding_removed` 事件的 subject 是已删除的账号行 ID，detail 只记录画师 ID 或生命周期标记。账号表主键可以复用，因此历史事件无法可靠推导平台。保留当前生命周期内的整位画师保护，从解绑入口保存的新事件开始按平台保护。生命周期边界沿用 `artist_removed`。

## 先红后绿

加入回环和真实 SQLite 用例后执行 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-*.test.mjs`，首次红态 24 项中 13 通过、11 失败。首跑夹具跨平台重复使用图片内容，扫描时 Pixiv 文件被去重，已为 P/Y 分配不同内容。将最终用例在临时副本中对照本轮修改前的 R275 候选，得到 15 通过、9 失败。#715 在首次重试等待点期望 Y 已转正，旧实现实际为 `pending_identity`。[首次红态 TAP](evidence/source-independent-red.tap) · [夹具修正后的红态对照](evidence/source-independent-red-control.tap)

`1098-startup-independent-platforms.test.mjs` 核对 #715 原形、两平台均成立、P 平台内两 UID 冲突、共有作品、被其他画师占用的账号、三种解绑记录和启动时已有的平台绑定。`1098-startup-source-discovery.test.mjs` 更新了跨平台阻断的旧期望，保留原有同平台冲突、别名歧义、端口和重试用例。#715 先核 Y 候选转正、抓取范围与已完成的画师级全量任务，再释放两个 P 回环请求。P 新账号通过既有绑定事件走账号级补捞。

最终定向命令 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-*.test.mjs tests/integration/identity/binding.test.js`，37 通过、0 失败，退出 0。[最终定向 TAP](evidence/source-independent-final-targeted.tap)

## 单画师浏览器与隔离清单

隔离命令为 `node artifacts/closing-24/evidence/source-independent-harness/prove-cohort.mjs single D:/tmp/r275-closing24-cohort-916.json D:/tmp/r275-source-independent-20261206`，通过后以相同参数运行 `full` 阶段。两阶段使用相同的候选指纹与输入 SHA-256（`fefdd5f6b566783a943a5bc5b458eed94f06952c66e64b2fac9bb1fca45c61ad`）。从临时副本的 `src/server/main.js` 启动，使用临时 SQLite、临时图库、回环响应和合成图片。隔离钩子仅接入回环传输、合成登录、缩短等待及观察点。

单画师取清单匿名样本 5 的两条独占 Y 和两条独占 P 作品。两条 P 返回 503，恢复 P 前证实已有 Y 绑定、1 条抓取范围、1 条启动任务。最终 1 位画师共 2 个自动绑定、1 条全量任务完成，P 和 Y 均有目录请求。浏览器打开画师、加载封面并点击预览，3 张截图、控制台和页面异常合计 0。静态供货 3 项，浏览器可见 2 项，动态或未知误收 0，回环越界 0。[画师](evidence/source-independent-harness/prove-it-screenshots/single-01-artist.png) · [封面](evidence/source-independent-harness/prove-it-screenshots/single-02-cover.png) · [预览](evidence/source-independent-harness/prove-it-screenshots/single-03-preview.png)

单画师隔离应用的 `platform-facts.jsonl` 记录了两次 `backfill_completed`，Y 回捞 6 条、P 回捞 1 条。P 恢复后的账号补捞与画师启动任务各用原有业务入口。

同候选清单阶段 `COHORT_FULL: PASS`。916 位共 24351 条解析记录，881 位得到 1166 个自动绑定（P 815、Y 331、D 20），其中 277 位有跨平台绑定。全组完成 881 条画师级抓取任务，35 位无可解析作品的样本保留待识别，无候选、账号或任务。隔离上游特意让样本 5 的两条 P 作品给出两个不同 UID，实测两条 P 候选待审，Y 自动关联。其余符合条件的平台逐一核对已自动绑定。全过程人工确认 0 次。

目录请求触及 1200 个合成作品，795 个静态封面缓存并发出就绪回执，405 个动态或超时证据不足的作品被排除，动画误入 0，意外回环路径及越界请求均为 0。抓取任务刚结束取样时，发布行数为 0。进程退出后以只读 SQLite 查询复核，同一隔离库中已有 104 个作品进入发布状态，全部为夹具标注的静态图。浏览器截图取自先行单画师阶段。测试上游响应和图片均来自回环夹具，实际第三方服务响应及在线性能不在本轮证据内。[单画师日志](evidence/source-independent-single.log) · [P/Y 补捞回执](evidence/source-independent-single-backfill.jsonl) · [全组日志](evidence/source-independent-cohort.log) · [全组逐作品结果](evidence/source-independent-cohort-results.json) · [发布复核](evidence/source-independent-cohort-post-publication.log)

## 门禁与候选指纹

候选按 `node D:/tmp/b05-fp.cjs` 得 `FILE=1582 BYTES=122692 SHA=dc9dc815e5be3debd678b63ec973f1452ee554cc32cc060194db3d9a5df0ceea`。需求包核查输出 `PASS_PACKAGE_CHECKS_ONLY`，四条校验器末行依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1989`。`src/tests` 按钩子后缀实测 `CODE_COUNT=0`。`node tools/export-contract.mjs --seqs 1098 --out D:/tmp/r275-source-independent-20261206/contract.json` 输出 `modules=481 seq=274/1 missing=0 state=28`。Vite 隔离构建通过，有既有 Sass 弃用和分包大小提示。

全仓 `node --test --test-concurrency=1 --test-reporter=tap` 完整结束，2733 项中 2732 通过、0 失败、1 个既有候选端口占用条件跳过。耗时 912571.6535 ms。两阶段验收和全仓串行测试后复算候选，指纹一致。Git 暂存区 diff 退出 0，HEAD 为 `4967394509cd78ddbaed279062ec895e0530ac03`。[全仓 TAP](evidence/source-independent-full-node.tap) · [归属快照](evidence/source-independent-contract.json)

## 最高要求逐项核对

1. 功能完整。平台粒度的强证据判定、候选转正和重试由 `startup-discovery.js:20`、`:65`、`:79` 交付，定向用例及隔离浏览器证据见上。
2. 模块化。`startup-discovery.js` 只消费仓储和绑定模块的函数面，输出都是启动证据的候选或绑定结果。采样和重试缓存仅在调用周期内存在。解绑事件仍由 `identity-events.js:24` 管理，唯一写入方为 `binding.js:253`。三个产品文件分别为 4997 B、1788 B、15185 B。变更使用函数组合，模块级可变状态新增 0。
3. 单一权威实现。启动采样和证据仲裁在原职责中从画师粒度调整到平台粒度。账号落库、抓取范围、启动登记、账号级回捞均消费原入口。新旧解绑事件在现有仓储查询内统一判定，历史存储原样读取，迁移 0。
4. 只实现现有用例所需行为。新增解绑平台参数由真实账户删除路径供给，同平台查询由启动建联消费。共有作品检查仅读取可以建立强证据的采样，所依据的是当前本地作品归属。
5. 修改空间。平台分组来自本地作品既有解析，候选和解绑读取使用相同的平台键。每来源采样上限、强证据升级和事件格式分别只有一处定义。变更留在三处原有产品职责。

SOURCE_INDEPENDENT_EXEC: PASS
