# CLOSING-25 一审 r1

批次 B02，seq 1098。审核对象为 `8747cd0` 上的 CLOSING-25 工作树候选（含未跟踪实现与用例）。审核时点 `src/`、`tests/` 下 19 个变更/新增代码文件的 SHA-256 清单指纹为 `78708ac5ef7bedf16c8a5ff10f036e4fb52afa4984b554f227e4ab989874fed4`。`node tools/check-dispatch.mjs artifacts/closing-25/dispatch-first-review-r1.md` 返回 `OK`，11 行逐字匹配。

基线＝`artifacts/closing-25/review.md`（`CLOSING25_AUDIT_R1: FAIL`，F-01—F-04）与 `artifacts/closing-25/rem-r1.md`（`CLOSING25_REM_R1: DONE`）。本轮独立复核四项 FAIL 的根因闭合、整改 Diff 及直接消费方联动回归，并重跑门禁。

## 独立复现方法

不复用执行席用例作为唯一证据。另写 10 条探针（`%TEMP%\closing25-probe.mjs`），经 `tests/integration/identity/_startup-source-discovery-fixture.mjs` 的真实适配器、启动发现、身份仓库与临时库运行；PID/UID 与执行席用例不同（91/92、910/911、Y 73、D 83/84），避免同常数自证。探针 10/10 通过：

```text
node --test --test-concurrency=1 %TEMP%\closing25-probe.mjs
ℹ tests 10  ℹ pass 10  ℹ fail 0
```

## 四项阻断复核

### F-01 · D/Y 回链延迟不提前绑定冲突 P 账号

实现：`src/server/identity/startup-discovery.js:123` 以 `!linked.retry` 约束直接 P 证据；`:127-129` 在链接为空但 Y/D 读取未完成时置 `direct.sufficient=false`，该轮由 `retry` 送入 `waitForRetry`。`src/server/identity/cross-source-evidence.js:23-25` 把锚点读取的 `retry` 计入链接批。

独立探针：

- 延迟冲突：`91 p0 artist.jpg`（P 91→910）与 `D_83 artist.jpg`（D 83→P 92→911），D 首读 503、次读成功。结果 `waits=1`，P 绑定 `[]`，P 待确认 `['910','911']`。
- 延迟收敛：P 91→910，D 83→P 91、D 84→P 92，均归 910，D 83 首读 503。结果 `waits=1` 后 P 自动绑定 `910`，证明等待不是永久阻断。

结论：闭合。审核原复现中的 `DELAYED_CONFLICT` 提前绑定分支不再出现。

### F-02 · 重复转载不抵消两件独立作品

实现：`src/server/identity/cross-source-evidence.js:97-109` 按 `hash:<contentKey>` 与 `target:<PID>` 做并查集归组；`:117` 以独立组数 ≥ 2 判充分。同一归并同时服务 `pixivBacklinks` 与 `yandeBacklinks`。

独立探针：

- 重复转载＋独立作品：Y 73＝A→P 91，D 83＝A→P 91（同一份图重复转载），D 84＝B→P 92。结果 P 自动绑定 910，P 待确认 `[]`，Pixiv 读取恰为 `/ajax/illust/91`、`/ajax/illust/92`。
- 仅重复：Y 73＝A→P 91、D 83＝A→P 91。结果 P 不绑定，待确认 `['910']`（一件独立作品不足以自动绑定）。

结论：闭合。审核原复现中的 `DUPLICATE_AND_DISTINCT` 降级待确认分支不再出现。

### F-03 · IQDB 候选按像素/图像内容核验同图

实现：`src/server/identity/cross-source-evidence.js:37-40` 用 Sharp `autoOrient → srgb → ensureAlpha → raw(ushort)` 解码为原始像素；`:42-56` 在文件 MD5 不同后读取远端字节与本地文件，排除动画，比较宽高与 RGBA 字节。

独立探针：32×32 纯色 PNG，同一 RGB 分别以 `compressionLevel 0` 与 `9` 编码，文件 MD5 均不同；远端图片经回环 HTTP 以 `binary` 读取。

- 同像素对：Y 自动绑定 710。
- 异像素对：Y 不绑定。
- 两分支均实际读取 `/image/101.png`、`/image/102.png`，证明进入了解码核验而非仅比 MD5。

结论：闭合。审核原复现中的 `SAME_PIXELS` 丢弃分支不再出现。

### F-04 · Pixiv 短链 `/i/<PID>` 进入链接核实

实现：`src/server/platform/source-url.js:241-247` 新增 `pixivShortLinkOf`，只把 `/i/<PID>` 识别为待核线索；`src/server/identity/cross-source-evidence.js:5-14` 经 `readPixivLink` 跟随跳转，要求最终 `workLinkOf` 命中同一 PID；读取器在 `src/server/wiring/startup-identity.js:100-107` 接线。

独立探针：

- 匹配：Y 73 与 D 83 的 `source` 分别为 `/i/91`、`/i/92`，跳转到 `/artworks/<同一 PID>`。结果 P 自动绑定 910，Pixiv 读取 91、92。
- 不同 PID：跳转到 `/artworks/93`。结果 P 不绑定，Pixiv 读取 0。
- 非 Pixiv 主机：跳转到 `https://evil.example/artworks/61`。结果 P 不绑定。
- 纯函数：`workLinkOf('/i/91') === null`；`pixivShortLinkOf('/i/91')` 返回 `{ url, workId: '91' }`；带用户名/密码的 URL 返回 `null`。

结论：闭合。审核原复现中的 `PIXIV_SOURCE_LINK` 短链零读取分支不再出现。

## 直接消费方与联动回归

- `input-resolve.js` 仅在 `verification` 时附带 `work`；`yandere.js`、`danbooru.js` 仅在 `verifyId` 时附带来源字段，普通读取返回形状不变。`tests/integration/platform/danbooru-fetch-post.test.mjs` 通过。
- `http-get.js` 的 `httpGet` 包装保持原默认（GET `redirect:'follow'`）；新增 `httpPostForm` 只被 `iqdb.js` 消费，表单 multipart 由 `1098 default IQDB source uploads library bytes and also accepts an image URL` 覆盖。
- `sources.js`、`search-image.js`、`wiring/misc-search.js` 的默认来源改为 `createDefaultSources()`；`tests/integration/misc-search/526-batch-persist.test.js` 仍以显式 `unconnected()` 注入验证未接入路径，全量 0 fail。
- 归属快照独立再生：`SNAPSHOT modules=483 seq=274/1 missing=0 state=28`。`cross-source-evidence.js` 仅导出 `pixivBacklinks`、`yandeBacklinks`，`stateHolders=[]`；`startup-discovery.js`、`startup-identity.js`、`iqdb.js` 均 `stateHolders=[]`；无新增 `extends`。
- 定向六文件（跨站发现、独立平台、D 作品端点、目录启动、杂图来源顺序、出网白名单）：`43 tests / 43 pass / 0 fail`，退出码 0。

## 门禁复核

| 检查 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1`（全仓） | `tests 2754 / pass 2753 / fail 0 / skipped 1`，退出码 0 |
| `node --test --test-concurrency=1 tests/integration/identity/1098-cross-source-discovery.test.mjs` | `tests 18 / pass 18 / fail 0` |
| 钩子后缀内 `src/`、`tests/` 体积 | `CODE_COUNT=0`；最大 `tests/integration/waterfall/view.test.js` 19,926 B，`src/server/main.js` 19,921 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出码 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出码 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出码 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1966`，退出码 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G、`zip_compared: true`，退出码 0 |

全仓测试在审核期间与结束时使用同一工作树，未发现测试后代码漂移。

## WARNING（不阻断）

- **W-01 报告准确性**：`rem-r1.md` §0 称审核基线“不可加载（`crossSourceBatch` 未导出、`pixivBacklinks` 调用方传数组）”。该说法与 `review.md` 的 `2747 tests / 2746 pass / 0 fail`、定向 29 项通过，以及 `artifacts/closing-25/contract-snapshot.json:4337-4346`（`cross-source-evidence.js` 明确导出 `pixivBacklinks`、`yandeBacklinks`、`crossSourceBatch`，2094 B）矛盾；基线实际可加载。整改代码本身正确，但 §0 的根因叙述不成立，建议收口记录以本报告与 `review.md` 为准，或要求执行席更正该节。
- **W-02 报告措辞**：`rem-r1.md` §4 称“证据充分性只在 `crossSourceBatch` 计算一次”。`collectBatches` 另在 `startup-discovery.js:123` 设置 `direct.sufficient`。两者是不同规则（直证 P 批 vs 纯链接批），代码不构成重复表示，但 §4 的全称表述过宽。
- **W-03 快照滞后**：`artifacts/closing-25/contract-snapshot.json` 的 SHA-256 为 `b3e51f…`，仍是整改前快照（`crossSourceBatch` 导出、2094 B）；独立再生为 `f25013…`（仅 `pixivBacklinks`/`yandeBacklinks`、4833 B）。送收口前应再生该文件。
- **W-04 陈旧注释**：`src/server/main.js:275-276` 仍写“生产默认 `createUnconnectedSources()`、零外连”，`src/server/http/routes.js:224` 仍写“生产默认零外连”；`createDefaultSources()` 现默认接入 IQDB 网络查询。行为符合本轮要求，注释应更新。`main.js` 当前 19,921 B，距 20 KB 仅 79 B，修改时不得增长超限。
- **W-05 观察**：若 Y/D 永久不可用（403/429/无端口），F-01 的“等待 Y/D 取证”会使 P 绑定无限退避重试（30 s—30 min），没有逃逸出口。这是本轮裁定的保守方向，非本轮 Diff 回归；建议后续单列“长期不可用”策略。
- **W-06 观察**：F-03 将两侧图解码为全尺寸 RGBA ushort 缓冲（`Promise.all` 并发），接近 Sharp 268 MP 上限的大图可能占用数 GB 内存。未复现，按 `REVIEW.md` §2 归观察。

## 最高要求五项

1. **功能完整**：F-01—F-04 均有独立探针与执行席用例双重证据；`export-contract` 的 `seqTests['1098']` 含 `tests/integration/identity/1098-cross-source-discovery.test.mjs`，`seqMissing=[]`。PASS。
2. **模块化**：依赖单向（快照 import 边）；`cross-source-evidence.js` 的移除会同时消除 P 回链、Y 补源、同图核验三项输出（共灭）；无 `extends`；无未登记模块级可变状态（`stateHolders=[]`，`yandeLinks` 为单次 `discoverPendingArtists` 调用内局部缓存）；四个改动源文件 4,833 / 7,721 / 6,008 / 10,119 B。PASS。
3. **禁止补丁套补丁**：F-01 落回既有 `sufficient` 语义，F-02/F-03/F-04 落回既有 `crossSourceBatch`/`verifyYandeImage`/`readPixivBacklink`；`crossSourceBatch` 改回模块私有，未保留双实现。PASS。
4. **禁止给不存在的东西加判定**：`crossSourceBatch` 无公开面；`pixivShortLinkOf`、`httpPostForm`、`readLocalImage`、`readYandeImage` 均有生产调用方；`else if (direct && linked.retry)` 由延迟探针实测可达；无不可达分支。PASS。
5. **修改空间**：短链形态只在 `source-url.js` 解析一次；PID 一致性只在 `readPixivBacklink` 判定一次；证据组数只在 `independentWorkCount` 计算一次；直证 P 批的 `sufficient` 是另一条规则。PASS（W-02 为措辞问题）。

## 结论

F-01—F-04 的根因均已闭合，独立探针与执行席用例一致；全量 2754 tests / 0 fail，`CODE_COUNT=0`，四支校验器与需求包核查全部通过；模块化、单一职责、组合优先、状态纪律与 20 KB 限制均成立。W-01—W-06 为报告准确性、陈旧注释、快照滞后与未复现的观察项，不构成五项判据的阻断。

CLOSING25_FIRST_R1: PASS
