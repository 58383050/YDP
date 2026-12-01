# 一审：B12 M4

BATCH=B12  SEQ=940,831  HEAD=`797ed3bc5ea5181bf97aa646772b1262f803bd04`  Node `v24.21.0`
候选＝工作区未提交状态；基线＝首轮，无上轮 FAIL（派单分诊表不适用）。
判据＝`artifacts/B12/rulings.md` R-10 与「R-10 补充」；施工报告与裁决冲突以裁决为准。

## 结论

`fail=0`。九类格式逐类有单测且红态在旧实现上可复现；两类负例与「未识别不得判不存在」在真实入口成立；
旧正则/旧函数无任何读点，全量 0 fail；新增 `source-url.js` 单一职责成立、无 `extends`、无未登记状态、
单文件均 <20000 B。7 条 WARNING（含报告红态数字过期、报告一处旧行为描述不实、注释漂移），均不阻断。

## 一、必核逐项

### 1. 九类格式 + 红态可复现 — 通过

| 类 | 用例 | 落点 |
|---|---|---|
| 语言段作品页 | `tests/unit/b12/940-pixiv-artwork-url-formats.test.mjs:7` | `source-url.js:119` |
| `member_illust.php` | 同文件 `:34` | `source-url.js:110` |
| `i*/img*` 旧域 | 同文件 `:48` | `source-url.js:24`、`:153` |
| 带哈希 CDN | 同文件 `:63` | `source-url.js:131` |
| `_pN` / `_big_pN` / 无页号 | 同文件 `:85`、`:93` | `source-url.js:133—144` |
| ugoira | 同文件 `:105` | `source-url.js:137` |
| `_master1200`/`_square1200`/`_custom1200`//`/c/` | 同文件 `:70` | `source-url.js:11—12`、`:160—164` |
| `/i/<PID>` | 同文件 `:24` | `source-url.js:116` |
| Y／D 帖子别名 | `tests/unit/b12/940-y-d-source-alias.test.mjs:6`、`:21` | `source-url.js:170` |
| Yande MD5 | 同文件 `:35` | `source-url.js:196` |

红态（我在临时副本中把 `admission.js`/`profile.js` 还原为 HEAD 版并删去 `source-url.js` 后，用同一组命令实跑）：
`# tests 16 / # pass 2 / # fail 14`；两个 940 解析文件因模块不存在整文件失败，831 的
`/en/users/18026`、`member.php?id=`、`/u/`、`/illustrations` 四条返回 `null`，940 集成六条
（`2 !== 1` / `workId` 不等 / `page_key` 丢失）全红。旧正则直接实测：
`ja/artworks`→`art=null`；`member_illust.php?mode=medium&illust_id=`→`art=null`；
`i2.pixiv.net/…/123_p1.jpg`→`img=null`；`123-a1b2c3d4_p2.png`→`img=null`；
`123_p2_master1200.jpg`→`img="123"` 但 `page=null`（PID 认出、页号丢失）。与报告 §1 描述一致。

### 2. Y／D 别名与 MD5 只解析、不接准入 — 理由成立，记观察

准入的 work 级证据只有三条：`(source, source_pid)` 再发现、`content_key` 他源对碰、
P 回链（`admission.js:153—156`）。Y 帖子别名标识的是 Y 帖自身，MD5 标识的是 Y 侧内容（已由
`contentKey` 走 `findWorkByContentKey`），二者都不是「这条 Y/D 记录指向哪个 P work」的证据；
硬接到 `findWorkByPixivBacklink` 会在 ID 数值巧合时造出无依据合并。
实测反证（真实 SQLite）：先建 P work `123`，再依次准入 origin 为
`https://yande.re/post/show/123`、`https://yande.re/image/<md5>/x.jpg`、
`https://danbooru.donmai.us/posts/123` 的三条 Y/D 记录，结果为
`independent/2`、`independent/3`、`independent/4`，`works=4`，未并入 P work 1。
故不按 §1.1 判阻断；Y/D 站点 ID 与 MD5 输出当前无生产读点，一并记 W-04。

### 3. `pixiv.me` 按可信跳转取 UID — 通过（无端到端用例，见 W-02）

`parseHomepageUrl('https://pixiv.me/ykkb', …)` 返回 `null`（用户名不作身份，
`831-pixiv-user-url-formats.test.mjs:47`）；跳转目标形态 `/users/18026` 取 UID（同文件 `:28`）。
我用真实 `POST /api/identify` 验了跳转链：`pixiv.me` 侧 302 → `…/users/18026`，响应
`200 {"outcome":"ok","candidates":[{"platform":"P","accountUid":"18026",…,"strength":"weak"}]}`，
走的是 `identify.js:53` 的 `res.finalUrl`。跳转失败/跨域目标由 `profile.js:51` 的 host 闸拦成未知。

### 4. 负例 — 通过

- 假域名：`940-pixiv-artwork-url-formats.test.mjs:120`、`831-pixiv-user-url-formats.test.mjs:54`（含
  `example.invalid/www.pixiv.net/…` 与 `https://example.invalid` 同源注入两种）；
- 非 Pixiv host：`https://evil.example/users/18026`、`https://www.pixiv.net.evil.example/users/18026`
  实测均 `null`（`profile.js:51`、`source-url.js:15—38` 以 host 判定）；
- 裸简写 `illust/123`、`user/123`：`940-y-d-source-alias.test.mjs:48`、`:59`；
- 未识别/网络异常保持未知：`831-unknown-format-stays-unknown.test.mjs:49`（`uncertain`）、`:61`
  （`unreachable`），均无候选、无写入，不产出 `absent`/`not-found`。

### 5. 旧正则与旧函数消费面 — 通过

全仓（含 tests、tools、artifacts 之外）检索 `PIXIV_ARTWORK_RE`、`PIXIV_IMG_RE`、`PXIMG_PAGE_RE`、
`pixivIllustIdFromOrigin`、`pximgPageFromOrigin`：`src/` 与 `tests/` 零命中，仅存于历史报告文字。
`admission.js` 导出面仍只有 `createAdmission`；全量 `node --test` 0 fail，无既有调用方被破坏。

### 6. `source-url.js` 单一职责 — 通过

移走「来源/主页 URL → 身份事实」这个问题，`sourceWorkOf`、`isPixivHost`、`segmentsOf`、
`isLanguageSegment` 一起失效（`profile.js:6` 的 `pixivUidOf` 与 `admission.js:27` 的回链投影同时失去依据），
仅剩 `homepageUrl` 的字符串拼接；共灭成立。消费面只经导出签名：`profile.js` 不读内部字段，
`admission.js:27—30` 只做 `source === 'P'` 投影，没有第二条解析实现。

### 7. 结构 — 通过（附 W-04/W-05/W-06）

三个文件均无 `class`/`extends`；`export-contract` 快照中三者 `stateHolders: []`；
`source-url.js` 8742 B、`profile.js` 3518 B、`admission.js` 13728 B，`CODE_COUNT=0`；
导出面无仅测试读取的函数（`thumbnail`/`md5`/Y·D 站点 ID 是返回对象字段，见 W-04）。

### 8. 回归 — 通过

定向 33/33、B12 239/239、全量 `tests 2484 / pass 2483 / fail 0 / skipped 1`，与报告一致；
四校验器与归属快照全部 PASS（见 §四）。

## 二、观察项（不阻断，收口时登记）

- **W-01 红态聚合数字过期**：报告 §5 记「单测 8/3/5、集成 8/1/7」，当前用例集实为
  单元 22 条 + 集成 11 条（共 33）；我用旧实现实跑为 16 tests / 2 pass / 14 fail（整文件失败计 1）。
  红态事实成立，但数字须按最终用例集重录，避免下轮以错数为基线。
- **W-02 `pixiv.me` 跳转链无端到端用例**：`831-pixiv-user-url-formats.test.mjs:38` 只断言
  「用户名不作身份」与目标形态，未覆盖 302 → `/users/<uid>`；我以真实 `/api/identify` 补证可用，
  建议补一条本地跳转用例。
- **W-03 重定向失败/跨域跳转无直接断言**：网络异常已由 `:61` 覆盖；跨域目标实际落 `uncertain`
  （`profile.js:51`），建议与 W-02 一并补断言。
- **W-04 无生产读点的输出字段**：`thumbnail`、Y/D 的 `sourcePid`、`md5` 仅用例读取
  （`source-url.js:216—227`）。按 R-10「缩略图不得当原图」「应提取 YID/DID」属断言位，
  按 B12 M3 判例（额外字段记观察）不升阻断；接入图片直链入口时须同时补消费方。
- **W-05 注释漂移**：`admission.js:9—13` 头注释仍写「原生 source 为 pximg `img-original/…/<pid>_p<N>`」
  与「皆无（如 source 仅 artworks 链接）」，未含旧域名/哈希/尺寸后缀/`_big_pN`；与 `:186—189` 实现不一致。
- **W-06 host→平台知识三处并存**：`source-url.js:15—38`、`download/source-of.js:10—12`、
  `accounts/login.js:25—28`。三者各答不同问题（身份解析／下载站点标签／登录落地页），不构成双权威；
  后续可考虑合并 host 谓词，本轮不动。
- **W-07 报告 §2 一处旧行为描述不实**：报告称旧实现「只认通用 `/profile/<platform>/<uid>` 与
  `/users/<uid>`」，并把 `/users/18026` 列为「回归保持」。实测 HEAD 版 `parseHomepageUrl` 对
  `/users/18026` 返回 `null`——该形态是本轮新增能力，不是回归样本。实现与用例正确，报告表述须改正。

另记（非 W）：`artifacts/B12/fill.json` / `rule-table.md` 的 940、831 落点仍是旧锚点
（`binding.js`、`repository.test.js`）。派单明令本轮不得改这两份账，按 §5「记账回填并入施工」
由主控在 M 收口时一并回填。

## 三、证据

```text
node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/940-*.test.*" "tests/unit/b12/831-*.test.*" "tests/integration/b12/940-*.test.*" "tests/integration/b12/831-*.test.*"
# tests 33 / # pass 33 / # fail 0 / # skipped 0

node --test "tests/unit/b12/**/*.test.mjs" "tests/integration/b12/**/*.test.mjs"
tests 239 / pass 239 / fail 0 / skipped 0

node --test --test-concurrency=1
tests 2484 / pass 2483 / fail 0 / cancelled 0 / skipped 1 / todo 0

node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B12   → PASS BATCH-TABLE B12（已实现 153 / 待依赖 3 / 未实现 6）
node tools/verify-readers.mjs           → PASS ZERO-READER keys=1828
node tools/export-contract.mjs --seqs 940,831
  → SNAPSHOT modules=446 seq=254/2 missing=0 state=20

体积（11 类后缀，Length -gt 20000）→ CODE_COUNT=0
  source-url.js 8742 B / profile.js 3518 B / admission.js 13728 B
```

红态与行为探针（均在临时副本或只读调用中完成，未改仓库）：

```text
旧实现（HEAD 版 admission.js + profile.js，无 source-url.js）跑同一组用例
  → # tests 16 / # pass 2 / # fail 14
旧正则对 5 个代表 URL → art/img/page 三项输出与报告 §1 一致（见 §一.1）
pixiv.me 302 → /users/18026 经真实 POST /api/identify
  → 200 {"outcome":"ok","candidates":[{"platform":"P","accountUid":"18026","strength":"weak"}]}
Y 帖别名 / Yande MD5 / D 帖别名 准入（P work 123 已在册）→ independent 2/3/4，works=4
```

B12_M4_FIRST_END: closed=8/8 fail=0 warn=7
