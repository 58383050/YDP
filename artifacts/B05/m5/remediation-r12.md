# B05M5 方案整改 r12（靶子＝一审增量 r13 `FAIL/1` · S-01）

- 对象：`artifacts/B05/m5-plan.md`；上轮一审：`artifacts/B05/review-m5/B05M5-part01-first-r13.md`（`FAIL/1`）。
- 施工前整文件：`330919 B / 956 行 / 072be8170211a060b8c2164e9a194b25efc4d96976be7c4b8c92a88e35ff98c7`。
- 施工前正文（去末行及前导 CRLF）：`330801 B / 954 行 / 9f1899647ada80e667d2c2ae3806547f2a7390609316b1ae71b2eee45318eaa6`。
- 施工后正文：`332201 B / 954 行 / 46fd9a844bf8cc3ac790276100bfae90370e50abd4d7c2288c80ab995a884fa2`。
- 施工后整文件：`332319 B / 956 行 / b08dea9963c7925de45e91e25bae16c298f4f2c4c9b09e6894df885b7f5764d5`。
- 末行：`M5_PLAN: PASS-READY bytes=332201 lines=954 sha256=46fd9a844bf8cc3ac790276100bfae90370e50abd4d7c2288c80ab995a884fa2`。
- 断言脚本：`node artifacts/B05/m5/r12-assertions.mjs` → 两行输出（正序／逆序），脚本内二次 flush 断言 `notify` 不增。
- 施工方式：`apply_patch` 逐行替换；临时施工前副本用于逆替换，复算后删除。除本条 7 个内容行＋末行元数据外，无一字节变化。

## 1 病根行

- `:927` 旧句「游标已 ≥ 该轮 `completedSeq` 即不再执行」把**基线高水位**直接当成**消费水位**，`seq > cursor` 同时表达「不重放历史」与「只处理新事件」两件事。
- `:692①` 旧句的 `preBaselineEvents` 快照只在**基线响应时刻**取一次：基线先写 `completedSeq=5`，事件 seq5 在其后才到达时不在快照内；随后 flush 只按 `completedSeq > 5` 取样为空，事件既不消费也不删除。
- `:709` 旧状态行只登记 `pendingCompletions` 的写与成功删除，没有把它登记为**不受游标过滤的消费者**；`preBaselineEvents` 是快照，不是队列的常驻消费规则。
- 审核方复演（旧规则）实得：`{"cursor":5,"pendingLeft":1,"notify":0,"refresh":0}`。localStorage 游标 5 持久，重载也不回放。

## 2 选定方案（1）与理由

**选 1「到达即待办」**。写死规则：

1. `similarity-complete` 到达即写入会话级 `pendingCompletions[artistId]`（按 `roundId` 去重；只存 roundId、不存 seq，先于 flush 入队），从会话启动起成为待办。
2. `flush` 先逐条核对待办：GET 核对同一 roundId 的 `completed` 事实 → 范围判据仍真 → `notify`＋刷新＋推进游标＋从队列删除；**待办成员无条件消费一次，游标不参与过滤**，即使其 `completedSeq <= 基线游标` 也不跳过。
3. 基线响应只把上游 `completedSeq` 写为持久游标（用于「不回放基线之前历史」），**不消费、不丢弃 `pendingCompletions` 中任何事件**；基线前到达与基线后到达的事件同规则。
4. 待办清空后再走普通游标路径：`completedSeq > cursor` 升序补取；因为待办成功时已推进游标，补取不会重复通知。
5. `pendingRefresh`／`refreshRetryTimer`／flushChain 沿用 §2.6 ④ 原文，不动。

理由：病根是「基线值」与「消费水位」混用。方案 1 把「新事件」的唯一权威放回 `pendingCompletions`，把「历史不回放／跨断线补取」的唯一权威留在 `cursor`，两者不再互相充当过滤器；不新增第二个水位，也不新增第三张表。

- 未采用 2：`baselineSeq` 会在持久游标之外再加一个水位，且 SSE 载荷不带 seq，过滤值要等 GET 后才可得；本批无需为此扩状态。
- 未采用 3：延迟写 localStorage 仍保留「基线值是否等于消费」的耦合，不能直接表达「到达即待办」；方案 1 已在队列层消除该耦合。
- 痕迹删除已机检：`preBaselineEvents`／`baselineSeq`／`pendingConsumed`／「游标已 ≥」／「快照强制消费」在方案中 `TRACE_COUNT=0`。

## 3 全部使用点

| 行 | 角色 | 本轮动作 | 说明 |
|---|---|---|---|
| `:27` | §1 689 摘要 | 改 | 由「按持久游标一次性消费」改为「按 roundId 入 `pendingCompletions` 并逐条消费、成功即删；游标只补取与不回放历史」。 |
| `:688` | §2.6 flush 闸门 | 改 | 改为「flushChain＋到达待办队列＋持久游标」；明确游标不参与待办过滤，基线不得把队列事件当已消费。 |
| `:692①` | §2.6 基线/过滤算法 | 改 | 删除 `preBaselineEvents` 快照；基线只登记高水位；flush 先消费待办、`seq <= 基线游标` 也消费一次；GET 失败保留待办，范围假/成功才删除。 |
| `:692②③④` | §2.6 补取/连续/重放 | 不改 | 普通游标路径、连续推进规则、`pendingRefresh`＋`refreshRetryTimer` 原文保留；只在 ② 前加「待办清空后」。 |
| `:709` | §3 状态持有者登记 | 改 | `pendingCompletions` 登记为「到达待办集合」；写方＝SSE 到达，消费不受游标过滤、成功即删；基线只登记历史高水位。 |
| `:715` | §3 表外状态声明 | 改 | 一次性消费身份由 `pendingCompletions` 承担；`completedSeq` 游标只承担不回放历史与跨断线补取。 |
| `:895` | §6 689 测试证据 | 改 | `'689 基线与排队完成同判'` 扩为两序：基线先写 5／事件后到，事件先到／基线后写 5；两序均 `notify=1`、`pendingLeft=0`、`refresh=1`，再次 flush 不重复通知。 |
| `:927` | §7 [选择] 完成事实消费 | 改 | 删除「游标已 ≥ 该轮 completedSeq 即不再执行」；改为待办成员无条件消费一次、成功即删，游标只补取历史。 |
| `:686` | SSE 触发合同 | 不改 | 「每轮只由 `completeRound` 发一次」是待办按 roundId 去重的前提；只读引用。 |
| `:691` | B08 notify 合同 | 不改 | 同一 `(artistId, completedSeq)` 至多 notify 一次仍成立：SSE 单发＋待办按 roundId 去重＋补取 `> cursor` 排除已消费。 |
| `:698` | WaterfallPage 职责 | 不改 | 页面仍不持游标、不持待办集合、不建组件内去重表。 |

## 4 两条顺序断言实得

旧规则红例（审核方原样）：

```text
$ node -e 'let cursor=null,pending=[],notify=0,refresh=0;cursor=5;pending.push(5);const listed=[];for(const s of listed){if(s>cursor){cursor=s;notify++;refresh++}}console.log(JSON.stringify({cursor,pendingLeft:pending.length,notify,refresh}))'
{"cursor":5,"pendingLeft":1,"notify":0,"refresh":0}
```

新规则两条顺序：

```text
$ node artifacts/B05/m5/r12-assertions.mjs
{"order":"baseline-first","cursor":5,"pendingLeft":0,"notify":1,"refresh":1}
{"order":"event-first","cursor":5,"pendingLeft":0,"notify":1,"refresh":1}
```

- 正序（baseline-first）：基线先写 5 → 事件 seq5 后到 → 入待办 → flush 无条件消费一次，`pendingLeft=0`。
- 逆序（event-first）：事件 seq5 先入待办 → 基线后写 5 → 同一待办仍消费一次，`pendingLeft=0`。
- 两条均在脚本内二次 flush 后断言 `notify` 仍为 1，反向复现「不重复通知」。

等价的 `node -e` 原样复演（正序／逆序各跑两次 flush）：

```text
$ node -e "let cursor=5,pending=[5],notify=0,refresh=0;for(let i=0;i<2;i++){for(const s of pending){notify++;refresh++}pending=[];for(const s of []){if(s>cursor){cursor=s;notify++;refresh++}}}console.log(JSON.stringify({cursor,pendingLeft:pending.length,notify,refresh}))"
{"cursor":5,"pendingLeft":0,"notify":1,"refresh":1}
$ node -e "let cursor=null,pending=[5],notify=0,refresh=0;cursor=5;for(let i=0;i<2;i++){for(const s of pending){notify++;refresh++}pending=[];for(const s of []){if(s>cursor){cursor=s;notify++;refresh++}}}console.log(JSON.stringify({cursor,pendingLeft:pending.length,notify,refresh}))"
{"cursor":5,"pendingLeft":0,"notify":1,"refresh":1}
```

## 5 五项表态

1. **功能完整**：正序与逆序均 `notify=1`、`refresh=1`、`pendingLeft=0`；旧规则红例仍可复现 `notify=0`，红→绿明确。§6 689 测试已同步为两序证据，不丢 S-01 的 seq 覆盖。
2. **模块化**：未新增模块、未新增水位、未新增第三张表；`pendingCompletions` 仍只在 `similarity-session.js`，§3 `:709` 已登记写方/删除/生命周期；`similarity-model.js` 仍纯函数，WaterfallPage 不持游标或去重表。
3. **禁止补丁套补丁**：删除的是 `:927` 与 `:692①` 的「基线＝消费」唯一错误规则，不是在旧规则上再加 `pendingConsumed` 或首事件特判；同一完成是否消费现在只有「待办是否存在」一处权威。
4. **禁止给不存在的东西加判定**：未引入 `baselineSeq`、未加第二条过滤、未写不可达回退；`pendingCompletions` 的消费者是真实 flush 路径，断言脚本只作证据、不进产品。SSE 每轮单发是既有合同，不另建组件内去重。
5. **修改空间**：同一事实不再由「游标＋pendingCompletions」两处表示；以后改「何时消费」只改 `:692①` 一处，改「状态登记」只改 `:709`／`:715` 两行，改测试只改 `:895`。逆替换证明改动面仅本条替换点。

## 6 逆替换复算（证明只改本条）

以施工后文件为起点，按 diff 的替换 opcodes 反向恢复施工前切片：

```text
before_sha 072be8170211a060b8c2164e9a194b25efc4d96976be7c4b8c92a88e35ff98c7
reconstructed_sha 072be8170211a060b8c2164e9a194b25efc4d96976be7c4b8c92a88e35ff98c7
identical True
changed_lines [27, 688, 692, 709, 715, 895, 927, 956]
```

- 正文（去掉末行 `M5_PLAN`）diff opcodes＝7，全部为单行 `replace`：`:27`、`:688`、`:692`、`:709`、`:715`、`:895`、`:927`。
- 整文件 diff opcodes＝8：上述 7 行＋`:956` 末行元数据（`bytes/lines/sha256` 更新）。没有插入、删除、重排或其它行改写。
- CRLF 与无 BOM 状态保持：整文件 `CRLF=956 / LF=956 / CR-only=0`，`BOM=0`。

| 行 | 旧字符数 | 新字符数 | 新行 sha256 前 12 |
|---|---|---|---|
| 27 | 285 | 299 | `dd5087f2fedc` |
| 688 | 348 | 466 | `a951c9f511ca` |
| 692 | 1676 | 1853 | `4508d67edf37` |
| 709 | 584 | 635 | `614b59361476` |
| 715 | 308 | 366 | `636fa74804f8` |
| 895 | 1168 | 1333 | `a90754607681` |
| 927 | 404 | 499 | `43206534964d` |
| 956（末行） | 114 | 114 | `b0d8d6b33a0c` |

B05M5_REMEDIATION: DONE
