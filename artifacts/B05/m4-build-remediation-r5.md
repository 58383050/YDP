# B05 M4 施工整改 r5（S-07：HTTP 200 后浏览器解码失败未闭合）

判据 = 项目最高要求（五项）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

日期：2026-11-17　整改依据：`artifacts/B05/m4-build-second-review-r6.md` §5.7／§8.3
范围：仅 S-07。S-01—S-06／F-1／F-2 已闭合项未重开。

## §0 结论与改动文件

**结论：S-07 闭合。** 当前有效代、当前作品、HTTP 200、`res.ok`、Blob 成功之后，字节若不能被浏览器解码，
现在不再发布 `objectUrl`：占位保留、`<img>` 不挂载、既有 `onImageError` → `preview_fetch_failed` 文案照常显示，
该次临时 blob URL 当场回收；迟到失败（切卡/关闭/A→B→A）沿用同一 `isCurrent(token)` 判定丢弃。

| 文件 | 本次改动 | 字节 |
|---|---|---:|
| `src/web/waterfall/PreviewImage.vue` | 发布前解码判定＋失败单一出口＋URL 回收 | 7812 |
| `tests/e2e/waterfall/preview.spec.js` | 新增 4 条 S-07 e2e；既有 13 条断言未改 | 18040 |
| `artifacts/B05/m4-build-report.md` | 691 行实现位置/证据/状态与 §8-10 整改记录 | 28975 |
| `artifacts/B05/m4-build-remediation-r5.md` | 本报告 | （自身） |

**契约未变**：`PreviewImage` 的 props（`card/angle/mode/zoomed`）与 `error(reason)` 事件不变；
`PreviewDialog.onImageError` 的既有文案映射不变；`load()` 仍是组件内部方法。未新建 `m4-plan-change-4.md`。

## §1 S-07

### 1.1 原件／方案依据

- 方案 `m4-plan.md:309`（691）：无本地且上游失败时「保持占位、不渲染破图，且 dialog 内出现如实原因文本」；
  方案 `:92` 与 §5.4：`PreviewImage` 负责「图像显示：占位→HD 替换……加载/失败/排除三态」，只向上 `error(reason)`。
- 原实现只覆盖到 HTTP/Blob：`PreviewImage.vue` 旧 `:95-104` 在 `res.ok` 后立即
  `this.objectUrl = URL.createObjectURL(blob)`；真正的浏览器解码发生在其后，失败不进入 fetch 的 `catch`，
  故 `img.complete=true` 但 `naturalWidth=0` 时占位已移除、提示为空（reviewer §5.7 实跑）。

### 1.2 修法选型与反例

选「临时 URL 先解码、通过后才发布」：

1. `probeUrl = URL.createObjectURL(blob)` 后 `await new Image().decode()`；
2. 解码失败抛错 → 与 `res.ok===false`／`fetch`/`blob` 异常共用 `fail(token, reason)` 唯一失败出口；
3. 通过且 `isCurrent(token)` 成立才 `this.objectUrl = probeUrl`；未发布的 `probeUrl` 在 `finally` 回收。

**为什么不用 `<img @error>` 一条路**：reviewer 允许但要求能区分「这一代这一次 URL」与上一代迟到的 error；
`event.target.src === this.objectUrl` 在 A→B→A 下会被新代覆盖而误判。要做到可靠得再持一份「代→URL」映射，
等于给同一资格事实加第二套表示；且失败前坏字节已挂到 `<img>`，与「不渲染破图」相抵。

**反例考虑**：

- 24 B 坏 PNG（可被嗅探为 PNG、不可解码）：解码判定拒绝，`<img>` 从未挂载，占位保留（§1.4 修后输出）。
- 75 B 有效 PNG：同一路径正常发布，`naturalWidth=2`（同段输出，排除「一概不显示」的假修复）。
- 迟到成功/失败：`fail()` 与发布前都过同一 `isCurrent(token)`；A→B→A 回到同一张卡也是新代（§1.6）。

没有新增格式嗅探器、第二词典、猜页、统一超时、重试或显示后清洗链；能否解码由浏览器回答。
失败代从未写入 `objectUrl`，因此不存在需要 `release()` 清理的「已发布坏 URL」；回收实现只有 `revoke(url)` 一处，
`release()` 与失败路径共用它，不是两套回收逻辑。

### 1.3 落点行号

| 位置 | 内容 |
|---|---|
| `src/web/waterfall/PreviewImage.vue:71-73` | `isCurrent(token)`：唯一代次资格判定（未改） |
| `:75-77` | `revoke(url)`：`revokeObjectURL` 的唯一实现（已发布/未发布 URL 共用） |
| `:78-81` | `release()`：沿用原语义（回收并清空 `objectUrl`），改为调用 `revoke` |
| `:90-93` | `fail(token, reason)`：HTTP 非成功／取字节异常／解码失败的唯一提交出口 |
| `:96-100` | `canDecode(url)`：同一 blob 的临时 URL 交浏览器 `decode()` |
| `:104-129` | `load()`：取字节→临时 URL→解码→通过才发布；`finally` 回收未发布 URL |
| 模板 `:13-26` | 未改：仍以 `!objectUrl` 决定占位与 `<img>`；失败代不产生 `objectUrl` |

### 1.4 修前／修后同输入输出

输入与 §8.3 相同：`work1` = 75 B 有效 PNG 的前 24 B（HTTP 200、`image/png`、Content-Length 24）；
`work2` = 完整 75 B 2×2 PNG。取图链为当前源码 `createHdFetcher→createPreviewCache→createPreviewRoutes→createHandler`，
页面来自当前 `dist/web`。

**修前**（§8.3 脚本原文，断言的是当时现状）：

~~~text
DECODE_REAL_CHAIN {"workId":1,"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":1,"complete":true,"naturalWidth":0,"naturalHeight":0,"placeholder":0,"notice":null}
DECODE_VALID_CONTROL {"workId":2,"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"naturalHeight":2,"placeholder":0,"notice":null}
EXIT=0
~~~

**修后**（同脚本同输入；仅把坏图分支的等待从 `preview-image` 改为 `preview-notice`，并把 `img` 字段改为空安全，
因为失败代不再挂载 `<img>`）：

~~~text
DECODE_REAL_CHAIN {"workId":1,"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":0,"complete":null,"naturalWidth":null,"naturalHeight":null,"placeholder":1,"notice":"高清原图获取失败，已保留占位"}
DECODE_VALID_CONTROL {"workId":2,"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"naturalHeight":2,"placeholder":0,"notice":null}
EXIT=0
~~~

### 1.5 反向验证（新用例确实会红）

在未修源码（本仓接手态）上先构建 `dist`、再跑新用例：

~~~text
[1/1] 691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）
Error: expect(locator).toContainText(expected) failed
Locator: getByTestId('preview-notice')
Expected substring: "高清原图获取失败，已保留占位"
Timeout: 5000ms
Error: element(s) not found
~~~

同一未修态下 §8.3 脚本输出 `placeholder=0`、`notice=null`（§1.4 修前段），与 reviewer 基线一致。
修法落地后两条同时转绿（§1.4 修后段、§1.6、§3.3）。

### 1.6 迟到失败不污染（实跑）

~~~text
[1/2] preview.spec.js:111:1 › 691 A→B→A 之后迟到的解码失败不提交（不写提示、不换图）
[2/2] preview.spec.js:138:1 › 691 关闭后迟到的解码失败不污染下一次打开
  2 passed (4.9s)
EXIT=0
~~~

两条用例的实际动作：A1 请求挂起 → B 显示有效图 → 回 A（A2 有效）→ A1 才以 24 B 坏字节返回；
以及 A1 挂起 → 关闭预览 → A1 才返回坏字节 → 重开 A2 有效图。两次都断言提示 0 条、当前 `src` 不变、
重开 `naturalWidth=2`。资格判定仍是 `isCurrent(token)` 同一处（`PreviewImage.vue:71-73`、`:90-93`、`:113/:119/:122`）。

### 1.7 解除判据逐条对应

| # | 判据 | 证据 |
|---:|---|---|
| 1 | 仅当前有效代可提交解码失败 | `fail()` 唯一出口 `PreviewImage.vue:90-93`；用例 `preview.spec.js:111`、`:138`，既有 `:260`、`:285`、`:314` 仍 PASS |
| 2 | 坏图回占位＋既有文案，无新 reason/文案 | 修后输出 `placeholder=1`、`imageCount=0`、`notice="高清原图获取失败，已保留占位"`；`PreviewDialog.vue:157-160` 未改 |
| 3 | 该次 URL 回收，无悬挂 blob | `finally` `:127-129` + `revoke` `:75-77`；用例 `:69` 断言 `{created:1, revoked:1}` |
| 4 | 失败后切有效图正常显示、提示清空 | 用例 `preview.spec.js:95`（`naturalWidth=2`、notice 0 条） |
| 5 | 关闭后迟到失败不污染下一次打开 | 用例 `preview.spec.js:138` |
| 6 | 既有断言不放宽 | `preview.spec.js` 13 条既有用例逐字未改，17 passed（§3.3） |

### 1.8 新增用例名

- `691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）`（`preview.spec.js:69`）
- `691 解码失败后切到有效图：恢复显示并清空提示`（`:95`）
- `691 A→B→A 之后迟到的解码失败不提交（不写提示、不换图）`（`:111`）
- `691 关闭后迟到的解码失败不污染下一次打开`（`:138`）

## §2 未夹带证明

- **未触碰已闭合实现**：`PreviewDialog.vue`、`preview-model.js`、服务端 `preview/hd.js|cache.js|routes.js`
  均未改；S-01（`isCurrent`）判定逻辑逐字未变；S-02 内容权威、S-03 缺页不顶替、S-04 前导门、S-05 列数、
  S-06 译表就绪、F-1 切图不改档、F-2 归零写点均未改。
- **既有断言未放宽**：`preview.spec.js` 原有 13 条用例的测试体未改，只在其后追加 4 条；本次 17 passed
  同时覆盖 691 成功、404、415 相邻面（既有 HTTP 失败用例）、请求拒绝、销毁、S-01 代次与 A→B→A 往返。
- **同一事实单一表示**：失败提交只在 `fail(token, reason)`；`revokeObjectURL` 只在 `revoke(url)`；
  `objectUrl` 仍只有 `load()` 发布与 `release()` 复位两个写点（与改前同一职责面）。
- **无新增面**：未加 prop／事件／公开方法；未新建产品文件；无新依赖；无 `extends`；无模块级可变状态。
- **记账未动**：`m4-plan.md`、`fill.json`、`rule-table.md`、`m4-plan-change-1/2/3.md` 未改；
  契约未变，故未出 `m4-plan-change-4.md`。
- **工作区**：`git status --porcelain -uall -- src/web/waterfall/PreviewImage.vue tests/e2e/waterfall/preview.spec.js artifacts/B05/m4-build-report.md artifacts/B05/m4-build-remediation-r5.md`：

~~~text
?? artifacts/B05/m4-build-remediation-r5.md
?? artifacts/B05/m4-build-report.md
?? src/web/waterfall/PreviewImage.vue
?? tests/e2e/waterfall/preview.spec.js
~~~

  上述路径均为 B05 未提交工作树内的未跟踪文件（`src/web/waterfall/` 与 `tests/e2e/waterfall/` 整目录原本即 `??`）。
  本轮 07:00 后 `src/`、`tests/`、`artifacts/B05/` 下被写的文件只有 `PreviewImage.vue`、`preview.spec.js`、
  `m4-build-report.md` 与本报告；
  仓库 `test-results/` 与仓内截图目录中由本轮早期红跑产生的文件已清理，最终 e2e 从 `D:/tmp` 运行。

## §3 gate 原样输出

### 3.1 `npm run build`

~~~text
../../dist/web/index.html                   0.44 kB │ gzip:   0.32 kB
../../dist/web/assets/index-DP87U7ey.css  770.74 kB │ gzip:  94.41 kB
../../dist/web/assets/index-Dw9bOO9A.js   400.08 kB │ gzip: 118.55 kB
✓ built in 15.62s
EXIT=0
~~~

### 3.2 `node --test`

~~~text
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ skipped 1
EXIT=0
~~~

### 3.3 定向 e2e

本 shell 无 taskkill 权限，仓内配置的全局 `webServer` 拆除必然超时（reviewer §3.3 已记录同一环境事实）。
按既有做法复用 `%TEMP%/b05-m4-r4-pw.config.mjs`（只省略这些 spec 不消费的全局 webServer），cwd=`D:/tmp`：

~~~text
node "D:/program files/tools/codeg-YDP/node_modules/@playwright/test/cli.js" test waterfall/preview.spec.js \
  --config "%TEMP%/b05-m4-r4-pw.config.mjs" --reporter=line --output D:/tmp/b05-m4-r7-e2e-utf8

[4/17] … 691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）
[5/17] … 691 解码失败后切到有效图：恢复显示并清空提示
[6/17] … 691 A→B→A 之后迟到的解码失败不提交（不写提示、不换图）
[7/17] … 691 关闭后迟到的解码失败不污染下一次打开
 17 passed (18.2s)
EXIT=0
~~~

### 3.4 单文件体积（代码扩展名）

~~~text
COUNT=0

Name              Length
waterfall.spec.js  19939
repository.js      19819
view.test.js       19732
~~~

### 3.5 四校验器

~~~text
tools/verify-batch-plan.mjs
PASS V1–V7

tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

tools/verify-batch-table.mjs B05
统计：未实现 42 / 已实现 53 / 待依赖 10 / （待填） 48
PASS BATCH-TABLE B05

tools/verify-readers.mjs
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=951
~~~

## §4 五项逐条表态

1. **功能完整**：S-07 的 6 条解除判据逐条有可运行证据（§1.7 表）；坏图/有效图同脚本实跑（§1.4），
   迟到失败两条定向实跑（§1.6），既有 13 条未放宽（§3.3 的 17 passed）。无 seq 丢失；本项只领 S-07。
2. **模块化**：解码判定留在 `PreviewImage` 既有显示职责内（`PreviewImage.vue:96-100`），未上移父组件；
   失败出口 `fail`（`:90-93`）与 URL 回收 `revoke`（`:75-77`）各一处；未加 prop/事件、未深引用他模块内部；
   未新增 `extends`，无新增模块级可变状态；`PreviewImage.vue` 7812 B、`preview.spec.js` 18040 B，均 < 20000 B。
3. **禁止补丁套补丁**：没有第二套资格判定或第二条失败通道，也没有兼容分支；旧「立即发布」被同一处替换，
   不是覆写/旁路。解码失败与 `res.ok===false` 共用 `fail()`。
4. **禁止给不存在的东西加判定**：不判定格式/动画（那是 `hd.js` 已做的服务端事实），只用浏览器 `decode()`；
   无超时、重试、profile 开关或「以后可能」回退；`revoke(url)` 两个调用方都是现存路径，无空面。
   `fail()` 内的资格判定是「失败提交」唯一一处；`load()` 的 `:113/:119/:122` 分别守住
   「不为过期代读 body／建临时 URL／发布」三个不同转移，不是对同一不变量的重复校验。
5. **良好修改空间**：新增失败原因若未来出现，只扩 `fail()` 的入参与现有文案映射，不改发布/回收路径；
   `revoke` 集中了 URL 回收，后续预览资源类型增加不会复制 `revokeObjectURL`；测试按功能追加，未重排既有用例。

—— 本报告不判 PASS，交一审与二审。
