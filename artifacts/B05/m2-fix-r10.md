# B05 施工 M2 · 整改 r10（闭合一审增量 r11 的 M2R11-01，并修 M2R11-02 退化）

对象：`artifacts/B05/m2-first-review-r11.md`（`FAIL/1`＋5 条观察）。基线候选：`FILE=400 BYTES=26496 SHA=842ede6e…b527e`（r9 末态）。
本轮只改代码与测试：`src/server/waterfall/routes.js`、`src/web/waterfall/BlacklistModal.vue`、`tests/integration/waterfall/snapshot-scope.test.js`、`tests/e2e/waterfall/blacklist.spec.js`（`find src tests -newermt "2026-11-16 08:00"` 共 4 件，见 `evidence/m2-fix-r10-fp.txt`）。

## §1 两条逐条

### 1.1 M2R11-01 · `POST /api/waterfall/refresh` 缺 `viewId` 时静默新建文档（阻断）

- **位置**：`src/server/waterfall/routes.js:77-89`（refresh 处理器）。
- **修法**：在处理器入口加唯一前置判据 `if (body?.viewId == null) fail(409, 'stale_view');`（`routes.js:81`），随后把入参写作 `viewId: String(body.viewId)`（`:85`）。缺失与「文档不存在」共用同一原因码与同一出口（`:87` 的 `!result`），不新增错误码。
- **改动行**：
  - `routes.js:81` 新增判据＋`:78-80` 三行注释（说明「缺省＝GET 首载语义、不适用于刷新」与「文档真假只由 store 判，本层不重复查」）。
  - `routes.js:85` 由 `body?.viewId == null ? null : String(body.viewId)` 收窄为 `String(body.viewId)`——上面判据之后该三元式的空分支已不可达，留着就是给不存在的输入写回退。
- **为何不是补丁套补丁（第 3 项）**：`snapshot.js:41-43` 的 `viewId == null ⇒ 新建文档` 是 **GET 首次加载**的合法语义，一个 `freeze` 服务两种入口；本轮不把它一刀切改成拒绝（那会打断首屏），而是在协议入口处区分「首次加载」与「刷新」这两个已存在的调用方。判据只有这一处，`view.js`／`snapshot.js` 一字未动，没有第二份实现、没有旁路。
- **是否新增公开面（第 4 项）**：无。没有新端点、新错误码、新导出；`viewId` 本就是方案 §5.1 登记的入参，本轮只是把「刷新必须指出所属文档」从注释/自报落实为判据，不给任何不存在的东西加校验。
- **用例**：`tests/integration/waterfall/snapshot-scope.test.js:103-115`（并入既有第二例，不新建文件）
  - `POST /api/waterfall/refresh` 传 `{}` 与 `{strict:null}` → 均断言 `409`、`error='stale_view'`、响应体无 `viewId`（`assert.equal(noDoc.json.viewId, undefined)`）。
  - 「没有新建文档」的行为证据：被拒请求不占文档配额。文档上限 8、最老先出；若两次被拒各建了一份幽灵文档，再建 7 份就会把本文档挤出队列，`seek` 会 409。实跑 `seek` 200 ⇒ 队列里只有 1＋7 份。
  - **修复前会红的事实**：判据缺失时第一条断言即 `200 !== 409`（本报告 §2.1 红态原文）。
- **实跑**：§2.1 绿态；探针 `P1_*`。

### 1.2 M2R11-02 · 黑名单写入链在单次 `fetch` 抛错后永久失效（非阻断，r9 引入的退化）

- **位置**：`src/web/waterfall/BlacklistModal.vue:94-113`（`put`）。
- **修法**：选 (a)——`put` 内 `try/catch` 包住 `fetch`（`:95-106`），网络层失败时 `this.message = '保存失败（网络异常）'`（`:104`）并 `return false`。串行链语义不变（`enqueue` 一字未改，仍是 `this.writes.then(...)`），只是链上这一节以 `false` 正常落定，后续编辑照常排队。HTTP 4xx/5xx 的既有行为逐字保留（`:107-110` 的 `保存失败（HTTP n）`＋`return false`）。
- **为何不是补丁套补丁（第 3 项）**：写入顺序的唯一载体仍是 `this.writes` 一条链、名单仍只有 `this.list` 一份；没有引入重发队列、待生效副本、链外第二入口。选 (a) 而不选 (b)，是因为 (b) 只能保活、留不下任何用户可见反馈，而本文件的既有口径是「失败必须明示」。
- **是否新增公开面（第 4 项）**：无。没有新 data 字段、新方法、新事件；`message` 是既有渲染位，文案与 HTTP 分支同构。
- **用例**：`tests/e2e/waterfall/blacklist.spec.js:124-155`（新例，`test('4 黑名单单次网络失败后仍可继续保存')`）
  - 第一条 PUT `route.abort('failed')`（网络层失败，不是 HTTP 错误）→ 断言提示「保存失败（网络异常）」。
  - 第二次编辑 → 断言 `puts === 2`（PUT 真的发出）、持久值 `["foo","bar"]`、UI chip 2 个。
  - **修复前会红的事实**：旧代码无 catch，提示位根本不出现（§2.2 红态原文 `element(s) not found`）；一审另测到更严重的一半——`puts` 停在 1、第二次编辑静默丢失。
- **实跑**：§2.2 绿态；探针 `P2_*`。

## §2 修前／修后对照（二审式反证原文 → 本轮实跑）

### 2.1 M2R11-01

一审原文（`m2-first-review-r11.md` §2.5，`D:/tmp/r11-e.mjs`）：

```text
E_REFRESH_EMPTY_BODY={"status":200,"viewId":"wf-2-1700000000000","version":1,"items":40,"error":null}
E_REFRESH_NO_VIEWID={"status":200,"viewId":"wf-3-1700000000000","version":1,"items":40,"error":null}
```

本轮红态（把两处改动临时还原后重建，`evidence/m2-fix-r10-red.txt`）：

```text
== RED 1) node --test tests/integration/waterfall/snapshot-scope.test.js ==
✖ 122 同一文档刷新后旧版本 seek 仍 409；不存在的文档不静默新建
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  200 !== 409
      at TestContext.<anonymous> (…/snapshot-scope.test.js:106:12)
ℹ pass 1
ℹ fail 1
```

本轮修后（`evidence/m2-fix-r10-probes.txt`，真实临时服务）：

```text
P1_FIRST_GET={"viewId":"wf-1-1700000000000","version":1}
P1_REFRESH_EMPTY_BODY={"status":409,"error":"stale_view"}
P1_REFRESH_NO_VIEWID={"status":409,"error":"stale_view"}
P1_NEXT_GET={"viewId":"wf-2-1700000000000","version":1}
P1_REFRESH_WITH_VIEWID={"status":200,"viewId":"wf-1-1700000000000","version":2}
M2R11_PROBES: PASS 2/2
```

`P1_NEXT_GET` 的 `wf-2` 是「两次被拒请求没有建文档」的读面证据：文档 id 计数器只在真正建文档时递增，旧行为下这里会是 `wf-4`。

### 2.2 M2R11-02

一审原文（`m2-first-review-r11.md` §5，`D:/tmp/r11-d.mjs`）：

```text
D_AFTER_FAILED_WRITE={"puts":1,"chips":1,"message":0,"msgText":null}
D_AFTER_SECOND_EDIT={"puts":1,"stored":null,"chips":2}
D_PAGE_ERRORS=[]
```

本轮红态（旧包 `dist=index-CM6QTi6m.js`，`evidence/m2-fix-r10-red.txt`）：

```text
== RED 2) playwright blacklist.spec.js -g 单次网络失败（dist=index-CM6QTi6m.js，r9 旧包）==
    Error: expect(locator).toContainText(expected) failed
    Locator: getByTestId('blacklist-message')
    Expected substring: "保存失败（网络异常）"
    Error: element(s) not found
    at …/blacklist.spec.js:146:55
  1 failed
```

本轮修后（`evidence/m2-fix-r10-probes.txt`）：

```text
P2_AFTER_FAILED_WRITE={"puts":1,"chips":1,"message":"保存失败（网络异常）"}
P2_AFTER_SECOND_EDIT={"puts":2,"stored":"[\"touhou\",\"hakurei_reimu\"]","chips":["touhou","hakurei_reimu"]}
```

`puts 1 → 2` 是链保活的直接读面；`stored` 与 chip 一致说明第二次编辑真的落了库（不是只改了 UI）。e2e 绿态：`artifacts/B05/evidence/m2-fix-r10-gate.txt` 中 `blacklist.spec.js` 3 例全绿。

## §3 gate 原文

`evidence/m2-fix-r10-gate.txt`：

```text
== 1) node --test ==
ℹ tests 938
ℹ suites 0
ℹ pass 937
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17182.7339

== 2) playwright tests/e2e/waterfall ==
  ok 42 [chromium] › tests\e2e\waterfall\paging.spec.js:274:1 › 118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用 (1.7s)
  ok 43 [chromium] › tests\e2e\waterfall\paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期 (1.7s)

  43 passed (24.6s)

== 3) four validators ==
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=863
```

体积（`evidence/m2-fix-r10-size.txt`）：`ALL_COUNT=2`、`CODE_COUNT=0`（两件为 `.json` 数据文件：`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B）。

e2e 用例数 42→43（新增 `blacklist.spec.js:126` 一例）；`node --test` 仍 938（本轮只给既有第二例加断言，未新增 test），`fail 0`。`dist/web/assets/index-PEDNBnhw.js`（359865 B @08:12:41）晚于全部改动源（最晚 08:12:25）⇒ 上述 e2e 跑的是本轮修后包。

## §4 指纹

```text
FILE=400 BYTES=26496
SHA=4a85a04f42a4188c09389ded76f24ed02df1e948a774621ae253e811fe607903
```

与基线逐项对账：

- **文件数 400 → 400（无变化）**：两个新用例分别并入既有 `snapshot-scope.test.js`／`blacklist.spec.js`，未新建文件。
- **清单字节 26496 → 26496（无变化）**：指纹口径是「manifest 文本的字节数」（`文件名 + sha16 + 右对齐 8 位长度`），不是源码总字节。四件改动文件的长度都停在同一个位数区间（`5016→5376`、`7856→8144`、`4923→6814`、`4652→8823`，均为 4 位），清单每行宽度不变，故清单总字节恰好不变。
- **源码实际变化**：`routes.js` +360 B、`BlacklistModal.vue` +288 B、`snapshot-scope.test.js` +1891 B、`blacklist.spec.js` +4171 B（合计 +6710 B）。SHA 因这四件内容变化而变。

## §5 五项自证

1. **功能完整**：两项各有代码位置与可运行断言——M2R11-01 `routes.js:81` ＋ `snapshot-scope.test.js:103-115`＋探针 `P1_*`；M2R11-02 `BlacklistModal.vue:94-113` ＋ `blacklist.spec.js:126`＋探针 `P2_*`。r6 已闭合的六项实现未动（`find` 只列本轮 4 件），无 seq 丢失，`SCHEDULE` 与 `BATCH-TABLE` 校验仍 PASS。
2. **模块化**：改动只在 `routes.js` 的 refresh 处理器与 `BlacklistModal` 的 `put`；`snapshot.js`／`view.js` 未改；四件文件最大 8823 B，`CODE_COUNT=0`；测试仍可脱离 UI（`routes.js` 经 `node --test` 直接驱动）。
3. **禁止补丁套补丁**：409 判据只写在协议入口一处（`snapshot.js` 不再抄一遍，`freeze` 的缺省语义保持唯一）；链保活只加在一处（`put` 的 `try/catch`，未同时加链尾 `.catch`）。两处都复用既有出口（`fail`／`enqueue`），无兼容层、无第二份状态。
4. **禁止给不存在的东西加判定**：`viewId == null` 是真实可达输入（任何不带文档身份的刷新，含第三方/脚本直调）；判据之后的空分支已从三元式删除，不留不可达回退。删除坏 JSON 回退等 r9 结论未回退。测试未新增任何导出，配额断言只用公开端点。
5. **修改空间**：「刷新必须属某文档」的语义只在 `routes.js:81` 一处表达，「网络失败不中断保存」只在 `put` 一处表达；后续若改刷新语义（如允许服务端指派文档）只需改该行，更换网络失败策略只需改该 `catch`。

## §6 未闭合项

无。一审 r11 的 5 条观察中，M2R11-03（`GET ?viewId=` 零消费者）、M2R11-04（`WaterfallCard` 模板缺闭合 `</div>`）、M2R11-05（`currentHead()` 命名）、M2R11-06（02 判据口径）按派单 §3 明确本轮不动，留 M3／M4 处理；本轮未扩边。

## §7 纪律

未改方案文档、`ledger/`、`fill.json`、`rule-table.md`、`m2-report.md`、`m2-seq-table.md`、既有审核报告、`sources/frozen/`、`playwright.config.js`、20 KB 阈值；未 `git commit`／`checkout`／`stash`。红态造法为「临时还原两处改动 → 重建 → 跑红 → 还原 → 重建」，未用 `--no-verify`、未压缩、未改阈值。

EXEC_M2_FIX10: PASS 2/2
