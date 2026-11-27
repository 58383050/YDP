# B06 M1 整改 r1-G（F3：流式校验错误的生命周期）

- 判据口径：`artifacts/B06/review/B06-m1-build-second-r1.md` §5 的 F3 行（原文见派单 §0）。
- 范围：只做 F3；F1／F2／F4／F5／F6 已在 r1-F 交付，本轮不重开。
- 探针：`D:/tmp/b06fx-g/`（生产链；`D:/tmp/b06sr1/**` 只读）。
- 结论：进行中。

## §截断与完整性
**问题**：`assertOriginalFileAdmission` 只读 `sharp().metadata()`——元信息只解析文件头，
截断到一半的 PNG／JPEG 仍报 1700x770，`transfer.js` 随即返回 staged 结果，半份数据被当成完整原图。

**改法（唯一判定点仍在 `src/server/download/size-admission.js`）**：
- 新增整幅解码一次（`image.stats()`），解码失败统一抛 `download_integrity_rejected`；
  尺寸门槛 `download_size_rejected_WxH` 原样保留，两者在同一个 `admit` 判定内，不新增第二处校验点。
- 文件输入改为**自持读流**喂 sharp（`fs.createReadStream().pipe(image)`），不用路径：
  实测 sharp 从路径解码失败时会在进程内一直占住文件，Windows 上临时文件删不掉（`EPERM`），
  这会让 F3.2 的清理义务失效。改流式输入后拒绝与成功两条路径都能立即删除。

**证据**
- `tests/unit/download/1066-stream-truncated-admission.test.js`：
  - `1066 无 Content-Length 的截断原图不得结为完整，临时文件一并清除`（反例：1700x770 PNG 截半 →
    抛 `download_integrity_rejected`，`a/` 下 `.part-` 计数 0）；
  - `1066 完整原图在同一路径上仍成功并可提交`（正例：同一字节流未截断 → `staged.commit()` 得原始字节）。
- 红态可复现：改前该反例 `Missing expected rejection`（`saved=staged_not_committed`，`decoded=false`）；
  二审探针同现象 `1066_TRUNCATED={"saved":"staged_not_committed","total":5982,"decoded":false}`。
- 格式覆盖实测（`D:/tmp/b06fx-g/pv.mjs`）：PNG/JPEG/WebP 的截半、截 1% 均判失败，完整件均通过；
  PNG 尾部切 2 B（仅 CRC 缺失、像素完整）仍通过，不误伤。
- 解码代价实测（`D:/tmp/b06fx-g/big.mjs`、`memp.mjs`）：16000x12000 JPEG 1.1 MB → 7.4 s、峰值 +159 MB；
  12000x9000 PNG 324 MB → 6.3 s。只加在取件完成后的单次准入，不进入流式分块循环。

## §校验拒绝的清理与重试
**问题**：`createOriginalSink.abort()` 先挂 `stream.once('close')` 再 `destroy()`；
但流式路径在 `close()` 之后流已 close 过，事件不会再发一次 → 该 Promise 永不 settle，
`transfer` 永不 reject → 执行器 `catch` 进不去 → `finally` 里的 `active -= 1; pump()` 也不执行：
槽位被挂起吞掉、任务永远停在 `running`、临时文件留在盘上。

**改法**
- `src/server/download/writer.js`：删掉 `abort()`，把清理收敛为**唯一一个** `discard()`：
  `stream.closed` 已成立就只删文件；仍在写才 `destroy()` 并等 `close`。同一业务规则不再有两份实现。
- `src/server/download/transfer.js`：catch 分支改用 `sink.discard()`。
- `src/server/download/runner.js`：终止守卫分支 `await result.staged?.discard()`（清理是异步的，必须等）。
- `tests/unit/download/1066-streaming-transfer.test.js`：既有断言改调 `discard()`（`abort` 已不存在）。

**证据**
- `tests/unit/download/720-reject-release-retry.test.js`：
  `720 流式尺寸拒绝：清临时文件、释放执行槽、按既有语义重试` —— 生产链
  `createHttpTransfer`（真实 `onChunk` 分块）+ 真实 sink + 真实 `assertOriginalFileAdmission`：
  拒绝后 `status='failed'`、`attempts=1`、`activeCount()=0`、`.part-` 计数 0、正式文件不存在、
  `schedule.size=1`（按既有重试语义排队）；flush 后换成达标字节 → `completed`，`fetchCalls=2`。
- 红态可复现（改前，二审探针）：`720_TRANSFER=still_pending PART_FILES=1`
  （校验拒绝后既不 reject 也不清理，槽位被占）。
- 传输失败的重试链未改：`1066 流式失败不留半份文件，按既有重试链恢复为成功` 继续通过。

## §小版缺体积
**问题两处，同一根因是「缺失被折算成 0」**

1. `src/server/download/source-selection.js#sameSizeSmaller` 用 `Number(option.size)`：
   `Number(null) === 0`、`Number('') === 0`、`Number(NaN) === NaN` 之外的缺失都落到 0，
   `0 < 原图体积` 恒真 → 无体积证据的小版被判成「更小」并被选中（`lossy:true, stream:false`）。
2. `src/server/download/card-resolver.js` 的换源循环把「临时失败」与「不可选」都化成 `null`，
   于是展示来源 503 时静默换到另一站，把临时故障写成跨站归属改写。

**改法**
- `source-selection.js`：新增 `byteSizeOf()` 作为体积证据的唯一解析口——缺失／空串／不可解析／非正数一律 `null`，
  不折算成 0；`sameSizeSmaller` 与原图阈值判定共用它（同一事实只有一处表示）。
- `card-resolver.js`：`choiceOf` 返回 `{choice}` 或 `{transient:true}`；临时失败即返回 `null`（不换站），
  只有 `unavailable_confirmed` 才被 `usable` 过滤、按有效源顺序换下一站。故障分类沿用既有
  `platform/failure.js#classifyOutcome`，不另立故障表。

**证据**
- `tests/unit/download/1066-unknown-version-size.test.js`：
  `1066 小版缺体积证据时不误选，按原图安全流式`、`1066 小版体积缺失（空串/NaN）同样不构成更小依据`、
  `1066 有体积证据的同尺寸小版仍优先（正例不退化）`。
- `tests/integration/download/1066-temporary-source-wait.test.js`（真实假站点 + 真实适配器 + 真实 resolver + 真实 service）：
  `1066 展示来源临时失败：不换站，等同一正式源`（P 429 → 只命中 `P`、无任务、如实 400）、
  `1066 展示来源确认失效：按有效源顺序换到下一站`（P 已确认失效 → 命中 `Y`）、
  `1066 展示来源可用时正常出任务（正例不退化）`。
- 红态可复现（改前，二审探针）：
  `1066_UNKNOWN_JPEG={"url":"https://yande.re/900.jpg","ext":"jpg","lossy":true,"stream":false}`；
  `1066_SOURCE=https://yande.re/900.png HITS=P,Y`。改后：`…"url":"https://yande.re/900.png","lossy":false,"stream":true`、
  `1066_SOURCE=null HITS=P`。

## §回归
**Gate 实跑结果（命令与输出）**

- 二审探针复跑（未改 `D:/tmp/b06sr1/**`；副本 `D:/tmp/b06fx-g/behavior-adapted.mjs`，差异说明 `behavior-adapted.diff.md`）：
  `node --test D:/tmp/b06fx-g/behavior-adapted.mjs` → `ℹ pass 11` / `ℹ fail 0`。
  关键行：`720_TRANSFER=download_size_rejected_24x12 PART_FILES=0`（拒绝会 reject、临时文件清空）、
  `1066_UNKNOWN_JPEG=…900.png…lossy:false,stream:true`（无体积证据不选小版）、
  `1066_SOURCE=null HITS=P`（临时失败不换站）、`1066_TRUNCATED={saved:"download_integrity_rejected",total:5982,parts:0}`。
  未适配原件在两处红断言（换站成功取件、截断图成功取件）上失败——那两处就是本轮修掉的缺陷行为。
- 定向：`node --test "tests/unit/download/*.test.js" "tests/integration/download/*.test.js"`
  → `ℹ tests 102` / `pass 102` / `fail 0`。本轮新增 3 个用例文件共 9 条：
  `1066-stream-truncated-admission`（2）、`720-reject-release-retry`（1）、
  `1066-unknown-version-size`（3）、`1066-temporary-source-wait`（3），覆盖 1066／720 两个 seq。
- crawl／waterfall／library 回归：175+185+60 = 420 / pass 420 / fail 0。
- 全量：`node --test` → `ℹ tests 1611` / `pass 1610` / `fail 0` / `skipped 1`（web 用例未失败，无需单跑复验）。
- 体积：`Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000` →
  11 个受控扩展名 `COUNT=0`（`pinyin-table.json`、`tag-cn.json` 两个 JSON 数据文件不受 11 扩展名钩子约束）；
  `src/server/main.js` 当前 19885 B（本轮未改）。
- 四校验器末行：`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B06`／`PASS ZERO-READER keys=1329`。
- 归属快照：`node tools/export-contract.mjs --out artifacts/B06/m1/contract-fix-g.json --seqs "708,712,720,723,724,725,727,737,738,739,1030,1031,1066,1070"`
  → `SNAPSHOT modules=288 seq=71/14 missing=0 state=2`（状态持有者仍为 `main.js`、`artist-focus.js` 两处登记）。

## §五项表态
1. **功能完整**：F3 五项终态全部落地，各有可运行证据（§截断与完整性／§校验拒绝的清理与重试／§小版缺体积）；
   生产链证据一律走真实适配器输出 → 真实 resolver/service → 真实传输与落盘，未在测试里塞常量。
2. **模块化**：
   - 依赖接口不依赖实现：resolver 只消费适配器既有 `fetchIllustPages`／`fetchPosts` 返回契约与
     `platform/failure.js` 既有导出；未新增跨模块内部字段读写。
   - 单一职责：清理收敛为 `writer.discard()` 一处权威实现（删掉重复的 `abort()`）；
     体积证据解析收敛为 `byteSizeOf()` 一处；完整性判定仍在 `size-admission.js` 唯一判定点。
   - 组合优先于继承：本轮零 `extends`；改动全部为函数注入面内的行为修正。
   - 状态纪律：`writer.js` 闭包状态是注入产物（sink 实例）的内部事实，非模块级可变状态；
     全局持有者快照仍是登记的 2 处（`main.js`、`artist-focus.js`），与代码一致。
3. **禁止补丁套补丁**：没有新建旁路文件或兼容层；每处修复都落回既有职责文件
   （`writer.js`／`transfer.js`／`runner.js`／`size-admission.js`／`source-selection.js`／`card-resolver.js`）。
4. **禁止给不存在的东西加判定**：完整解码是「流式响应可能截断」这一真实缺陷的对症判定，
   不是为假想输入加校验；`writer.discard()` 替换的是已存在且被调用的清理逻辑，未新增无调用导出。
5. **必须留下良好的修改空间**：同一事实（体积证据、清理动作、完整性判定）各只有一处权威表示；
   `main.js` 未动（仍 19885 B），后续小改动不需要再碰组合根。

B06_M1_FIX_G: DONE 5 / PARTIAL 0
