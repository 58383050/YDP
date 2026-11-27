# B05M5 二审 r4 阻断 B06 整改报告：相似装配单一出口

缺陷：`wiring/similarity.js` 两个分支各构造 drive 并各定义 `{ read, drive }` 出口，同一事实两处表示（违反最高要求 5）。改法：先算 `runner`（无封面供货时为 null），两条分支只在「runner 是否存在」分叉，出口收敛为函数末尾唯一一处 `return { read, drive }`。

## ① 红态

先跑现有结构断言（`tests/unit/similarity/683-runner-null.test.js`，断言 `return { read, drive\b` 出现次数＝1），源码两处命中，红态复现：

```text
node --test tests/unit/similarity/683-runner-null.test.js
✖ 683 similarity wiring assembles its export shape once (8.5534ms)
✔ 683 未就位不构造相似域：coverProvider=null 时读面可取、驱动不推进 (50.0872ms)
ℹ tests 2
ℹ suites 0
ℹ pass 1
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 751.1338
AssertionError [ERR_ASSERTION]: similarity export shape assembled 2 times
  2 !== 1
  at TestContext.<anonymous> (file:///D:/program%20files/tools/codeg-YDP/tests/unit/similarity/683-runner-null.test.js:14:10)
```

## ② 绿态

整改后：

```text
node --test tests/unit/similarity/683-runner-null.test.js
✔ 683 similarity wiring assembles its export shape once (1.1836ms)
✔ 683 未就位不构造相似域：coverProvider=null 时读面可取、驱动不推进 (26.8714ms)
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 306.8745

node --test tests/integration/similarity/684-round-complete-once.test.js
✔ 684/686 生产监听下 6 张卡只完成一次 (700.2652ms)
✔ 684/686 生产监听下 4 张卡同样只完成一次 (442.6084ms)
✔ 684/686 生产监听下 5 张卡同样只完成一次 (524.4782ms)
✔ 686 重启路径：resume() 补跑同一轮只完成一次 (1217.6191ms)
✔ 684 完成迁移幂等：第二次 completeRound 不推进 completed_seq (29.9038ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3180.4082
```

命中核对：

```text
rg -n "return \{ read, drive \}" src/server/wiring/similarity.js
63:  return { read, drive };
```

## ③ 变异红

仓库外副本 `D:\tmp\b05m5-b06-mutation-20261121-103648`（robocopy 全仓镜像 ＋ node_modules junction；源码以整改前原版覆盖，出口拆回两处）：

```text
rg -n "return \{ read, drive" <副本>/src/server/wiring/similarity.js
29:    return { read, drive: createSimilarityDrive({ runner: null, listSelection }) };
62:  return { read, drive };
```

同一条 683 用例在副本上转红：

```text
node --test tests/unit/similarity/683-runner-null.test.js   （于副本内）
✖ 683 similarity wiring assembles its export shape once (1.8862ms)
✔ 683 未就位不构造相似域：coverProvider=null 时读面可取、驱动不推进 (25.7333ms)
ℹ tests 2
ℹ suites 0
ℹ pass 1
ℹ fail 1
AssertionError [ERR_ASSERTION]: similarity export shape assembled 2 times
  2 !== 1
  at TestContext.<anonymous> (file:///D:/tmp/b05m5-b06-mutation-20261121-103648/tests/unit/similarity/683-runner-null.test.js:14:10)
```

## ④ 全量末四行

```text
node --test
ℹ tests 1192
ℹ pass 1189
ℹ fail 2
ℹ duration_ms 41597.0089
```

fail 2 归属存量基线，与本改动无关的判别证据：同两用例在变异副本（源码为整改前原版）上同样失败——

```text
node --test tests/integration/waterfall/683-admitted-pages-identity.test.js tests/unit/similarity/689-reordered-strict.test.js --test-reporter=dot   （于副本内）
test at tests\integration\waterfall\683-admitted-pages-identity.test.js:124:1
test at tests\unit\similarity\689-reordered-strict.test.js:105:1
```

两用例均不 import `wiring/similarity.js` 出口形状相关面（admitted-pages-identity 断言候选投影键形态；689-reordered-strict 断言取数模式常量），失败内容（候选投影空数组、mode undefined）与本改动的唯一变更点（出口收敛）无交集。

体积：`Get-ChildItem src,tests -Recurse -File | Where-Object Length > 20000` → count=2，均为数据表 `src\server\pinyin-table.json`（266981 B）与 `src\server\tag-cn.json`（388749 B），不在 `.git/hooks/pre-commit` 执法扩展名单（`.js/.mjs/.../.html`）内；按钩子扩展名过滤计数＝0。本改文件 3122 B。

## ⑤ 唯一出口与两分支汇合方式

- 唯一出口：`src/server/wiring/similarity.js:63` `return { read, drive };`
- 分支汇合：`src/server/wiring/similarity.js:29` `let runner = null;` → `:30` `if (coverProvider) { ...构造执行链并赋值 runner... }` → `:62` `const drive = createSimilarityDrive({ runner, listSelection });` → `:63` 统一 `return`。
- 两条分支对外签名逐字相同：无论有无封面供货，域都交出 `{ read, drive }`；`runner` 为 null 时 drive 空转行为保持不变（683 行为用例绿）。

## ⑥ 逐条自证不违反最高要求 2—5

- **最高要求 2（模块化）**：不新增 `extends`；不新增模块级可变状态（`let runner` 是函数内每次调用的局部装配变量，`@state-holder` 名单不变）；import 边零变化（依赖方向与此前一致）；文件职责不变（仍只做相似域装配，单一问题共灭成立）；文件 3122 B ≤ 20000 B；683 单元＋684 集成两分支均可脱离 UI 在域层运行。
- **最高要求 3（禁止补丁套补丁）**：不是在旧出口外套覆写或兼容层，而是把「出口形状」收回唯一权威实现，消除的正是两处重复表示这一补丁套补丁形态；无第二套 `{ read, drive }` 组装。
- **最高要求 4（禁止给不存在的东西加判定）**：无新公开面（对外仍只有 `read`/`drive`，runner 仍是域内构造物）；无不可达分支（`if (coverProvider)` 两侧各有运行证据：683 走 null 分支、684 走供货分支）；无回退兼容层。
- **最高要求 5（良好修改空间）**：出口形状单一表示（`rg` 1 命中），变异反证证明该事实由一处承载；改动仅围绕装配顺序重排，两分支内部构造逻辑逐字保留，牵涉面最小。
