# B05 M5 整改 r10-b06b 报告

范围：承接 r10-b06（`wiring/similarity.js` 只交 `{ read, drive }`）。把四个仍在读
`domain.runner／admission／executor／repository` 的测试改接到真实产品面；产品侧不新增导出、
测试钩子或替身成员。

## 1. 四文件改接方式

| 文件 | 改前读的已删成员 | 新入口 | 保住的语义与断言 |
|---|---|---|---|
| `tests/unit/similarity/681-comparator-production.test.js:63` | `domain.executor`（L48—49）、`domain.repository`（L55） | `domain.drive.onEntry()`（L63）→ `domain.read.getLatestRound(7)`（L64） | coverProvider 只供 `factsOf`／`coverOf`、不供比较函数；轮完成且 `clusters.length === 1`、簇成员 `[1,2]`（L65—70），证明组合根注入的 comparator 真跑出 match 并落账 |
| `tests/unit/similarity/683-runner-null.test.js:20` | `domain.runner`／`domain.admission`（L19—20） | `Object.keys(domain)`、`domain.read`、`domain.drive.onEntry/onRoundClosed/resume`（L20—25） | 未就位只交读面＋空转驱动（键恰为 `drive,read`）；三驱动跑完 `read.getLatestRound(7) === null`（L26），即不建轮、不写伪事实 |
| `tests/unit/similarity/684-artist-settle.test.js:59` | `domain.runner.startForSelection/runPending`（L49—50）、`domain.repository`（L51） | `domain.drive.onEntry()`（L59）→ `waitCompleted(domain.read, 7)`（L60） | 全轮 `countPendingWorks=2`（他画师）而本画师 0：轮仍 `completed`，同封面两卡成 1 簇、成员 `[1,2]`（L61—66） |
| `tests/integration/similarity/684-round-complete-once.test.js:85` | `domain.runner.startForSelection/runPending`（L84—85）、`domain.repository`（L94/107/116—117/124）、`domain.runner.resume`（L121） | `domain.drive.onEntry()`（L85）＋`domain.drive.resume()`（L127）→ `domain.read.getLatestRound(7)`（L100/113/122—123/130） | 6/4/5 卡均只完成一次（`completedSeq=1`、完成通知 1 条、`maxLive=1`、页对不重评）；resume 只推进 running 轮且仍只完成一次；持久层幂等用例不变（直接读 repository，未触及域包裹对象） |

改后无任何测试读域内构造物：`rg -n "domain\.(runner|admission|executor|repository)" tests/`
→ `RG_HITS=0`（退出码 1）。

## 2. 红态（改前实测）

命令（改前，四文件）：

```
node --test tests/unit/similarity/681-comparator-production.test.js tests/unit/similarity/683-runner-null.test.js tests/unit/similarity/684-artist-settle.test.js tests/integration/similarity/684-round-complete-once.test.js
```

实际输出（摘要）：

```
ℹ pass 1
ℹ fail 7
  TypeError: Cannot read properties of undefined (reading 'startForSelection')   ×5
    actual: undefined,
  + undefined
    actual: undefined,
```

逐文件归因：681 在 `assert.ok(domain.executor)`（原 L48）得 `undefined`；683 在
`assert.equal(domain.runner, null)`（原 L19）得 `actual: undefined, expected: null`；
684 单元与 684 集成的 `runner.startForSelection`（原 L49／L84、resume 路径同 helper）
读 `undefined` 抛 TypeError；集成的 `domain.repository`（原 L94 等）同因不可达。
唯一通过的是 684 集成末尾的持久层幂等用例（不读域包裹对象）。

## 3. 绿态（四文件）

```
node --test tests/unit/similarity/681-comparator-production.test.js tests/unit/similarity/683-runner-null.test.js tests/unit/similarity/684-artist-settle.test.js tests/integration/similarity/684-round-complete-once.test.js
```

```
✔ 684/686 生产监听下 6 张卡只完成一次 (636.1196ms)
✔ 684/686 生产监听下 4 张卡同样只完成一次 (454.9412ms)
✔ 684/686 生产监听下 5 张卡同样只完成一次 (505.7142ms)
✔ 686 重启路径：resume() 补跑同一轮只完成一次 (1195.748ms)
✔ 684 完成迁移幂等：第二次 completeRound 不推进 completed_seq (20.7302ms)
✔ 681 生产注入：组合根用 comparator.js 判定，不向封面提供方取比较函数 (103.618ms)
✔ 683 未就位不构造相似域：coverProvider=null 时读面可取、驱动不推进 (30.5856ms)
✔ 684/686 同轮他画师有待发布作品时本画师仍可完成 (82.029ms)
ℹ tests 8
ℹ pass 8
ℹ fail 0
ℹ skipped 0
```

## 4. 变异红（两次，改后已还原）

### 4.1 `read` 轮事实改死 → 683 红

临时把 `src/server/similarity/read.js` 的 `getLatestRound` 改为恒返回
`{ roundId: 1, artistId, status: 'running' }`，跑 683：

```
ℹ fail 1
AssertionError [ERR_ASSERTION]: 封面未就位时不得构造轮次事实
  actual: { roundId: 1, artistId: 7, status: 'running' },
  expected: null,
```

### 4.2 `drive.onEntry` 置空 → 684 红

临时把 `src/server/similarity/drive.js` 的 `onEntry` 改为空实现（`return;`），跑 684
单元＋集成：

```
✖ 684/686 生产监听下 6 张卡只完成一次
  TypeError: Cannot read properties of null (reading 'status')
✖ 684/686 生产监听下 4 张卡同样只完成一次
  AssertionError [ERR_ASSERTION]: 完成通知应只有 1 条，实得 0
✖ 684/686 生产监听下 5 张卡同样只完成一次
  AssertionError [ERR_ASSERTION]: 完成通知应只有 1 条，实得 0
✖ 686 重启路径：resume() 补跑同一轮只完成一次
  TypeError: Cannot read properties of null (reading 'status')
✖ 684/686 同轮他画师有待发布作品时本画师仍可完成
ℹ fail 5
```

还原证据：`read.js` 现为 `7: getLatestRound: (artistId) => repository.getLatestRound(artistId),`，
SHA256 前 16 位 `74D6961128D83D78`；`drive.js` 现含 `11: runner.startForSelection(artistIds);`
与 `12: runner.runPending({ artistId })`，SHA256 前 16 位 `6F63ED2DA9B56692`。还原后四文件
复跑 8/8 pass（§3）。

## 5. 全量 `node --test`

```
node --test
...
ℹ tests 1177
ℹ pass 1176
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

## 6. `domain.js` 注释同步

`src/server/waterfall/domain.js:4` 原写「`foundation.js` 只是本函数的面投影」，该文件已删；
改为「相似读面只经此函数注入；两域共享本函数的同一实例，不另建面投影。」

## 7. 未解决

无。四条语义（比较器真被调用、未就位不构造、同轮他画师不阻塞、同轮只完成一次）均有 `read`
读面可观测的事实，未出现「只能靠内部实例观测」的情况。

## 8. 五项自证

- **1 功能完整**：四文件 8 用例绿；每文件入口与断言见 §1；红→绿与两次变异红见 §2—§4；
  全量 1177 条 fail 0 见 §5。未丢 seq：681／683／684（两文件）测试名与断言语义原样保留。
- **2 模块化**：只消费导出面 `read`／`drive`（含真实 `onEntry`／`resume`／`getLatestRound`），
  无深引用、无内部字段读写；未新增导出、测试钩子或替身；未新增 `extends`；无新增可变状态；
  四文件体积 2937／1359／2773／7601 B，均 ≤20000 B。三个测试内 `waitCompleted` 是等待真实
  异步链的计时原语（非业务事实），各自文件内自足，未跨模块复制产品语义。
- **3 禁止补丁套补丁**：产品代码仅改 `waterfall/domain.js:4` 一句过时注释；`wiring/similarity.js`、
  `server/main.js`、`similarity/*` 未改，无兼容层／旁路；两次变异改动用例后均按行还原（§4）。
- **4 禁止给不存在的东西加判定**：断言只落在真实存在的 `read`／`drive` 导出；683 的
  `Object.keys(domain)` 是对「只交两个生产面」这一现存契约的守护，不新增公开面、不重复校验上层
  不变量、无不可达分支与「以后可能」回退。
- **5 良好修改空间**：改动局限在四个测试文件＋注释一处；681／683／684 单元／684 集成各改各的
  入口，互不牵连；轮事实唯一来源＝`read.getLatestRound`，测试未另建第二套轮状态表示。
