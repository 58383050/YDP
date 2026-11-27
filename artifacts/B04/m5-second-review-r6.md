# B04 M5 施工二审 r6（主控转写）

> 来源：二审会话只读输出 `D:/tmp/b04m5sr6.last`，6853 字符。审核方声明「本报告以正文交付，未写入仓库」；由主控逐字转写归档，未改动正文内容。

---

FINAL: PASS/0

# B04 M5 施工二审 r6

本轮确认 R5-B01 真关闭；整改仅删除两个测试文件中三处 `, seedAccount`，合计减少 39 B，无第四处改动，无断言或功能削弱。当前候选与一审 r13、主控 gate 一致。阻断项为 0。

本报告以正文交付，未写入仓库。

## 一、候选核对

独立读取 `src/`、`tests/` 全部文件，按一审 r13 使用的清单格式计算：路径字典序排列，每行由文件 SHA256 前 16 位、字节数和路径组成，清单末尾保留 LF。

```text
开工：
FILES=351 TOTAL_BYTES=2537831
MANIFEST_SHA256=3e2179979fe520a28f4494361351504feae637a99d1215d2c327c5ab01df7db6

收工：
FILES=351 TOTAL_BYTES=2537831
MANIFEST_SHA256=3e2179979fe520a28f4494361351504feae637a99d1215d2c327c5ab01df7db6
```

两次摘要相等，且与一审 r13 §1、`artifacts/B04/evidence/m5-r10-gate-main.txt:58`、`:59` 一致。

为验证整改范围，在内存中仅补回三处 `, seedAccount`，结果如下：

| 文件 | 上轮字节数 | 当前字节数 | 减少内容 |
|---|---:|---:|---|
| `tests/e2e/fixtures/m5-env.js` | 3997 | 3971 | `:10` import、`:12` export 各删除 13 B |
| `tests/e2e/artist-panel/exception-filter.spec.js` | 13889 | 13876 | `:7` import 删除 13 B |
| 合计 | 17886 | 17847 | **39 B** |

内存还原后的全树为 351 文件、2537870 B。按上一轮记录采用的 `localeCompare` 排序、清单无末尾 LF 的格式计算，得到：

```text
ebb900f1bc655994104f58e1d080783ae8ff57f97b2748f115730e46b62c7340
```

精确匹配上一轮候选摘要。由此确认只有上述三处删除，其他文件未变，`src/` 未变。

两种清单序列化格式产生不同摘要，不能混用；本轮给定摘要与一审 r13 的格式已独立复现。

## 二、R5-B01 四条复核

### 2.1 转导链是否删除：关闭

独立检查当前文件：

```text
SEEDACCOUNT_HITS tests/e2e/fixtures/m5-env.js = 0
SEEDACCOUNT_HITS tests/e2e/artist-panel/exception-filter.spec.js = 0
```

当前代码为：

```js
// tests/e2e/fixtures/m5-env.js
10 import { startM3Env, call } from './m3-env.js';
12 export { test, expect, shot, startM3Env, call };
```

```js
// tests/e2e/artist-panel/exception-filter.spec.js
7 import { test, expect, startM3Env, seedArtist, openPanel, rowKey, useDesktop, call } from '../fixtures/m5-env.js';
```

公开面及其唯一悬挂导入均已删除，没有改名、保留兼容转导或制造新消费者。

### 2.2 字节账与越界检查：关闭

三处删除各为 `, seedAccount`，每处 13 B，合计 39 B。内存逆向还原能够精确恢复上一轮全树摘要，证据强于只检查当前 `git diff`。

未发现第四处改动；两个文件的函数体、测试体和断言均未改变。

### 2.3 权威实现与真实读取：保留正确

| 位置 | 独立核到的事实 |
|---|---|
| `tests/integration/account-health/_fixture.js:140` | 唯一 `seedAccount` 函数实现 |
| 同文件 `:142`、`:143` | 经 `call` 发出真实 `POST /api/accounts` |
| `tests/e2e/fixtures/m3-env.js:27`、`:29` | 导入并向实际消费者转导 |
| 同文件 `:103` | `seedSevenStates` 内部真实调用 |
| `tests/e2e/account-buttons-interaction.spec.js:10` | 从 `m3-env.js` 导入 |
| 同文件 `:66`、`:91`、`:106`、`:123`、`:147`、`:190` | 六处真实调用，**Σ6** |

实现体只有一处；`m3-env.js` 是有消费者的转导入口。本轮删除的是 `m5-env.js` 额外暴露的无消费者入口。

### 2.4 功能与断言是否削弱：未削弱

`tests/e2e/fixtures/m5-env.js:15` 的 `seedArtist` 保持原实现：

- `:16`、`:18` 建立画师及当前名称；
- `:21`、`:22` 经真实 `POST /api/accounts` 写账号；
- `:24`—`:27` 提交画师、平台、UID 和显示名；
- `:30` 对非 200 响应抛错；
- `:33`—`:36` 读取并返回实际建立的账号。

`exception-filter.spec.js` 五个用例仍在：

| 用例位置 | 保留的具体覆盖 |
|---|---|
| `:57` | 143/187：真实待办集合、人数、去重及无副作用；`:67`—`:72` 断言具体人数和入选、排除结果 |
| `:81` | 185/189：名称搜索互斥、草稿恢复及重新应用 |
| `:114` | 193：新增人数类提示数量为 0 |
| `:125` | 194：真实集合减少后定位相邻画师，定位不改变勾选 |
| `:167` | 192/196：集合归零退出、恢复草稿、说明文字及位置 |

独立 AST 统计：

```text
TESTS=5 EXPECT_CALLS=45 CONDITIONAL_EXPECT=0
```

结合完整字节逆向核对，确认本轮没有删除、放宽或条件化任何断言。M5 原有 121 seq 的实现及证据主体未因本次修改改变。

## 三、导出扫描方法判定

**排除整条 `ImportDeclaration` 子树这一步成立；当前树的 86/0 经独立补核可信。但 r13 脚本整体仍不是普适的真实绑定读取判定。**

独立读取 `D:/tmp/r13-exports-ast.cjs`，截去写表部分后只读运行，实际输出：

```text
TEST_FILES=182 EXPORT_FILES=20 SYMBOLS=86 NO_CONSUMER=0
```

内存负控补回本轮删除的三处内容，同脚本输出：

```text
TEST_FILES=182 EXPORT_FILES=20 SYMBOLS=87 NO_CONSUMER=1
ORPHAN tests/e2e/fixtures/m5-env.js:12 | seedAccount |
tests/e2e/artist-panel/exception-filter.spec.js:7 uses=0
```

这证明新方法能够识别 R5-B01。

但同名 Identifier 计数仍有具体漏报构造：

```js
// fixture.js
export const orphan = 99;

// consumer.js
import { orphan } from './fixture.js';
console.log({ orphan: 1 });
```

对象的非计算属性键 `orphan` 并未读取导入绑定，r13 的计数仍会把它算作一次使用。以等价内存模块实跑：

```text
r13IdentifierCount=1
realImportedBindingReads=0
CONSUMER_EXIT=0
OUTPUT={ orphan: 1 }
```

实际脚本另有两处局限：`sum` 使用的 `total` 仍包含纯转导出的 Identifier；namespace 分支在前置匹配未包含 `*` 时不能进入。因此，不能仅凭其 `86/0` 输出宣称完成任意语法下的语义引用证明。

本轮进一步按引用节点排除属性键、声明，检查同名遮蔽，并沿实际模块路径、转导关系寻找真实读取，结果仍为 **86 个导出、0 个无消费者**。上述局限没有在本候选中形成漏检项，记方法学观察，不构成功能阻断。

## 四、三处消费端死绑定判定

第 4 项原文针对的是“**无调用方的公开面**”。下面三处属于某个消费文件多导入了符号，其上游公开面均有真实调用方。

| 未使用绑定 | 上游公开面及其他真实消费者 | 判定 |
|---|---|---|
| `source-manager.spec.js:8` 的 `call` | `m5-env.js:12`；`exception-filter.spec.js:17`、`:20`、`:36` 等实际调用 | 消费端死绑定，观察项 |
| `sup-07-paging-no-side-effect.test.js:7` 的 `HOUR` | `_task-fixture.js:17`；`task-routes.test.js:23`、`:24`、`:33` 等实际读取 | 消费端死绑定，观察项 |
| `port-pool-switch.test.js:8` 的 `granted` | `port-pool-helpers.js:35`；`port-pool-dispatch.test.js:15`、`:31` 等实际调用 | 消费端死绑定，观察项 |

三处均未造成任何功能义务缺漏，不按“无调用方的公开面”阻断；也不是本轮新增改动。

## 五、gate 复核

| 检查 | 本轮实际结果与证据来源 | 判定 |
|---|---|---|
| `node --test` | 自跑：871 tests / 437 pass / 433 fail / 1 skipped；433 个错误码全部为 `EPERM` | 沙箱执行受限 |
| `node tools/verify-batch-plan.mjs` | 自跑 exit 0，`PASS V1–V7` | 通过 |
| `node tools/verify-schedule.mjs` | 自跑 exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 通过 |
| `node tools/verify-batch-table.mjs B04` | 自跑 exit 0，106/205/4，`PASS BATCH-TABLE B04` | 通过 |
| `node tools/verify-readers.mjs` | 自跑 exit 0，`PASS ZERO-READER keys=823` | 通过 |
| 代码扩展名体积 | 自扫 334 个代码文件，`GT20000_CODE_COUNT=0` | 通过 |
| 正式 Node gate | 主控实跑：871/870/0/1，exit 0 | 采信 |
| build | 主控实跑 exit 0，`built in 15.82s` | 采信 |
| 全量 Playwright | 主控实跑 `222 passed (1.3m)`；本轮未自跑全量 | 采信 |

沙箱代表性错误：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m1-db-XXXXXX'
ERROR_CODES={"EPERM":433}
```

这次自跑不能记作测试通过，也不据此判产品失败。

主控证据文件已独立打开核验：

- `m5-r10-gate-main.txt:1` 记录开始时间 `2026-11-14T09:08:22.236Z`；
- 当前候选最新修改时间为 `2026-11-14T09:00:55.305Z`，早于 gate；
- 文件修改时间为 `2026-11-14T09:10:35.450Z`；
- `:7`—`:12` 为 Node 汇总，`870 + 1 = 871`；
- `:46` 为构建结果，`:56` 为 222 passed；
- `:58`、`:59` 的文件数、字节数和摘要与本轮两次独立复算一致。

正式 gate 与当前候选对应，数值自洽，按任务约定采信；环境限制不重复列为产品阻断。

## 六、五项逐项表态

| 最高要求 | 判定 | 依据 |
|---|---|---|
| **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。 | 成立 | 本轮仅删除无读取的 import/export；测试主体、断言、全部 `src/` 未变，既有 121 seq 结论保持；正式 gate 对应当前候选。 |
| **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。 | 成立 | 未改变依赖方向或职责分层；代码文件体积自扫超限数为 0，领域测试入口保留。 |
| **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。 | 成立 | `seedAccount` 实现仍唯一位于 `account-health/_fixture.js:140`；直接删除冗余公开入口，没有新增替代实现或兼容转导。 |
| **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。 | 成立 | R5-B01 公开面和悬挂导入均消失；测试层 86 个导出补核后均有消费者；未新增判定、校验或回退。 |
| **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。 | 成立 | 改动集中于两个文件、三处符号删除；保留已有实现及有效消费者，减少一个冗余转导入口。 |

## 七、观察项

1. r13 扫描修复了 import 子树误计，但同名 Identifier 数量不能等同绑定读取数量；本轮已补核实际候选，未发现漏项。
2. 三处消费端死绑定影响整洁度，上游均有真实消费者，不造成功能缺漏。
3. r13 §3.1 将“双 Identifier 节点”描述为正则看到两处不准确：双节点属于 AST 表示，源码正则匹配该 import 文本通常只有一处。属方法说明措辞问题，不影响本轮实测结论。

## 八、最终判定表

| 必判项 | 结论 |
|---|---|
| 开工、收工候选摘要相同并匹配一审 | 成立 |
| 三处删除合计 39 B，无第四处改动 | 成立 |
| R5-B01 真关闭 | 成立 |
| 上游实现及六处调用保留 | 成立 |
| `seedArtist` 真实账号写入、五个用例及断言未削弱 | 成立 |
| 测试层无新增无消费者公开面 | 成立，补核 86/0 |
| 三处死绑定构成功能阻断 | 否 |
| gate 全绿 | 成立；四校验器和体积自跑，正式 Node/build/e2e 采信匹配候选的主控证据 |
| 五项最高要求 | 全部成立 |
| 阻断清单 | 无 |

FINAL: PASS/0
