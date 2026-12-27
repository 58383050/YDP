# CLOSING-31 独立审核 r5

以同席 `artifacts/closing-31/review-r4.md` 为基线。复核 F-07、F-08、`rem-r4.md` 所列候选改动及其直接调用方。

## 一、逐项复核

### F-07 · 缓存修复后补回卡片恢复显示，关闭

`src/server/cover/cache.js:103–121` 从实际读取的缓存档位提供 `revision`，`src/server/restore/routes.js:21–26,37–43` 把同一版本随按优先顺序的候选档发给卡片。`src/web/restore/RestoreCard.vue:44–69` 以 `card-variants.js:6–14` 给出的候选身份管理尝试序号，并使用同一 `revision` 标识本地 GET。列表选中、筛选、提交仍由 `restore-model.js` 负责。生产消费方只有卡片，字段随数据流传入，无重复数组校验。

我在 Chrome 158 挂载现行 `RestoreCard.vue`，按 `RestoreGrid.vue:6` 的作品/页面身份保留卡片实例，接上真实缓存、封面生成、补回清单及封面 HTTP 路由。损坏的优先档切到有效 `sample`，元数据不可读的优先档从清单剔除，两档均不可用和没有档位都给出占位。初次补回 GET 共 5 次，生成器调用 0 次。

随后重放 r4 失败场景。两档都坏的卡已耗尽候选，普通封面 GET 将原本 68 B 的 `thumb` 通过真实生成器修复为等长 68 B WebP。未手动改写时间戳。刷新同一清单时档位名依旧 `thumb,sample`，首档 revision 从 `68-1796733976653.6074` 变为 `68-1796733980462.5217`。同一张卡重试 `localOnly=1&variant=thumb&rev=68-1796733980462.5217&pageKey=p0`，HTTP 200，图片 `naturalWidth=2`。生成器仍只有普通封面链的 1 次调用，下一次内容稳定的清单刷新产生 0 个新取图请求，浏览器页面错误为空。另对本机实际缓存连续 80 次等长写入取证，变更字节的 revision 碰撞为 0。以上覆盖 G-CAND-524 的已有可信缓存展示与零远程取图约束。

### F-08 · 解码能力由同一分类结果出料，关闭

`src/server/image/format.js:359–367` 嗅探一次，先拦截动图和非图，再通过 `isDecoderSupported` 一次判定生成 `{ contentType, runtimeDecode }`。缓冲入口 `:371–375` 和文件入口 `:433–442` 都消费这两个字段。旧 `runtimeDecodeNeeded` 已移除。唯一外部适配仍由 JXL 解码模块承担。格式分类、运行期转换和 Sharp 容量探测各沿现有职责，公开的格式接口没有为本次核查扩张。

使用本机 FFmpeg 在临时目录产出有效 32×16 JXL，分别对文件探测和缓冲探测用读取计数器观察真实 `sharp.format.jxl`，两路各读一次并返回 `image/jxl, format=jxl, width=32, height=16`。原生 PNG 同步分类文件只打开一次、12 B 文件头只读一次。JXL 的额外整读用于外部解码，未再次走分类。`80-file-entry-single-pass.test.mjs` 四例覆盖两个入口和文件读取；既有高清预览与封面、相似度、原字节保存的静态 JXL 全链另行复验。r4 的三次能力查询已归为一次。

## 二、候选、归属与账目

- 基座 `52c76def03e804217575200a8f53b1025c9f8023`。本轮变更、直接消费方、定向测试及两份派生报告共 17 个文件，以相对路径加逐文件 SHA-256 生成指纹 `ece2cfe799bfc009503e610c1b7bb47761edda40c573e5d8a2bd7d478d0d25df`，首尾一致。
- 在内存运行 `tools/export-contract.mjs`，以 `5,8,80,461,463,464,503,521,532,533` 为核对集合，得到 `SNAPSHOT modules=510 seq=311/10 missing=0 state=29`。状态登记清单与 r3 快照一致。新增 `card-variants.js` 只由 `RestoreCard.vue` 消费，没有继承或共享可变状态。封面缓存、补回 HTTP、卡片与图像分类的依赖经现行接口单向连接。
- 记账观察。`artifacts/B07/fill.json:97` 仍把旧 `restore-model.js:13–18` 列作 seq 503 的候选逻辑位置。同一行还保留有效的补回卡片及路由锚点和已运行用例。`rem-r4.md` 说明本轮回填由主控在收口时同步，本轮审核取证使用新落点 `src/web/restore/card-variants.js:6–14` 和 `tests/integration/migration/503-restore-cache-revision.test.js:33,61`。seq 80 的新版证据在 `format.js:359–375,433–442` 与 `80-file-entry-single-pass.test.mjs:108,118`。两项均已具备可运行证据。

## 三、独立门禁

- `node --test --test-concurrency=1 --test-reporter=spec` 独立结束，`3021 tests / 3020 pass / 0 fail / 1 skipped`，`cancelled 0`，`NODE_TEST_EXIT=0`，耗时 `1160646.9011 ms`。仅在测试进程清除继承的代理变量。延续 r4 的环境处置，在确认属于全仓测试进程树、命令行对应 npm 恢复用例且等待清理后，只协助结束了该用例启动的临时服务。未改动用例。
- 补回缓存、补回面板、文件入口及公开面回归的七个测试文件共 `29 tests / 29 pass / 0 fail / 0 skipped`。
- 静态 JXL 全链、样本图切换、缓存长期保留、清理重建与重开画师的五个回归文件共 `15 tests / 15 pass / 0 fail / 0 skipped`。
- 单文件体积 `CODE_COUNT=0`。最大 `tests/integration/waterfall/view.test.js` 19,926 B，`src/server/main.js` 19,879 B。
- `verify-batch-plan.mjs` → `PASS V1–V7`。`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。均退出 0。
- `verify-batch-table.mjs` 独立核对 B05、B06、B07、B10、B11，五个末行分别为 `PASS BATCH-TABLE`，均退出 0。B07 是 F-07 的直接相关批次。
- `verify-readers.mjs` → `PASS ZERO-READER keys=2085`，退出 0。

## 四、最高要求复核

1. 功能完整。F-07 的同档恢复和 F-08 的单次能力查询均有独立可运行证据。两条原反例都已关闭。
2. 模块化。封面候选逻辑有独立归属，下载勾选模块的现有消费方不依赖它。缓存与清单按导出契约接线，图像分类可以脱离界面验证。未见新增继承或未经登记的全局可变状态，代码体积通过。
3. 禁止补丁套补丁。缓存版本只由缓存读取出料，卡片使用同一字段决定重试与请求身份。两种图像入口消费同一分类结果。
4. 无调用方及重复判定。新增的缓存 `revision` 和两个卡片候选导出都有真实读者，原来重复读解码器能力及重复校验候选数组的分支均已删除。
5. 修改空间。重试状态的有效期与缓存版本同源，普通缓存读取方无需知道卡片状态。调整解码能力选择只涉及同一个分类器。

CLOSING31_AUDIT_R5: PASS
