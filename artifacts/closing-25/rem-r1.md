# CLOSING-25 整改 r1

批次 B02，seq 1098。整改对象：`artifacts/closing-25/review.md` 的 F-01 至 F-04。
本轮只改跨站取证与启动仲裁链，不提交 git。

## 0. 候选状态与根因

审核对象（`8747cd0` + 未跟踪实现）里的跨站模块处于不可加载状态：
`startup-discovery.js:4` 导入 `crossSourceBatch`，但 `cross-source-evidence.js` 未导出该符号；
`pixivBacklinks` 声明为 `({ groups, lookup, readPixivLink, isCurrent })`，调用方却传数组。
同时短链读取器、本地图片读取器、Y 候选图读取器从未接线。四项阻断都落在这条链上：

| 项 | 根因（旧候选） | 改法 |
| --- | --- | --- |
| F-01 | 只有「已取到链接」时才把 P 批标记为不足；Y/D 读取失败、链接为空时 P 批按默认 `sufficient=true` 直接绑定 | 把「Y/D 读取未完成」本身作为 P 批不足的条件，并让该轮进入重试 |
| F-02 | 证据归并按「链接条数」而不是「去重后的独立作品组」判定 | 用并查集按内容指纹 / 目标 PID 归组，组数 ≥ 2 才算充分 |
| F-03 | 同图核验只比较文件 MD5 | MD5 不同即读取两侧字节，解码成原始像素后逐字节比较；动画仍排除 |
| F-04 | 只认 `workLinkOf` 的直链结果，`/i/<PID>` 短链被丢弃 | 短链经 `pixivShortLinkOf` 取待核 PID，跟随跳转后要求最终作品 PID 与待核 PID 一致 |

## 1. 红 → 绿

### 红态（逐项撤掉改法后实测）

| 项 | 临时撤掉的改法 | 用例与实际输出 |
| --- | --- | --- |
| F-01 | 删除 `startup-discovery.js:127` 的 `else if (direct && linked.retry)` 分支 | `1098 F-01 delayed booru reads defer Pixiv binding until conflicting backlinks are checked` 失败：`actual [['P','610','auto']]`，`expected []`（冲突账号被提前绑定，与审核复现一致） |
| F-02 | 把充分性改回「唯一目标数 = 链接条数」 | `1098 F-02 a repost preserves two independent Pixiv backlinks to the same author` 失败：`actual []`，`expected [['P','610','auto']]`（重复转载把整组降为待确认，与审核 `DUPLICATE_AND_DISTINCT` 一致） |
| F-03 | 把 `verifyYandeImage` 缩回只比 `contentKey` | `1098 F-03 reverse search checks decoded pixels` 两分支均失败，取图断言 `actual []`、`expected ['/image/71.png','/image/72.png']`（像素同图未被读取） |
| F-04 | 删除 `readPixivBacklink` 的 `pixivShortLinkOf` 分支 | `1098 F-04 Pixiv short backlinks require a matching final work (different PID)` 失败：跳转读取 `actual []`，`expected ['https://www.pixiv.net/i/61','https://www.pixiv.net/i/62']` |

红态命令（以 F-01 为例）：

```powershell
node --test --test-concurrency=1 --test-name-pattern "F-01" tests/integration/identity/1098-cross-source-discovery.test.mjs
```

### 绿态

```text
node --test --test-concurrency=1 tests/integration/identity/1098-cross-source-discovery.test.mjs
ℹ tests 18  ℹ pass 18  ℹ fail 0
```

18 条含 F-01（immediate / delayed 两分支）、F-02、F-03（lossless / different 两分支）、
F-04（matching / different PID 两分支），以及原有回链、直证、IQDB 用例。

## 2. 落点

| 项 | 实现位置 |
| --- | --- |
| F-01 | `src/server/identity/startup-discovery.js:110-130`：`linked.retry` 参与 P 批充分性；链接为空但 Y/D 未完成时 `direct.sufficient = false`，该轮由 `retry` 送入 `waitForRetry` |
| F-02 | `src/server/identity/cross-source-evidence.js:97-118`：`independentWorkCount` 按 `hash:<contentKey>` 与 `target:<PID>` 并查集归组，`crossSourceBatch` 以组数 ≥ 2 判充分 |
| F-03 | `src/server/identity/cross-source-evidence.js:37-56`：`renderedPixels` 用 Sharp 解码为 sRGB RGBA 原始像素；`verifyYandeImage` 在 MD5 不同后读取远端字节与本地文件并逐字节比较，动画排除 |
| F-04 | `src/server/identity/cross-source-evidence.js:5-14`：`pixivShortLinkOf` → `readPixivLink` → 最终 URL 的 `workLinkOf` 必须命中同一 PID；读取器在 `src/server/wiring/startup-identity.js:100-107` 接线 |

依赖方向保持单向：`wiring/startup-identity.js` → `identity/startup-discovery.js` →
`identity/cross-source-evidence.js` → `platform/source-url.js`、`image/format.js`。
HTTP 仍在组合根：域只接收 `readPixivLink` / `readLocalImage` / `readYandeImage` 三个函数。

## 3. 门禁

| 检查 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1`（全仓） | 退出码 0；`tests 2754 / pass 2753 / fail 0 / skipped 1`（日志 `artifacts/closing-25/rem-r1-full-test.log`） |
| 审核定向五文件 | `tests 36 / pass 36 / fail 0`，退出码 0 |
| 钩子后缀内 `src/`、`tests/` 体积 | `CODE_COUNT=0`；本批四个文件最大 `1098-cross-source-discovery.test.mjs` 12,719 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1966` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G、`zip_compared: true` |

## 4. 逐条自证（最高要求第 2—5 项）

- **第 2 项 模块化**：依赖单向（见 §2）；跨站取证的全部输出（P 回链批、Y 补源批、同图核验）只归属「跨站证据」一个问题，移走该问题三条输出一起失效；无新增 `extends`；无新增模块级可变状态（`yandeLinks` 是单次 `discoverPendingArtists` 调用内的局部缓存）；四个改动文件均远低于 20 KB，未做任何压缩或生成。
- **第 3 项 禁止补丁套补丁**：F-01 落回既有仲裁函数 `reconcileSource` 的 `sufficient` 语义，F-02/F-03/F-04 落回既有 `crossSourceBatch` / `verifyYandeImage` / `readPixivBacklink`，没有新增覆写层、旁路或兼容分支；旧候选里不可加载的 `crossSourceBatch` 导出与错误调用签名被直接修正，未保留双实现。
- **第 4 项 禁止给不存在的东西加判定**：`crossSourceBatch` 改回模块私有（唯一调用方在文件内），不新增无读者公开面；删除了 `yandeBacklinks` 中不可达的 `else if (link.id !== anchor.id)` 分支；短链/像素核验只对真实存在的 `pixivShortLinkOf` 线索与真实字节生效，未加「以后可能」的回退。
- **第 5 项 修改空间**：短链形态只在 `source-url.js` 解析一次（`pixivShortLinkOf`），PID 一致性只在 `readPixivBacklink` 判定一次，重试分类复用组合根既有 `shouldRetry`，证据充分性只在 `crossSourceBatch` 计算一次；同一事实没有第二处表示。

CLOSING25_REM_R1: DONE
