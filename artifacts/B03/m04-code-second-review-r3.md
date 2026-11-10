# M4 施工代码二审 r3

**结论：FAIL（2 项阻断：B05、B07）。**

B06、N01 已闭合；六条已闭合项未发现回退。10 个候选文件与整改报告的完整 SHA256 一致，也符合一审给出的摘要片段。

全程未写盘、未运行 Playwright 或构建、未连接生产。勾选表回填不计入本次代码判据。

## 一、四条阻断复核

| 编号 | 上轮问题 | 当前实现位置 | 独立行为证据 | 判定 |
|---|---|---|---|---|
| B05 | 导入丢失历史决定、来源证据和备注 | `src/server/attribution/review.js:483`、`:507`、`:508`、`:515` | 7 条历史决定及备注可以作为参考保留、再次导出；同键合并不覆盖现况。但新建分支把历史 evidence 直接放进当前证据流，历史执行回执会误命中新批准，详见下文 | **未闭合** |
| B06 | 用户看到 A，服务端静默批准最新 B | `review.js:38`、`:318`、`:320`、`:449`；`ReviewItem.vue:210`；`EvidencePanel.vue:35` | 实测追加清单 B 后，旧摘要批准返回 `409 plan_mismatch`，事项保持 open、决定数为 0；刷新后按 B 摘要批准成功，且 `sha256(JSON.stringify(payload.plan)) === payload.planDigest` | **闭合** |
| B07 | 响应解析失败时错误断言未保存 | `ReviewItem.vue:146`、`:257`；`EvidencePanel.vue:133`；`ReviewWorkbench.vue:197`、`:205` | 四条卡片写链和 AI 闸门已正确显示“结果未知”；真实确认已提交、响应解析失败时也正确提示刷新。但工作台导入事务已提交后，同类坏响应仍显示“导入失败／请求未送达” | **未完全闭合** |
| N01 | 归档目标和社团作品视图使用不同可信判定 | `ownership.js:105`、`:114`、`:133`；`review.js:96` | 同一作品在无冲突、open 冲突、人工关闭冲突三个状态下，两读面可信性分别为：可信／不可信／可信。普通合作无社团归属时不纳入 | **闭合** |

### B05：历史证据仍可进入当前执行判定

[review.js:507](<D:/program files/tools/codeg-YDP/src/server/attribution/review.js:507>) 的新建分支直接使用：

```js
evidence: record.evidence ?? []
```

仅已有事项分支把来源证据放入 `import_reference.sourceEvidence`。因此，新记录导入未做到本轮要求的“历史证据作追溯参考、不并入现况”。

独立内存复现使用合法历史 JSON 形状：

1. 导入一个历史 `file_repair`，其 evidence 含旧清单及回执：
   ```text
   repair_execution: decisionId=1, applied=1
   ```
2. 导入后的事项状态确实为 open，当前决定表为空。
3. 历史清单直接成为 `listView().item.repairPlan`。
4. 对该新事项重新人工批准，空库生成的新决定 ID 为 1。
5. `repairApproval.read(1)` 返回：
   ```text
   repair_already_executed
   ```

**新批准没有执行过，却被旧回执判为已执行。** 同一回执还会影响普通撤销判定。

消费位置为 `review.js:406`、`:423`、`:351`。这是历史记录与当前决定 ID 串用的实际行为问题，不只是存储格式差异。此次复现没有移动文件。

`tests/integration/attribution/records-io.test.js:95` 反而断言历史 coop 证据应存在于顶层，未检查历史回执与当前决定隔离，不能证明 B05 完整闭合。

### B07：导入坏响应仍错误报告失败

独立执行当前 `ReviewWorkbench.vue#importFile` 方法；请求替身先调用真实 `importRecords` 提交内存事务，再让响应 JSON 解析失败：

```text
persisted: true
feedback: 导入失败（文件不是合法 JSON，或请求未送达）。
```

问题位于 [ReviewWorkbench.vue:206](<D:/program files/tools/codeg-YDP/src/web/review/ReviewWorkbench.vue:206>)。

合法文件已提交成功，却被表述为导入失败，且没有“结果未知、刷新核对”的反馈。这仍属于当前审核工作台的真实写操作反馈，不能仅因它是导入端点或文案未在本轮修改，就排除在 G-CAND-513／514 和本轮 B07 判据之外。

其他已修复链路的独立结果如下：

```text
实际确认状态：resolved
反馈：提交结果未知（网络失败或响应无法解析），可能已生效；请刷新核对。
needsVerify：true
写请求次数：1
```

四条卡片写链及 AI 闸门在模拟网络拒绝时均进入未知结果反馈；未发现自动重放。

## 二、六条不回退核对

| 项目 | 当前位置 | 独立核对结果 | 判定 |
|---|---|---|---|
| B01 真实参数与空确认 | `ReviewItem.vue:49`、`:210`；`review.js:175` | 六类缺参数确认均失败并保持 open；合法主作者及参与者确认实际写入归属与参与关系。深链清筛选路径仍在 `ReviewWorkbench.vue:136`、`:167` | 未回退 |
| B02 完整撤销 | `review.js:237`、`:351`、`:356` | relink 撤销后旧 PID 关联恢复，新 PID 原无归属行则恢复为空；带执行回执的批准仍明确返回不可普通撤销 | 未回退 |
| B03 统一事务 | `review.js:136`、`:152`、`:356` | 以数据库触发器强制审计插入失败，归属、事项状态、决定全部回滚，且不发变更事件 | 未回退 |
| B04 冲突闸门及合法出口 | `review.js:236`、`:243`、`:284`、`:306` | 冲突目标 relink 被拒；unlink 可执行；人工冲突裁决可关闭；指定唯一社团同时关闭对应冲突 | 未回退 |
| B08 明暗主题 | `src/web/shell/theme.js:9`、`:27`；三份 review Vue 的暗色规则 | theme.js、tokens.json 哈希与上轮一致；卡片、输入、按钮暗色规则仍在。未执行浏览器视觉验证 | 未发现回退 |
| B09 冗余类型判断 | `source-links.js:19`；`review.js:447` | 文件哈希与上轮一致；不含 type 的合法来源输入仍生成正确链接，调用方保留 source 类型分支 | 未回退 |

B02 的执行回执检查只在内存中验证，没有实施文件操作。

## 三、候选字节一致性

整改报告 §4 提供完整摘要，一审 §4 仅提供缩写。本次对整改报告做完整摘要比较，对一审比较其实际给出的前后缀；不能据一审缩写声称进行了完整 64 位比对。

表中报告值为节省宽度缩写，实际完整比较均一致。

| 文件 | 整改报告值 | 一审值 | 本次实算 SHA256 | 判定 |
|---|---|---|---|---|
| `src/server/attribution/review.js` | `70b4685e…deaa` | `70b4685ebcb3…` | `70b4685ebcb34a44b716f2c78b9c913aa6185254a5b3f9fb1c5ee798d966deaa` | 一致 |
| `src/server/attribution/ownership.js` | `f44659a3…5f67` | `f44659a3d780…` | `f44659a3d7802de22eabf9b323a84206d8fbfd9edeb3a7e7426273e15a0b5f67` | 一致 |
| `src/web/review/EvidencePanel.vue` | `a4351e1e…c600` | `a4351e1efa9a…` | `a4351e1efa9a76528790aaf0733c0f1441e746399c50939f1111cf209507c600` | 一致 |
| `src/web/review/ReviewItem.vue` | `16d145c2…4e47` | `16d145c23216…` | `16d145c232163350198a4285faa2730ef9bd5726480bda8b8b9bc969a8314e47` | 一致 |
| `src/web/review/ReviewWorkbench.vue` | `220c2f4d…856a` | `220c2f4d1062…` | `220c2f4d106281c4ebf7bf56a3ad549652e2e453a7223576dee9a6e371dc856a` | 一致 |
| `tests/integration/attribution/records-io.test.js` | `7b14736d…34b7` | `7b14736da6c2…` | `7b14736da6c2c59958fecf22074e31ce535e5e9ef03a9482314f39a4ace034b7` | 一致 |
| `tests/integration/attribution/repair-flow.test.js` | `975751a8…1e65` | `975751a8db5d…` | `975751a8db5d8c397ae7f2121a5ca79ad66221de4bb55d037e7495d8c1571e65` | 一致 |
| `tests/integration/library/routes.test.js` | `0cf0c6a8…9a9a` | `0cf0c6a8f0be…` | `0cf0c6a8f0be9a0cd030940459fa507dbd32f773a5d370756f60ac1c952d7a9a` | 一致 |
| `tests/unit/attribution/ownership.test.js` | `429e8aa5…137e` | `429e8aa5fbe8…` | `429e8aa5fbe8e0c2489dafa59a2fc84818d979e9be49d6c64b2797be1adc137e` | 一致 |
| `tests/e2e/review-workbench.spec.js` | `2301d222…3697` | `2301d2224ac3…` | `2301d2224ac30a67547734a81eb5be43800b2b08b42bdac5fef00b1fcb2a3697` | 一致 |

**未发现候选哈希不一致。**

## 四、回归风险与 UI 继承

未确认新增的独立阻断类别；B05 的历史回执串用是本轮进一步检出的残留后果，B07 导入反馈也是当前代码中的残留。

结构核对：

- `trustedSocietyAttribution` 为一个定义、三个产品调用方。
- `latestRepairPlan` 为一个选取和摘要计算点，读面与批准共用。
- 未发现新增覆盖层、兼容旁路或无调用方公开面。
- B05 的历史回执进入当前证据流，使两个审核上下文中的 `decisionId` 被当作同一事实，仍需修正。
- 未把 ZERO-READER 通过当作业务结构正确的充分证据。

样式实值已回查冻结原件第 63／64／66 行及当前 tokens。未发现无来源的新颜色或尺寸数值。以下是组合声明，并非原件完整声明的逐字复用：

| 位置 | 当前值 | 对照／裁定 |
|---|---|---|
| `ReviewItem.vue:388` | `padding: 5px 10px` | 原件为 `5px 44px 5px 10px`；采用已有分量，非阻断 |
| `ReviewWorkbench.vue:286`、`:299` | `margin: 0 8px 8px` | 既有 8px 节奏组合，非阻断 |
| `ReviewWorkbench.vue:314` | `padding: 0 8px 8px` | 同上，非阻断 |

非阻断观察：`EvidencePanel.vue:210` 的 `#5f6368` 来自原件浅色作用域，但修复清单辅助文字没有暗色覆盖。本轮新增清单摘要也使用此类。色值有来源不等于已证明暗色可读，本次不宣称视觉验收通过。

## 五、测试与校验

### 测试复跑

执行：

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

首组三次均 exit 1、出现 EPERM；因输出摘要格式未被完整提取，又补采连续三次。以下为补采三次的统计末行：

```text
RUN1: tests 368 | pass 129 | fail 239 | cancelled 0 | skipped 0 | todo 0 | duration_ms 3036.2102
RUN2: tests 368 | pass 129 | fail 239 | cancelled 0 | skipped 0 | todo 0 | duration_ms 3163.3568
RUN3: tests 368 | pass 129 | fail 239 | cancelled 0 | skipped 0 | todo 0 | duration_ms 3029.9095
```

六次均出现临时目录创建被拒，例如：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m3-XXXXXX'
```

每次记录到 478 次 EPERM 文本。**本席未取得全量测试通过证据，不能引用执行方或一审的全绿代替。** 两项产品阻断均有不依赖临时目录的独立行为复现。

测试扫描未发现：

- `test/it/describe.skip`、`.only`、`.todo`；
- 直接以 `assert(true)`、`expect(true)` 替代行为断言。

将“未送达”断言改为“结果未知”符合真实语义，不属于单纯放宽；但 `records-io.test.js:95` 固化了历史证据进入顶层的错误口径。

### 四支结构校验

均由本席独立执行，退出码为 0，末行为：

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B03
PASS ZERO-READER keys=443
```

### e2e 静态判读

仅阅读 `tests/e2e/review-workbench.spec.js`，未运行 Playwright。

| 位置 | 判读 |
|---|---|
| `:242–275` | 摘要格式、路径、身份、风险及批准结果均有可失败断言；清单变更后的旧摘要拒绝由集成用例覆盖 |
| `:279–295` | 网络拒绝后检查未知反馈、核对按钮和编辑保留；“不重放”主要依赖短时状态断言，未直接统计请求次数 |
| `:298–316` | `route.fetch()` 真实送达后替换坏响应，再检查未知反馈和刷新后的 resolved，具有检出上轮 B07 的能力 |
| `:335–345` | 只验证导入完成及无格式错误，检不出历史回执串用，也未覆盖导入坏响应 |
| `:213–226` | 名称声称验证归属建立，实际最终只回查 resolved；归属和参与关系需由领域行为证据补足 |
| `:320–331` | 明暗卡片计算样式断言可失败，但不覆盖全部修复清单文字 |

未发现字面恒真断言；上述覆盖不足不能解释为对应功能已通过。

## 六、五项最高要求逐条表态

| 要求 | 本轮裁定 |
|---|---|
| **功能完整** | **不成立。** B05 历史隔离及 B07 导入未知结果反馈仍有可复现缺口。勾选表不在本轮代码判据内 |
| **模块化** | 基本成立。领域服务可脱离 UI 在内存数据库复核；UI 方法也可单独核对请求与反馈 |
| **禁止补丁套补丁** | 本轮未发现新增补丁层或旁路；N01 已收为唯一谓词，B06 共用唯一清单选取点 |
| **禁止给不存在的东西加判定、校验** | 本轮未发现新增同类违规；B09 保持闭合，新谓词均有真实调用方 |
| **必须留下良好的修改空间** | **不成立。** B05 尚未隔离历史事实与当前审核事实，旧回执可按碰撞 ID 影响新决定；仅将事项重置 open 不能解决 |

**最终结论：FAIL（2 项阻断：B05、B07）。**