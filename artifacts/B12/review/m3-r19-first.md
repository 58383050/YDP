# 一审（增量）：B12 M3 r19

候选为工作区未提交状态，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。本轮只核 `artifacts/B12/review/m3-second-r7.md` 的 F-01…F-06；按 REVIEW.md §4.2，只判上轮 FAIL 根因、本轮 Diff 及直接消费方回归，不翻 r1 已放行的无关旧代码。

派单正文「允许写」写的是上一轮的 `m3-r18-first.md`，与 `MUTATE=artifacts/B12/review/m3-r19-first.md` 不一致（REVIEW.md §5 已登记该笔误）。按 `MUTATE` 与「历史报告只读」原则，本报告写 `m3-r19-first.md`，未覆盖 r18。

## 独立门禁

| 命令 | 实际结果 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，`tests 215 / pass 215 / fail 0 / skipped 0`（12790 ms） |
| `node --test --test-concurrency=1` | exit 0，`tests 2451 / pass 2450 / fail 0 / skipped 1`（398247 ms） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，162 行，153 已实现／3 待依赖／6 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1807` |
| `node tools/export-contract.mjs --seqs 946,832` | `SNAPSHOT modules=445 seq=252/2 missing=0 state=20` |
| 钩子后缀统计 `src`、`tests` 中 `>20000 B` 文件 | `CODE_COUNT=0` |
| `Get-ChildItem src,tests,tools -Recurse`，筛 `LastWriteTime > 2026-12-01 10:52:30` | 0 个文件；候选在独立取证期间未再变动 |

## 独立回放

从仓库根目录重跑 `node --unhandled-rejections=strict D:/tmp/b12-r7-independent.mjs`（与二审 r7 同一探针：实际 `createPortPool`、实际 P／Y／D 适配器、`httpGet`、`createStartupArtistRenameWiring`、迁移后的临时 SQLite 与盘上文件），输出留在 `D:/tmp/review-r19-independent.out`。本轮实际输出与执行席 10:52 的回放逐条一致，关键行：

- `D2`：`{"result":[0,["artist_uncertain"]],...,"rows":[["P","301","available"],["Y","201","available"]]}`，轨迹止于 `/artist.json?name=DifferentArtist`。
- `D3`：`{"result":[0,["artist_uncertain"]],...,"events":[]}`，轨迹止于 `/ajax/user/88?mode=other`。
- `K`：`{"result":[0,["temporary"]],...,"events":[]}`，轨迹止于 `/post.json?tags=id%3A999`。
- `B2`：`{"result":[0,["artist_absent"]],...,"/ajax/user/99?full=1"...}`，`rows [["P","101","unavailable_confirmed"]]`。
- `B3`：轨迹含 `/artist.json?name=ControlY`，`rows [["P","301","available"],["Y","201","unavailable_confirmed"]]`。
- `I`：`{"result":[0,["artist_uncertain"]]}`，轨迹含 Y 的 `/post.json`、`/artist.json?name=BoundY`×3 与 `ControlY`；`rows [["P","101","available"],["Y","201","unavailable_confirmed"]]`。
- `E2`：`rows [["Y","201","unavailable_confirmed"]]`，`files` 中 `Old/yande.re 201 test.jpg` 仍 `present=1`。
- `J`：`{"result":[0,["artist_uncertain"]],...,"rows":[["P","101","available"]]}`，未查对照、未置位。
- `H`：D→`NewD`、P→`NewP`、Y→`NewY` 三条改名成功；D 反查 `keys ["ok","name"]`。
- `A/F/G/L/M/N/O/P/Q` 输出与 r7 相同（共享缓存、改名事务、旧根失败、端口上限、主入口装配与 SSE 均无回归）。

另做两组直接探针（不依赖执行席用例）：

- `D:/tmp/review-r19-same-endpoint.mjs`：P `/ajax/user/88?full=1`、Y `/artist.json?name=BoundY`、D `/artists.json?search[name]=NewD`、Y 分类请求四条正例 `wrongEndpoint=false`；把 `full` 换成 `mode=other`、`name` 换名、`search[name]` 换名、`tags` 换 `id:999` 四条反例 `wrongEndpoint=true`；探针入口对带 `X-Requires-Login` 的 404 返回 `uncertain/requires_login`。
- `D:/tmp/review-r19-contract.mjs`：P 反查 `names=[]`、名称只在 `observation.name`；Y 反查 keys `["names","ok","port"]`；全部对照不可用时 `control_unavailable` 且零对照请求；第二个对照可用时 `absent/confirmed`。

## 逐条判定

### F-01 端点身份含查询参数 — PASS

`src/server/platform/http-get.js:232-242` 的 `sameEndpoint` 在 origin＋pathname 之外比较 `full`、`name`、`search[name]`、`tags`、`api_version`、`include_tags`；`wrongEndpoint` 在成功路径（`:110`）与正文读失败路径（`:98`）都回传。消费侧：`src/server/identity/artist-existence.js:113-115` 把非请求端点的正文整条丢弃为 `wrong_endpoint`；`src/server/platform/failure.js:45` 让所有适配器先判端点再分类；`src/server/platform/adapters/pixiv.js:38-43` 对 `wrong_endpoint` 不交 404 正文。

- D2：`tests/unit/b12/946-r19-closures.test.mjs:136-160`，`/artist.json?name=BoundY` 被 302 到 `DifferentArtist`，结果 `artist_uncertain`，Y/201 保持 `available`，目录仍 `Old`。
- D3：同文件 `:162-190`，`full=1` 被换成 `mode=other`，结果 `artist_uncertain`，P/101 保持 `available`，`events=[]`。
- K：同文件 `:192-215`，分类请求 `id:201` 被换成 `id:999`，结果 `temporary`，Y/201 保持 `available`，目录仍 `Old`。
- 正例：上述直接探针 P／Y／D／Y 分类四条均 `wrongEndpoint=false`；独立回放 `H` 的 D／P／Y 三站正常改名成功。

### F-02 对照遍历候选与账号 — PASS

`src/server/identity/artist-existence.js:63-69` 的 `usableControl` 对 P 只要求不同 UID、对 Y/D 排除同名目标；`:75-101` 的 `confirmArtistAbsence` 接收候选数组，逐个查询，首个 `present` 即确认，全部不可用才 `control_unavailable`。`src/server/wiring/startup-artist-rename.js:15-36` 按画师顺序展开、P 遍历该画师全部账号；`src/server/wiring/artist-rename-startup.js:33-38` 把候选数组交给同一确认入口。

- B2：`946-r19-closures.test.mjs:217-238`，对照画师 88/99 两账号，88 被同 UID 排除、99 被实际请求（回放轨迹 `/ajax/user/99?full=1`），结果 `artist_absent`，P/101 `unavailable_confirmed`。
- B3：同文件 `:240-258`，首个同名 `BoundY` 被排除，`ControlY` 被实际请求，结果 `artist_absent`，Y/201 `unavailable_confirmed`。
- 全不可用：直接探针中 `controls` 全被 `usableControl` 过滤时 `control_unavailable` 且零对照请求；候选逐个失败、第二个可用时返回 `absent`。

### F-03 逐来源判定不中断 — PASS

`src/server/wiring/artist-rename.js:130-151` 对每个来源先判定并收集：`absent` 立即执行该来源缺失联动后 `continue`，非 `present` 只置 `uncertain` 后 `continue`，不再遇到首个非 `present` 就结束整条链。整体收口在 `:152-154`，位于全部来源判定之后：

- `resolveFailure`：某来源反查失败时本轮没有完整名称快照，不能据残缺快照改名，故整画师不改名；
- `uncertain`：任一来源不可判，改名所需的“全部来源过闸”不成立；
- `absent`：确认缺失，按 R-07 不进入改名。

这三个条件都只在逐来源判定完成后生效，不阻断其他来源的存在性判定与缺失联动。证据：`946-r19-closures.test.mjs:260-286`（P 403、Y 可判）结果 `artist_uncertain`，Y/201 `unavailable_confirmed`，P/101 `available`，目录仍 `Old`；独立回放 `I` 发出 Y 的 `/artist.json?name=BoundY`×3 与 `ControlY`，未改名。

### F-04 Y 独立归属写缺失 — PASS

`src/server/platform/works/artist-unavailable.js:39-45` 对 Y 先按归属行的 `yid` 直接选 `work_source`，只有归属尚无 `yid` 的旧行才退回按同一 work 的 P 行选 Y；`:54-58` 仍在唯一置位入口 `availability.confirmSourceDeletion` 内逐行写入。`src/server/wiring/startup-artist-rename.js:56-61` 改为把 `attributionRepo.listAttributionsByMainArtist` 的完整行（`pid`／`yid`）交给选行；`src/server/attribution/repository.js:32-33,72-77` 确认该读面返回 `pid` 与 `yid`。

证据：`946-r19-closures.test.mjs:288-313`，隔离库主作者归属 `yid=201`、无 P 来源行、Y/201 在册且带本地原图；结果 `rows [["Y","201","unavailable_confirmed"],["Y","202","available"]]`，两份本地字节内容均未改动。独立回放 `E2` 同结果，`files` 中 Y/201 文件仍 `present=1`。

### F-05 登录受限优先 — PASS

`src/server/platform/pixiv-user-verdict.js:18-21` 在 challenge 与 404 专属正文之前先判 `headers.requiresLogin`，命中即 `uncertain/requires_login`；`src/server/identity/artist-existence.js:17` 在解析正文前执行同一优先级，备用口不会把登录页当缺失；`src/server/platform/adapters/pixiv.js:105-129` 的 `fetchUser` 走同一 verdict，`requires_login` 只映射为 `uncertain`，不映射 `user_missing`。

证据：`946-r19-closures.test.mjs:315-337`，带 `X-Requires-Login: 1` 的 404 同时携带缺失正文，结果 `artist_uncertain`，P/101 保持 `available`，目录仍 `Old`；独立回放 `J` 同结果。直接探针对探针入口复验，返回 `uncertain/requires_login`。

### F-06 反查契约去死字段 — PASS

`src/server/identity/work-artist.js:17-79` 不再返回请求的 `source`／`workId`，D/Y 不再返回空 `accountUid`；P 的 `accountUid` 是唯一活字段（`artist-rename-service.js:20` 消费），名称只在 `strictObservation.name` 表示；Y/D 名称只在 `name` 表示。`src/server/identity/artist-rename-service.js:12-28` 对 P 返回 `names: []`＋`observation`，不再把同一名字同时放进两处；`src/server/platform/adapters/danbooru.js:49-58` 的 `fetchPost` 只返回 `work.artistTag`，`work.sourcePid` 死读点已清除。

证据：`946-r19-closures.test.mjs:339-372`，P keys `["accountUid","ok","strictObservation"]`、Y keys `["name","ok"]`、失败 keys `["ok","reason"]`、D `work` keys `["artistTag"]`；直接探针 P `names=[]`＋`observation.name`，Y keys `["names","ok","port"]`。`rg -n 'resolved\??\.(source|workId|accountUid)' src/server/identity src/server/wiring` 仅命中 `artist-rename-service.js:20` 的 `accountUid`（活读），无 `source`／`workId` 读点；`rg -n 'work\.sourcePid' src/server/identity src/server/platform/adapters/danbooru.js` 无命中。

## 结构与回归

- 九个改动文件均无 `extends`；导出面 `usableControl`、`confirmArtistAbsence`、`createArtistExistenceProbe`、`resolveWorkArtist`、`createArtistRenameLookup`、`createArtistUnavailable`、`pixivUserVerdict`、`isChallenge` 均有生产调用方。
- 未新增模块级可变状态；`@state-holder` 快照 `state=20` 与本轮前一致；单文件体积 `CODE_COUNT=0`。
- 定向 gate 215/215、全量串行 2451/2450/0/1，均在本候选上复现；执行席报告的 147 是更窄的 `946*/832*` 子集，不是本轮派单命令，二者不矛盾。

## 观察（不阻断）

- **W-01 登录受限判定在探针与 verdict 各写一次**：`src/server/identity/artist-existence.js:17` 与 `src/server/platform/pixiv-user-verdict.js:20` 都实现「requiresLogin → uncertain」。当前结论一致，差异只在解析失败时的 reason（`requires_login` vs `read_failed`），不影响 absent／改名；属 §2 的未证实漂移风险，不判 FAIL。后续若再动该链，建议把“解析前守卫”收成一处或写明它只负责排序。
- **过程记录**：REVIEW.md §4.1 的三轮熔断线在 M3 画师存在性同族根因上已过（本轮为一审 r19／二审 r7）。本轮仅判六条技术闭合；是否继续局部整改或转重设计，按 §4.1 由主控/用户裁定，本报告不据此改判代码。

M3_R19_FIRST_END: closed=6/6 fail=0 warn=1
