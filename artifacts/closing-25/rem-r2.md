# CLOSING-25 整改 r2

批次 B02，seq 1098。整改对象：`artifacts/closing-25/review-r2.md` 的 F-04（阻断项）。
本轮只修 `/i/<PID>` 短链终点返回 404 仍被跨站发现当作有效证据的问题；不提交 git。

## 0. 问题与根因

审核复现：Y 71、D 81 分别回链 `https://www.pixiv.net/i/61`、`/i/62`；短链实际 302 到
`/artworks/61`、`/artworks/62`，两个终点均返回 404；Pixiv Ajax 仍返回 UID 610，启动发现
实际写入 `[["610","auto"]]`，同一终点交给手动输入路径却返回
`{"outcome":"uncertain","candidates":[]}`。

根因在短链读取端口丢掉了终点 HTTP 结论：

- `src/server/wiring/startup-identity.js:100-108`：`readPixivLink` 只返回 `finalUrl` 与 `retry`，
  `outcomeFromResponse` 已判出 `http_404`，但没有把「终点是否可信成功」传给消费方。
- `src/server/identity/cross-source-evidence.js:5-15`：`readPixivBacklink` 只比较终点 PID，
  404 页面的 URL 仍能命中待核 PID，随后 `lookup` 查询 Ajax 并产出强证据。
- 手动路径 `src/server/identity/input-resolve.js` 的 `resolveHomepage` 已先判
  `status`/挑战，非 2xx 直接 `uncertain`，本次是把启动路径对齐到同一条判定。

## 1. 红 → 绿

### 红态（先落用例，实测失败）

新增用例：`1098 F-04 Pixiv short backlinks whose final page is not a success never bind`
（`tests/integration/identity/1098-cross-source-discovery.test.mjs:203`）。
用例用回环 HTTP 服务器真实返回 302 → 404，只替换终点 URL 的 host，Ajax 仍返回 UID 610。

```powershell
node --test --test-concurrency=1 --test-name-pattern "F-04 Pixiv short backlinks whose final page" tests/integration/identity/1098-cross-source-discovery.test.mjs
```

实际输出（退出码 1）：

```text
✖ 1098 F-04 Pixiv short backlinks whose final page is not a success never bind
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + [ [ 'P', '610', 'auto' ] ]
  - []
    at tests/integration/identity/1098-cross-source-discovery.test.mjs:225:10
```

与审核复现同形：终点 404 仍自动绑定 P 610。

### 绿态

| 用例 | 断言 |
| --- | --- |
| `1098 F-04 Pixiv short backlinks whose final page is not a success never bind` | 两次短链读取记录为 `[[404,'/artworks/61'],[404,'/artworks/62']]`；P 绑定为空、P 候选为空、`/ajax/illust/*` 请求数为 0；同一短链交给 `resolveIdentifyInput` 返回 `{"outcome":"uncertain","candidates":[]}`，且 `clientFor` 未被调用 |

```powershell
node --test --test-concurrency=1 tests/integration/identity/1098-cross-source-discovery.test.mjs
```

```text
tests 19 / pass 19 / fail 0 / skipped 0，退出码 0
```

原 F-04 两个分支（终点 PID 命中 / 不命中）继续通过，未回归。

## 2. 落点

| 位置 | 改法 |
| --- | --- |
| `src/server/wiring/startup-identity.js:105` | `readPixivLink` 增加 `ok: outcome === 'ok'`；成功/失败分类仍只由既有 `outcomeFromResponse` 给出，未新写状态码判定 |
| `src/server/identity/cross-source-evidence.js:13` | `readPixivBacklink` 只在 `ok` 为真时接受终点 PID；404/挑战/登录受限等非成功终点返回 `id: null`，不产证据、不查 Ajax、不绑定 |
| `tests/integration/identity/1098-cross-source-discovery.test.mjs:203-232` | 新增红→绿回归用例，真实 302→404 回环链路，含手动路径一致性断言 |

`retry` 语义不变：404 经既有 `shouldRetry` 判为非瞬时故障，不进入重试等待；瞬时故障
（超时、连接、5xx 等）仍按原路径延迟重试。依赖方向不变：
`wiring/startup-identity.js` → `identity/startup-discovery.js` →
`identity/cross-source-evidence.js` → `platform/source-url.js`。

## 3. 门禁

| 检查 | 实际输出 |
| --- | --- |
| 定向：identity 四文件 | `tests 46 / pass 46 / fail 0 / skipped 0`，退出码 0 |
| 定向：审核六文件（跨站、启动独立平台、catalog 启动、D 作品、来源顺序、出网白名单） | `tests 44 / pass 44 / fail 0 / skipped 0`，退出码 0 |
| 定向：短链直接消费方四文件（831/835/940） | `tests 22 / pass 22 / fail 0 / skipped 0`，退出码 0 |
| `node --test --test-concurrency=1`（全仓） | `tests 2755 / pass 2754 / fail 0 / skipped 1`，退出码 0 |
| 钩子后缀内 `src/`、`tests/` 体积 | `CODE_COUNT=0`；最大 `tests/integration/waterfall/view.test.js` 19,926 B、`src/server/main.js` 19,921 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1966` |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G、`zip_compared: true` |

跳过的 1 项为既有端口监听环境守卫，与本轮改动无关。

## 4. 逐条自证（最高要求第 2—5 项）

- **第 2 项 模块化**：短链跟随仍只在组合根 `wiring/startup-identity.js` 接线，域内
  `cross-source-evidence.js` 只消费注入的 `readPixivLink`，不 import HTTP 实现，依赖方向
  未新增边；终点可信性由既有 `outcomeFromResponse` 单一分类器给出，消费方只在
  `readPixivBacklink` 一处判定，跨站取证的全部输出仍归属同一问题；未新增 `extends`；
  未新增模块级可变状态（`ok` 是单次返回字段）；改动文件均远低于 20 KB。
- **第 3 项 禁止补丁套补丁**：修正落在既有端口返回值与既有判定函数内，没有新增覆写层、
  旁路或兼容分支；手动路径与启动路径共用「非 2xx 终点不可信」这一事实，未保留第二套
  实现。
- **第 4 项 禁止给不存在的东西加判定**：`ok` 有唯一生产消费方 `readPixivBacklink`；
  没有新增公开面、没有为「以后可能」写回退；404 的 `retry` 仍走既有分类，不新增分支。
- **第 5 项 修改空间**：短链解析仍在 `pixivShortLinkOf`/`workLinkOf` 单点，终点可信性
  在端口返回一次、消费方判定一次，PID 一致性仍只在一处；后续要改「何为可信终点」只需
  改 `outcomeFromResponse` 或该端口，不需要触碰调用链其他位置。

CLOSING25_REM_R2: DONE
