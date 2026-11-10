| 核查项 | 二审结论 | 独立复核结果 |
|---|---|---|
| 候选身份 | PASS | 三件候选 SHA-256、已给字节数全部一致 |
| gate 1、2 | 日志复核通过 | build 成功；550/549/0/1；全量 83 passed；smoke 1 passed |
| gate 3、P2 覆盖 | PASS | spec 192 张＋残留 8 张；83/83 用例有图，miss=0；s1—s6 齐全 |
| gate 4 | 日志＋静态复核通过 | 单一守卫；反向探针日志明确 FAIL，还原后 PASS |
| gate 5、PVR-E02 | PASS | 四行齐备，缺口五要素齐全 |
| 修法与守恒 | PASS | 单一 auto fixture；439 件基线逐件比较，差异 0 |
| gate 表旧指针 | 不阻断 | 指针滞后，整改后证据明确且结论一致 |
| 五项整体认定 | **FAIL** | **PVS-E01：权威验收矩阵未勾满，不能认定功能完整 PASS** |

本报告仅输出正文，未修改仓库。应用 prove-it 与 stop-that-shit 的只读 review 指引。未以一审 PASS 代替复核。

**逐项实产**

1. **候选哈希**

独立使用 `python -B -`，逐件执行 `Path.read_bytes()`、`len()`、`hashlib.sha256(...).hexdigest()`：

| 文件 | 字节 | 实算 SHA-256 |
|---|---:|---|
| `prove-it-验收.md` | 15155 | `7584424a82a6bb4bf7cd12796dfd940be9303300885dd25fa3cdbacb3c5422a6` |
| `tests/e2e/fixtures/proof.js` | 2686 | `880ef12587bd817e47a0e71c64cb9160c6d7fe895e568426ee4c0c66c11eaf7d` |
| `prove-m6fix-shots2.txt` | 1221 | `13c4ea752ebaf87c8ae11fe265a84ba75fdbdc5324d2224e91d9f9674ad798e5` |

审核结束再次计算，三件均未变化。

2. **六条 gate**

本会话为只读环境；build、e2e、smoke 会写产物或截图，反向探针会修改源码，因此采用派单允许的原始日志与静态复核路径。四条测试命令均未在本席现场执行，也未声称遭遇过 EPERM。

使用 Python 全文读取 `prove-m6fix-*.raw.out/.err`、`prove-m6-*.raw.out/.err`，逐行扫描并提取末段，结果如下：

| 命令 | 整改后日志实产 |
|---|---|
| `npm run build` | `✓ built in 13.25s`；519 modules；stderr 1,334,224 B，为弃用警告，错误关键字扫描 0 |
| `npm test` | `tests 550 / pass 549 / fail 0 / cancelled 0 / skipped 1 / todo 0`；末行 `duration_ms 7613.5672` |
| `npx playwright test` | 83 条 `[chromium]` 用例记录，全部 `ok`；末行 `83 passed (37.2s)` |
| `npx playwright test tests/e2e/smoke.spec.js` | 末行 `1 passed (2.5s)` |
| platform 子集 | 5 条成功记录；末行 `5 passed (24.8s)` |

node、e2e、smoke、subset 的 `.raw.err` 均为 0 B。原始日志本身没有记录 shell 退出码，故这里不把报告所写 `*_EXIT=0` 冒充为本席取得的进程退出码。

旧日志另行核得 build `13.61s`、全量 `37.5s`，对应报告 L20/L21 的引用。

gate 4 的原始反向日志明确包含：

```text
Error: 控制台/页面错误 1 条（URL: http://127.0.0.1:15199/）：
  - prove-it-reverse-probe
1 failed
```

还原日志末行 `1 passed (2.4s)`。当前 `src/web/main.js` 实算：

```text
526fcdcb2d46bff0a8d53358a34daa77e344bb28821ea094f589c12511f9ed11
```

gate 5 四行齐备。gate 6 的本席独立复核已执行，但整体判据受到 PVS-E01 阻断。

另现场执行了五条只读校验，均 exit 0：

```text
核查R275.py             PASS_PACKAGE_CHECKS_ONLY
verify-batch-plan.mjs   PASS V1–V7
verify-schedule.mjs     PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-batch-table.mjs  PASS BATCH-TABLE B03
verify-readers.mjs      PASS ZERO-READER keys=542
```

其中批次表实产仍为：**已实现 94／待依赖 44／未实现 58**。这些结构校验不证明勾选表已收口。

3. **截图两集合复算**

独立脚本从实际 `*.spec.js` 文件名推导 spec 集合，逐张检查：

```python
v = p.read_bytes()
assert v[:8] == b'\x89PNG\r\n\x1a\n'
assert v[12:16] == b'IHDR'
width, height = struct.unpack('>II', v[16:24])
```

| 集合 | 目录数 | PNG | 无效 | 字节范围 |
|---|---:|---:|---:|---:|
| spec | 12 | 192 | 0 | 4513–248969 |
| 历史残留 | 6 | 8 | 0 | 4254–39370 |
| 磁盘合计 | 18 | 200 | 0 | — |

spec 各目录：

```text
interaction 19   visual 11       exception-filter 6
fast-scroll 8    other-sources 14 panel-shell 20
platform-accounts 3              platform-connection 2
review-workbench 91              row-state 8
smoke 1                         source-manager 9
```

尺寸分布独立复算：

- spec：1280×720＝78，1200×800＝65。
- 其余均宽 1280：高度 890/1097/1304/1456/1484/1812/1944/2004/2144/2183/2295/2681 各 3 张；741/754/783/891/2095 各 2 张；742/1006/2003 各 1 张。
- 残留：1280×720＝6，1200×800＝2。

与 `shots2.txt`、报告 L12/L22/L33/L59/L61/L66 一致。platform 五张全部在盘，`-s1-` 至 `-s6-` 各一张齐全。

本席实际打开三张原图：interaction 的 s1、visual 三态图、review-workbench 坏响应结果未知图。均可正常显示，分别可见账号按钮、三态区分及“提交结果未知／刷新核对”反馈。截图不能单独证明未跳转或持久化，这些行为仍由断言承担。

4. **每例至少一张**

独立解析 12 个 spec 的 `test('title', ...)`，按源码正则映射：

```python
slug = re.sub(r'[\\/:*?"<>|\s]+', '-', title)
```

按完整 slug 核匹配边界，结果：

```text
interaction 9/9      visual 11/11
exception-filter 5/5 fast-scroll 5/5
other-sources 7/7    panel-shell 10/10
row-state 8/8        source-manager 5/5
platform-accounts 3/3
platform-connection 2/2
review-workbench 17/17
smoke 1/1
TOTAL_TESTS 83 MATCHED 83 MISS []
```

这是当前磁盘覆盖结论；本席没有现场重跑来证明全部截图均由本次运行生成。

5. **修法合规**

执行：

```text
git diff HEAD -- tests/e2e/fixtures/proof.js
rg -n "page\.on\(|afterEach\(|screenshot\(|from .*proof.js|from .*m5-env.js|from '@playwright/test'" tests/e2e
```

确认：

- 仅 `proof.js:24` 一处 `page.screenshot()`。
- 无顶层 `test.afterEach()`；落图由 `shotAfterEach` auto fixture 承担。
- `consoleGuard` 相对 HEAD 无代码改动。
- 6 个 spec 直接导入 proof，另 6 个经 `m5-env.js` 导入并转出同一 `test`。
- 只有一套 console/pageerror 监听；其他五处监听为既有 request 观测。
- `shotAfterEach` 依赖 `page`，在 `await use()` 后截图；没有模块求值时注册 hook 的旧生效条件。
- 未发现第二套落图、监听或为验收新增产品消费者。

6. **PVR-E02、旧口径与指针**

PVR-E02 的缺口、根因、修复、修复后实证、兜底观察五项齐备。

逐句判断：L33/L35 已明确区分修复前缺图与修复后覆盖；L10 的“单一实现不变”后面紧接整改机制说明，可理解为职责与唯一实现位置不变；这些均未覆盖或否认旧缺口。L66 所称“功能完整 PASS”则受下述 PVS-E01 阻断。

`84/67/4254–248969/200/200` 仅在 L61 作为旧错误口径引用；`195 张` 明确标为修复前历史态。未发现它们被继续作为当前 spec 集合结论。

**L20/L21 旧日志指针不单独阻断第 5 项。** 两组日志属于不同运行，报告 L11及整改记录已明确给出整改后权威证据；计数与产物一致，差异为耗时。它属于报告指针滞后，未形成第二套业务规则或不可回查的 gate 结论，可在建主干首轮统一。另 L39“artist-panel 5 spec”应为 6，亦属不影响实际接线证明的文字滞后。

7. **守恒**

独立读取 `D:/tmp/pvr2-baseline.json` 和 `pvr2-report.json`，对其中每个路径重新计算 SHA-256：

```text
archives 2  candidate 1  config 4  frozen 1
new_evidence 16  old_evidence 13  shots 200
src 99  tests 103
TOTAL 439  DIFF []
```

结束时再次逐件复算，仍为 `439 / DIFF []`。

冻结件实算：

```text
c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc
```

M3 存档实算与 `git show HEAD:artifacts/B03/prove-it-验收.md` 均为：

```text
500d33dbfdefa21c07b05e77f82707290774001600ae43ec57c7eb6760ce41b9
```

其他关键实算：

```text
prove-m6-shots.txt
8f0daa6c35013988039865650b33da81290659aac626e3c99ea5add5aacc12e9

prove-it-first-review-r1.md
48c76dd8a11c0bb17b4459ca304e314345107648500d339173c27013cff201ad
```

与整改前 `pvr-final.json` 共有路径比较，非截图变更仅为报告与 `proof.js`；99 个 src 文件及冻结件均无变化。截图有复跑变化及 platform 新图，不能把整个整改过程描述为“只变两文件＋文本证据、截图零变化”；口径补正后至当前的截图字节守恒成立。

**五项认定**

| 最高要求 | 认定 | 依据 |
|---|---|---|
| 1 功能完整 | **FAIL** | 权威勾选表未勾满；PVS-E01 |
| 2 模块化 | PASS | 本次修复留在 proof 既有职责，消费方统一使用扩展 fixture |
| 3 禁止补丁套补丁 | PASS | 删除旧 hook，同一落图职责仅一处实现 |
| 4 禁止给不存在的东西加判定 | PASS | 未新增判断分支、回退或产品消费者；零读者检查通过 |
| 5 良好修改空间 | PASS | 落图行为仍集中在 proof；旧日志指针可回查，不构成另一权威实现 |

**新发现问题**

**PVS-E01｜阻断：最高要求第 1 项的权威勾选表未收口。**

独立以 `fill.json` 的规则 ID 关联验收 CSV，得到 B03 的 121 条 G 行：

```text
已实现/已验收：64
待依赖类：19
未实现类：38
```

这不能认定“本批 G 行全部勾满”。具体如 CSV 第 73 行 G-CAND-78、第 149 行 G-CAND-155，仍明确记录生产调用链未建、未实现。

更直接的后发需求缺口：

| CSV 行 | ID | 实现位置 | 实际证据 | 状态 |
|---:|---|---|---|---|
| 543 | SUP-06 | 待新E1设计 | 未执行 | 未设计/未实现/未验收 |
| 548 | SUP-11 | 待新E1设计 | 未执行 | 未设计/未实现/未验收 |
| 550 | SUP-13 | 待新E1设计 | 未执行 | 未设计/未实现/未验收 |

M6 报告已有对应实施和证据描述，但最高要求明确：已落地未记账应按证据补填，不能用其他报告替代权威表。需逐行核实并回填，剩余 G 行按实际交付及已批准移交逐条处理；不能仅把状态改绿。

因此，截图整改与 prove-it 接线复核通过，**五项同时 PASS 的整体结论仍不成立**。

**本席没验证到的**

- 未现场执行 build、npm test、全量 e2e、smoke、platform 子集，采用只读派单允许的日志与静态复核。
- 未现场注入 console.error；反向捕获力依据原始失败／还原日志及未变的守卫实现。
- 无法追溯证明临时基线生成以前的全部操作；守恒结论限定于现存基线可覆盖范围。
- 未验证性能、断电／磁盘级恢复及真实 500px 平台行为。
- 未逐项重新验收 B03 全部领域规则；PVS-E01 已由权威勾选表的当前内容直接成立。

FINAL: FAIL/1