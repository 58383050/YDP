# B05 M4 施工整改 r2（二审 S-01—S-04）

日期：2026-11-17　依据：`artifacts/B05/m4-build-second-review-r1.md` 首行 `M4_BUILD_SECOND_REVIEW_FULL: FAIL/4`（§1.2 四条，逐条按其「整改边界与验收判据」）。
判据 = 项目最高要求五项（AGENTS.md 顶部原文）。本文件只证明「四条阻断怎么解除、其余未动」，不构成审核 PASS。

## 0. 结论与改动全集

- 结论：S-01（请求生命周期）、S-02（内容字节权威）、S-03（缺页不偷换 p0）、S-04（前导门语义）全部按整改边界修正；每条都有「修前复现 → 修后同输入变绿」的实跑记录，且新增用例都做过「临时还原旧行为即变红」的反向构造。历史 F-1／F-2 未重开。
- 方案同步升 v3.2（4 处必要句 ＋ 版本/指纹元数据），变更单 `artifacts/B05/m4-plan-change-2.md`。

| 文件 | 字节 | 改动 |
|---|---|---|
| `src/web/waterfall/PreviewImage.vue` | 6202 | `:43` `dead` 生命周期位；`:62-65` `beforeDestroy` 置失效；`:70-71` `isCurrent(card)` 唯一资格判定；`:85-104` `load()` 成功/失败两条路径同判（`:92`／`:98`／`:101`） |
| `src/server/preview/hd.js` | 8860 | `:91-97` `isAnimatable({bytes})` 内容权威（删 URL/MIME 分支）；`:124` 删除 `?? res.pages[0]`；`:144`／`:185` 调用只传字节 |
| `src/web/waterfall/PreviewDialog.vue` | 10055 | `:69-70` 两通道各持一个计时值；`:108-109` 销毁清门计时器；`:162-171` `passGate` 恢复原件前导防抖；`:180`／`:186` 字段改名 |
| `tests/unit/preview/preview-format.test.js` | 4780 | `:67` 新增「695 内容权威」反例 |
| `tests/integration/preview/hd-fetch.test.js` | 14042 | `:310` 新增「691 目标页缺失不偷换 p0」 |
| `tests/e2e/waterfall/preview.spec.js` | 19259 | `:345`／`:368`（691 生命周期两反例）、`:397`（698 持续输入）；既有 17 条断言未改 |
| `artifacts/B05/m4-plan.md` | 63664 | v3.1 → v3.2（见 §3） |

## 1. S-01 · 691 请求生命周期未闭合

### 1.1 修前复现（可重跑）

探针 `D:\tmp\b05-s01-probe.mjs`：只读 SFC 的 `<script>`，剔 import、以 `return` 取 options，替身仅在 `fetch`／`URL` 边界；`window` 给空实现（拖动监听边界），不动产品文件、不构建。

```
$ node /d/tmp/b05-s01-probe.mjs
STALE_REJECT {"current":2,"image":"blob:audit-1","events":[["error","preview_fetch_failed"]]}
DESTROY_LATE {"objectUrl":"blob:audit-2","generated":2,"revoked":0}
```

读法：切到 B（`current:2`，B 已有 `blob:audit-1`）后，A 的迟到拒绝仍发出 `error`（会写当前 dialog 的 `notice`）；销毁后迟到的成功仍建了 `blob:audit-2`（`generated` 2、`revoked` 0）——两个缺陷与二审 §1.2 描述一致。

### 1.2 修法

回到既有 Image 请求提交职责，**一个资格判定**同时管成功与失败：

```
src/web/waterfall/PreviewImage.vue:70-71
    isCurrent(card) {
      return !this.dead && this.card === card;
    },
src/web/waterfall/PreviewImage.vue:62-65
  beforeDestroy() {
    this.dead = true; // 在途请求自此无提交资格（迟到结果不建 URL、不报错）
    this.release();
    this.endDrag();
  },
```

`load()` 三个提交点全部经 `isCurrent`：`:92`（收到响应）、`:98`（拿到 blob）、`:101`（catch 分支）。未 abort 请求、未在渲染后清洗、父组件不读子字段；706「关闭不终止服务端获取」保持（`fetch` 仍不中止，缓存仍在服务端完成）。

### 1.3 修后同输入

```
$ node /d/tmp/b05-s01-probe.mjs
STALE_REJECT {"current":2,"image":"blob:audit-1","events":[]}
DESTROY_LATE {"objectUrl":null,"generated":1,"revoked":0}
```

迟到失败不再发事件；销毁后迟到成功不建 URL（`generated` 仍为 1＝仅 B 那一个）。

### 1.4 用例与反向构造

- `tests/e2e/waterfall/preview.spec.js:345` `'691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃）'`：路由挂起 A → 切 B（即时给真图）→ `route.abort()` → 断言 `preview-notice` 计数 0 且图像仍在。
- `tests/e2e/waterfall/preview.spec.js:368` `'691 关闭后迟到的成功不新建 blob URL'`：`addInitScript` 计数 `URL.createObjectURL` → 挂起请求 → 关闭 → `route.fulfill(200 PNG)` → 断言计数不变。
- 反向构造（临时恢复「catch 无判定 + 销毁不置失效」）：两条均红——`Expected: 0 / Received: 1`（notice）、`Expected: 0 / Received: 1`（blob 计数）；正式实现恢复后复绿。

## 2. S-02 · 695 内容字节是最终权威

### 2.1 修前复现

探针 `D:\tmp\b05-s02s03-probe.mjs`（纯函数直调，无网络）：

```
$ node /d/tmp/b05-s02s03-probe.mjs
CONTENT {"sniffAnimWebp":"image/webp","animWebpAsGif":false,"staticWebp":false,"staticGif":false,"animGifAsWebp":true,"pngAsZipUrl":true,"zipBytes":true}
```

读法：`animWebpAsGif:false`＝含 ANIM 块的 WebP 被声明成 GIF 时放行（该排除的没排除）；`pngAsZipUrl:true`＝PNG 字节仅因 URL 后缀 `.zip` 被判动图（该放行的被排除）。

### 2.2 修法

```
src/server/preview/hd.js:91-97
export function isAnimatable({ bytes } = {}) {
  const sniffed = sniffContentType(bytes);
  if (sniffed === 'application/zip') return true;
  if (sniffed === 'image/gif') return gifFrameCount(bytes) > 1;
  if (sniffed === 'image/webp') return webpIsAnimated(bytes);
  return false;
}
```

格式只由 `sniffContentType`（既有单点）定，动画只按该格式的块结构判；`url`／`contentType` 不再入参（元数据没有覆盖内容的路径），未新建第二判定器、未加扩展名旁路。调用点 `:144`／`:185` 只传 `bytes`。

### 2.3 修后同输入

```
CONTENT {"sniffAnimWebp":"image/webp","animWebpAsGif":true,"staticWebp":false,"staticGif":false,"animGifAsWebp":true,"pngAsZipUrl":false,"zipBytes":true}
```

### 2.4 用例与反向构造

- `tests/unit/preview/preview-format.test.js:67` `'695 内容权威：声明类型/扩展名与实际字节错配时一律按字节判定'`：ANIM WebP 声明 GIF（true）、多帧 GIF 声明 WebP（true）、静态 WebP 声明 GIF（false）、静态 GIF 声明 WebP（false）、PNG 配 `.zip` URL（false）、ZIP 声明 PNG（true）。
- 反向构造（临时还原旧 `isAnimatable`）：该用例红（`ℹ tests 20 / pass 18 / fail 2`，另一条为 S-03）；恢复后 `pass 20 / fail 0`。

## 3. S-03 · 691 目标页缺失不偷换 p0

### 3.1 修前复现

同探针的 loopback 子例（本机 127.0.0.1，`pages` 只含 p0）：

```
MISSING_P1 {"requested":"p1","ok":true,"hits":["/p0.png"]}
```

读法：请求 p1，拿 p0 的 URL 去取图，`ok:true` 并把 p0 成功体当 p1 返回。

### 3.2 修法

```
src/server/preview/hd.js:124
      const page = res.pages[pageIndexOf(pageKey)];
```

删除 `?? res.pages[0]`。缺省单页 `pageKey` 为空时 `pageIndexOf` 本就是 0，无需另写分支；缺目标页时 `url:null` → 走既有「解析为空＝候选不可用」路径（无 outcome 则不记失败，全空判 `no_source`）。未加猜页校验、未补回退。

### 3.3 修后同输入

```
MISSING_P1 {"requested":"p1","ok":false,"reason":"no_source","hits":[]}
```

未请求 p0 的 URL，也未返回任何字节。

### 3.4 用例与反向构造

- `tests/integration/preview/hd-fetch.test.js:310` `'691 目标页缺失不偷换 p0：p1 缺页＝候选不可用，不请求也不返回 p0'`：前半断言 `{ok:false, reason:'no_source'}` 且 `hits` 为空；后半断言缺省单页（`pageKey:null`）仍取索引 0 并成功（`hits:['/p0.png']`）。
- 反向构造（临时恢复 `?? res.pages[0]`）：该用例红；恢复后复绿（同上 20/0）。

## 4. S-04 · 698 恢复原件前导防抖

### 4.1 修前复现

探针 `D:\tmp\b05-s04-probe.mjs`：从 `PreviewDialog.vue` 正则取**真实的** `passGate` 方法体，虚拟时钟（按方法内是否用 `Date.now` 自动选注入的时钟或假计时器），时间线 1000／1400／1600／2100／2300 ms。

```
$ node /d/tmp/b05-s04-probe.mjs
KEY_TRACE [{"t":1000,"pass":true},{"t":1400,"pass":false},{"t":1600,"pass":true},{"t":2100,"pass":true},{"t":2300,"pass":false}]
INDEPENDENT_WHEEL true
```

读法：1600 ms 那次（距首发 600 ms）放行——固定节流；原件 `debounce(fn,500,true)` 在 1400 ms 已重设静默窗口，1600 ms 应仍关门。

### 4.2 修法

```
src/web/waterfall/PreviewDialog.vue:162-171
    // 前导门（原件 debounce(fn,500,true) 语义，S-04）：每个事件都重设静默窗口且不放行；
    // 最后一次事件后静默满 500 ms 才重新武装。两通道各持一个计时值（原件两处 debounce 各自独立）。
    passGate(field) {
      const armed = this[field] === null;
      clearTimeout(this[field]);
      this[field] = setTimeout(() => {
        this[field] = null;
      }, GATE_MS);
      return armed;
    },
```

`data` 的 `keyGateAt`／`wheelGateAt` 改为 `keyGateTimer`／`wheelGateTimer`（初始 `null`＝armed），调用点同步改名（`:180`／`:186`）；`beforeDestroy` 清两计时器（`:108-109`）。`GATE_MS=500` 仍是唯一窗口常量；守卫 `canNavigate`、按键集合、工具条侧按钮路径都未动。

### 4.3 修后同输入

```
KEY_TRACE [{"t":1000,"pass":true},{"t":1400,"pass":false},{"t":1600,"pass":false},{"t":2100,"pass":true},{"t":2300,"pass":false}]
INDEPENDENT_WHEEL true
```

与原件 trace 一致（true,false,false）：1600 ms 不放行；1600+500＝2100 ms 静默到期后重新武装，放行一次；2300 ms 又关门。轮通道独立为 true。

### 4.4 用例与反向构造

- `tests/e2e/waterfall/preview.spec.js:397` `'698 持续输入只放行首发，静默 500 ms 后恢复放行'`：首发→2；+400 ms 一次、+200 ms 再一次，断言仍 2（固定节流会在第二条放行）；静默 700 ms 后再按，断言到 3。
- 反向构造（临时把 `passGate` 换回固定节流）：该用例红——`Expected "2 / 12" / Received "3 / 12"`；正式实现恢复后复绿。

## 5. 新增用例清单（名称 ＋ 实跑结果行）

| # | 文件:行 | 用例名 | 实跑 |
|---|---|---|---|
| 1 | `tests/unit/preview/preview-format.test.js:67` | `695 内容权威：声明类型/扩展名与实际字节错配时一律按字节判定` | `ℹ tests 5 / pass 5 / fail 0`（本文件） |
| 2 | `tests/integration/preview/hd-fetch.test.js:310` | `691 目标页缺失不偷换 p0：p1 缺页＝候选不可用，不请求也不返回 p0` | `ℹ tests 15 / pass 15 / fail 0`（本文件） |
| 3 | `tests/e2e/waterfall/preview.spec.js:345` | `691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃）` | 全文件 `20 passed (28.1s)` |
| 4 | `tests/e2e/waterfall/preview.spec.js:368` | `691 关闭后迟到的成功不新建 blob URL` | 同上 |
| 5 | `tests/e2e/waterfall/preview.spec.js:397` | `698 持续输入只放行首发，静默 500 ms 后恢复放行` | 同上 |

既有用例断言未改（`preview.spec.js` 只追加；`preview-format.test.js`／`hd-fetch.test.js` 原有条目逐行未动）。

## 6. 未夹带证明

相对上一轮整改报告（`m4-build-remediation-r1.md`）之后被改动的源码／测试文件全集：

```
$ find src tests -type f -newer artifacts/B05/m4-build-remediation-r1.md | sort
src/server/preview/hd.js
src/web/waterfall/PreviewDialog.vue
src/web/waterfall/PreviewImage.vue
tests/e2e/waterfall/preview.spec.js
tests/integration/preview/hd-fetch.test.js
tests/unit/preview/preview-format.test.js
```

```
$ git status --porcelain -- <上列六个路径>
?? src/server/preview/hd.js
?? src/web/waterfall/PreviewDialog.vue
?? src/web/waterfall/PreviewImage.vue
?? tests/e2e/waterfall/preview.spec.js
?? tests/integration/preview/hd-fetch.test.js
?? tests/unit/preview/preview-format.test.js
```
（M4 整批尚未提交，故这六个为本轮唯一被写的未跟踪项，与 `find` 清单逐项一致。）

——六个文件全部在本单授权内，无第五个产品文件。`artifacts/` 侧只写 `m4-plan.md`、`m4-plan-change-2.md`（新建）、`m4-build-report.md`、本文件；`_intake/`、`sources/`、`ledger/`、`artifacts/B05/fill.json`、`rule-table.md`、既有审核报告与 `m4-plan-change-1.md` 未动。未提交、未跑 `preview.spec.js` 之外的全量 e2e、未连生产（探针只用 127.0.0.1 与本地假 Cookie 值）。

## 7. gate 实跑（原样末行）

```
$ node --test
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1

$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js --output=D:/tmp/m4fix-r2-final --reporter=line
  20 passed (28.1s)

$ PowerShell: Get-ChildItem src,tests -Recurse -File | ? { $ext -contains $_.Extension.ToLower() -and $_.Length -gt 20000 }
CODE_COUNT=0

$ node tools/verify-batch-plan.mjs        -> PASS V1–V7
$ node tools/verify-schedule.mjs          -> PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   -> PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           -> PASS ZERO-READER keys=951
```

基线 1022／1021／0／1 → 现 1024／1023／0／1（+2 条 node 用例：695 内容权威、691 缺页）。

## 8. 五项逐条表态

1. **功能完整**：691（生命周期＋缺页）、695（内容权威）、698（前导门）各有可运行证据——`preview.spec.js:345／368／397`、`hd-fetch.test.js:310`、`preview-format.test.js:67`；每条另附修前／修后同输入输出（§1—§4）与反向构造红→绿。未交付段（低清封面替换、下载执行）仍按 `@B06` 归属。
2. **模块化**：四个改动文件都在既有职责内（Image 的请求提交、hd 的取图判定与页解析、Dialog 的门）——`PreviewImage.vue:70`、`hd.js:91`／`:124`、`PreviewDialog.vue:162`；无新增文件、无新增 `extends`、无新增导出；未新增模块级可变状态（`dead` 与两个计时值都是组件局部生命周期位、随组件销毁）。四文件 6202／8860／10055／19259 B，均 <20000 B。
3. **禁止补丁套补丁**：S-02 删除的是「元数据覆盖内容」的两条分支而不是再加一层判定；S-03 删除的是跨页替身而不是补一个猜页校验；S-04 换回原件 debounce 语义而不是叠一个节流修补；每条业务规则各只有一处权威实现（`isAnimatable`、`resolveUrl` 的页取值、`passGate`）。
4. **禁止给不存在的东西加判定**：`isAnimatable` 去掉 `url`／`contentType` 入参后不再有不可达的元数据分支；`resolveUrl` 不再为「页不存在」造替身；门的 `armed` 判定直接对应「有无待静默计时器」；`isCurrent` 有三个真实提交点（`:92`／`:98`／`:101`），不是无调用方公开面。
5. **必须留下良好的修改空间**：请求资格只有 `isCurrent` 一处、内容判定只有 `isAnimatable` 一处、页取值只有一行、门只有 `passGate` 一处；方案 `:172`／`:183`／`:187-190`／`:250` 四处文本与这些实现同义（变更单 2），后续改动只改对应一处。
