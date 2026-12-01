# B12 M4：Y/D `source` 回链解析 + Pixiv 画师 UID 解析

BATCH=B12
SEQ=940,831
MUTATE=artifacts/B12/m4-source-backlink.md

依据：`artifacts/B12/rulings.md` R-10 与「R-10 补充」。本单只做解析与准入/探活接线；
「拿 Pixiv PID 主动回 Y 搜 `source:`」按 §四 不在本单，未新增该搜索。

## 0. 结论

- R-10 / R-10 补充列出的格式逐类落地，每类有单测；两类负例（假 host、裸简写）与「未识别不得判不存在」各有断言。
- Y/D 回链走真实准入函数（真实 SQLite 事务）并入对应 P work；`origin_url` 保留原串；同一 PID 多条回链只建一个 work。
- Pixiv 画师 UID 只提取身份；`member.php` 取到 UID 后核对走 P 画师接口 `/ajax/user/<uid>?full=1`，解析成功不判 present。
- 定向 33/33、B12 239/239、全量 2483 pass / 0 fail / 1 skip；`CODE_COUNT=0`；四校验器 PASS；`export-contract --seqs 940,831` → `missing=0`。

改动文件：

- `src/server/platform/source-url.js`（新增，8742 B）：来源 URL → 作品身份的唯一解析点。
- `src/server/platform/works/admission.js:21,27,63,186`：删除两条旧正则，回链与页号统一委托 `sourceWorkOf`。
- `src/server/platform/profile.js:14,39`：Pixiv 画师主页 → UID（本地化、`member.php`、`/u/`、`/illustrations`）。
- 测试：`tests/unit/b12/940-*`、`tests/unit/b12/831-*`、`tests/integration/b12/940-*`、`tests/integration/b12/831-*`。

## 1. Y／D 回链 → PID（逐类）

落点：`src/server/platform/source-url.js:108`（作品页）、`:129`（图片文件名）、`:150`（图片 URL）、
`:212`（统一出口 `sourceWorkOf`）；准入消费点 `src/server/platform/works/admission.js:27`。

| 格式类 | 示例 | 红（旧实现行为） | 绿（用例） |
|---|---|---|---|
| 语言段作品页 | `/ja/artworks/123`、`/zh-cn/artworks/123`、`/zh-tw/artworks/123` | 旧 `PIXIV_ARTWORK_RE` 只认 `/artworks` 与 `/en/artworks`，`/ja/` 不匹配 → 独立 work（集成红 `2 !== 1`） | `940 作品页：任意语言段…`（`tests/unit/b12/940-pixiv-artwork-url-formats.test.mjs:7`） |
| 旧式作品页 | `member_illust.php?illust_id=123`、`?mode=medium&illust_id=123`、`?illust_id=123&mode=medium` | 旧实现无 `member_illust.php` 分支 → 独立 work（集成红 `2 !== 1`） | `940 旧式作品页 member_illust.php?illust_id=…`（同文件 `:34`） |
| 旧图片域名 | `i2.pixiv.net/img-original/…/123_p2.jpg`、`img12.pixiv.net/img/<旧目录>/…`、`i.pixiv.net/img/…` | 旧 `PIXIV_IMG_RE` 只认 `pximg.net`，旧 `i*/img*` 域名不匹配 → 独立 work（集成红 `2 !== 1`） | `940 旧图片域名 i*/img* 数字变体…`（同文件 `:48`） |
| CDN 带哈希 | `123-a1b2c3d4e5f6_p2.png` | 旧 `PIXIV_IMG_RE` 要求 `(\d+)_p` 紧邻，`<pid>-<hash>_p` 不匹配 → 独立 work（集成红 `2 !== 1`） | `940 CDN 带哈希文件名…`（同文件 `:63`） |
| 缩略图/尺寸变体 | `123_p2_master1200.jpg`、`/c/540x540_70/img-master/…`、`_square1200`、`_custom1200`、`img-thumb` | 旧 `PXIMG_PAGE_RE` 只允许扩展名紧邻 `_pN`，尺寸后缀不匹配 → 页号丢失（非哈希后缀集成红：`page_key` 应为 `p2`，旧正则 `page=null`） | `940 CDN 缩略图与尺寸变体…`（同文件 `:70`）、集成 `:106` |
| 短链 `/i/<PID>` | `www.pixiv.net/i/1107960` | 旧实现无 `/i/` 分支 | `940 短链 /i/<PID>…`（同文件 `:24`） |
| 历史文件名 | `39735353_big_p1.jpg`；`123.png`/`_m`/`_s`/`_64x64`/`_master1200`；`123_ugoira0.jpg`、`123_ugoira600x600.zip` | 旧实现只认 `_pN`；`_big_pN`、无页号形态、ugoira 都不认 | `940 历史图片文件名…`（`:93`）、`940 动图文件名…`（`:105`）、`940 裸历史文件名…`（`:113`） |
| Y 站点别名 | `/post/view/123`、`/post/show?id=123`、`/post/show/123/<尾段>` | 旧实现只解析 Pixiv 作品/图片，Y 帖子路由不在解析面 → `null` | `940 Y 站点别名…`（`tests/unit/b12/940-y-d-source-alias.test.mjs:6`） |
| D 站点别名 | `/post/show/456/<标题>`、`/posts/456` | 旧项目只认无标题版，带标题路由不在解析面 → `null` | `940 D 站点别名…`（同文件 `:21`） |
| Yande 图片直链 | `/image/<md5>/…`、`/jpeg/<md5>/…`、`/sample/<md5>/…`、`/post/show?md5=<md5>` | 旧实现无 MD5 分支 → `null` | `940 Yande 图片直链…`（同文件 `:35`） |

口径：

- 作品页（含语言段、`/i/`、`member_illust.php`）只给 PID，页号 `null`；CDN/历史文件名 `_pN`、`_big_pN` 给 `pN`。
- 查询参数与片段不参与 CDN 页号提取：`123_p2.png?foo=1#frag` → `p2`；作品页 `?p=2` 仍 `null`（`940 页号口径…`，`:85`）。
- 缩略图标记：`/c/` 前缀、`img-master`/`img-thumb`、`_master1200`/`_square1200`/`_custom1200`、`_m`/`_s`/`_64x64`
  返回 `thumbnail:true`；`img-original` + `_pN` 返回 `false`。admission 只消费 `page`，不把缩略图改写成原图事实。
- 消费边界：`sourceWorkOf` 是「source URL → 身份事实」的唯一解析点；admission 当前只消费 P 身份子集
  （`sourcePid` + `page`）。§七.7/8 的 Y/D 站点 ID 与 §七.9 的 MD5 按裁决作为解析事实交付并用例钉住，
  不接入 admission 的归同判定（准入按 `(source, source_pid)`／`content_key`／P 回链归同，帖子别名与 MD5
  不是归同证据，硬接会造出无依据的合并）。MD5 的「反查并核对」属「入口允许粘贴图片直链」时的下游动作；
  本工程现无图片直链入口（`/api/identify` 是画师主页身份入口），故不新增该出网路径（§四、最高要求 4）。

## 2. Pixiv 画师 UID（逐类）

落点：`src/server/platform/profile.js:14`（`pixivUidOf`）、`:39`（`parseHomepageUrl`）。

| 格式类 | 示例 | 红（旧实现行为） | 绿（用例） |
|---|---|---|---|
| 本地化主页 | `/en/users/18026`、`/ja/users/18026`、`/zh-cn/users/18026`、`/zh-tw/users/18026` | 旧实现只认通用 `/profile/<platform>/<uid>` 与 `/users/<uid>`，语言段返回 `null`（单测红 `actual:null`） | `831 本地化主页…`（`tests/unit/b12/831-pixiv-user-url-formats.test.mjs:9`） |
| 旧式主页 | `member.php?id=18026` | 旧实现无 `member.php` 分支 → `null`（单测红 `actual:null`） | `831 旧式主页 member.php?id=…`（`:20`） |
| 回归 | `/users/18026`、`/profile/p/18026` | 保持 | `831 回归…`（`:27`） |
| 短链与子页 | `/u/18026`、`/en/users/18026/illustrations` | 旧实现无 `/u/`、`/illustrations` 分支 | `831 短链 /u/<uid>、画师子页…`（`:38`） |
| `pixiv.me` | `pixiv.me/ykkb` | 用户名为可变标识，不作身份 → `null`；跳转后的 `/users/18026` 取 UID | 同上（`:38`） |
| 负例 | `example.invalid/www.pixiv.net/users/18026`、`evil.example/users/18026` | 旧实现同源判定下前者路径首段不是 `users`/`profile` → `null`；非 Pixiv host 取不到 UID | `831 假域名与非 Pixiv host…`（`:54`） |
| 作品页不得冒充主页 | `/artworks/123`、`/en/artworks/123`、`/i/1107960`、`member_illust.php?illust_id=123` | 保持 `null` | `831 作品页与旧式作品页…`（`:60`） |

口径：

- 同源（注入 `baseUrl` 的假平台）允许任意 host；真实 Pixiv 形态只认 `pixiv.net`/`*.pixiv.net`/`pixiv.me`（`source-url.js:20`）。
- R-10 是对 seq 158「各平台真实 URL 模板 PENDING」的现行裁决：Pixiv 形态按 R-10 填充；
  通用 `/profile/<platform>/<uid>` 与注入 `baseUrl` 的形态保留，不宣称其它平台模板。
- 解析只提取身份，不触库、不写状态；`member.php` 取到 UID 后核对走 P 接口（§3）。

## 3. 真实读取入口证据

1. **Y/D → P work（真实 SQLite 事务）**
   `tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs`
   - `:32` Y `/ja/artworks/777` → `workId === P work`、`work_linked_page_pending`、`origin_url` 原串；
   - `:48` D `member_illust.php?mode=medium&illust_id=777` → 并入 P work、`page_key=NULL`、`origin_url` 原串；
   - `:70` Y `i2.pixiv.net/img/…/777_p1.jpg` → `merged_page`、`page_key=p1`、`page_basis=pximg_p_url`；
   - `:88` 带哈希 CDN 缩略图 → `merged_page`、`page_key=p2`；
   - `:106` 非哈希尺寸后缀缩略图 `777_p2_master1200.jpg` → `merged_page`、`page_key=p2`（只丢页的旧行为单独钉住）；
   - `:124` 同一 PID 两条回链（不同 `sourcePid`）→ 两个 `workId` 都等于 P work、`work` 行数 1、两条 `origin_url` 逐字保留。
   库为 `openDatabase` + `migrate` 的临时 SQLite（非内存假库），准入走 `createAdmission(db).admitSourceRecord` 单入口。

2. **member.php → P 画师接口**
   `tests/integration/b12/831-member-php-p-api-verification.test.mjs`
   - `:12` `parseHomepageUrl('http://www.pixiv.net/member.php?id=18026', 'https://www.pixiv.net')` → `P/18026`；
     `createArtistExistenceProbe` 实际请求 `https://www.pixiv.net/ajax/user/18026?full=1`，返回 `present`；
   - `:34` 403 challenge → `uncertain/challenge`；连接失败 → `uncertain/network`（不因解析成功改状态）；
   - `:59` 真实 `POST /api/identify`（本地假平台页，无 `x-account-uid`）→ 候选 `strength:'weak'`、`listAllAccounts()=[]`。

3. **未识别/网络异常保留未知**
   `tests/integration/b12/831-unknown-format-stays-unknown.test.mjs`
   - `:49` `/illust/123` → `outcome:'uncertain'`、无候选、无写入；
   - `:61` 连接失败 → `outcome:'unreachable'`、无候选、无写入；不产出 `absent`/`not-found`。

## 4. 页号口径与负例

| 断言 | 用例 |
|---|---|
| 作品页 → 页号 `NULL` | `940 作品页…`（`940-pixiv-artwork-url-formats.test.mjs:7`）、`940 页号口径…`（`:85`） |
| CDN `_p2` → `p2` | `940 页号口径…`（`:85`）、集成 `:70`/`:88` |
| 缩略图 → `thumbnail:true`（不当原图） | `940 CDN 缩略图与尺寸变体…`（`:70`） |
| 假 host：`example.invalid/pixiv.net/artworks/123` 等 | `940 假域名与非 Pixiv host…`（`:120`）；`831 假域名…`（`:54`） |
| 裸简写：`illust/123`、`user/123` | `940 裸历史文件名…`（`:113`）、`940 裸简写与未验证站点…`（`940-y-d-source-alias.test.mjs:48`） |
| 未验证站点：`safebooru.donmai.us` 同 DID | `940 裸简写与未验证站点…`（`:48`）→ `null`（待核，不判存在/不存在） |
| 未识别格式/网络异常 → 未知 | `940 未识别格式返回 null…`（`:59`）、`831 未识别格式保留未知…`（`:49`）、`831 网络异常…`（`:61`） |

## 5. 技术出口

| 出口 | 命令 | 实际输出 |
|---|---|---|
| 定向用例 | `node --test tests/unit/b12/940-pixiv-artwork-url-formats.test.mjs tests/unit/b12/940-y-d-source-alias.test.mjs tests/unit/b12/831-pixiv-user-url-formats.test.mjs tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs tests/integration/b12/831-member-php-p-api-verification.test.mjs tests/integration/b12/831-unknown-format-stays-unknown.test.mjs` | `# tests 33 / # pass 33 / # fail 0` |
| B12 套件 | `node --test "tests/unit/b12/**/*.test.mjs" "tests/integration/b12/**/*.test.mjs"` | `# tests 239 / # pass 239 / # fail 0` |
| 全量 | `node --test` | `ℹ tests 2484`；末 6 行：`ℹ pass 2483` / `ℹ fail 0` / `ℹ cancelled 0` / `ℹ skipped 1` / `ℹ todo 0` / `ℹ duration_ms 83494.7946` |
| 单文件体积 | 11 类代码扩展名 `Length -gt 20000` | `CODE_COUNT=0`（`source-url.js` 8742 B、`profile.js` 3518 B、`admission.js` 13728 B） |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`（已实现 153 / 待依赖 3 / 未实现 6） |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1828` |
| 归属快照 | `node tools/export-contract.mjs --out <tmp> --seqs 940,831` | `SNAPSHOT modules=446 seq=254/2 missing=0 state=20` |

红态记录（改前，同一组命令）：

- 单测：`# tests 8 / # pass 3 / # fail 5`——两个 940 解析文件因 `source-url.js` 不存在而失败；831 主页用例对 `/en/users/18026`、`member.php?id=`、`/u/`、`/illustrations` 返回 `null`。
- 集成：`# tests 8 / # pass 1 / # fail 7`——Y 语言段、D `member_illust.php`、旧图片域名、带哈希 CDN、多条回链均未并入 P work（`2 !== 1` / `workId` 不等）；`member.php` 解析为 `null`；identify 候选 `accountUid` 为 `null`。唯一通过项是 challenge/网络失败用例（不依赖解析）。
- 旧正则根因（`node -e` 实测，旧实现三条正则）：
  `ja/artworks` → `artwork=false`；`member_illust.php?mode=medium&illust_id=` → `artwork=false`；
  `i2.pixiv.net/…/777_p1.jpg` → `img=false`；`777-a1b2c3d4_p2.png` → `img=false`；
  `777_p2_master1200.jpg` → `img=true` 但 `page=null`（PID 认出、页号丢失）。

## 6. 最高要求五条表态

1. **功能完整**：R-10 与 R-10 补充逐类有单测（§1/§2 表），Y/D 真实回链与 member.php 有真实读取入口证据（§3）；seq 940/831 各有用例名前缀。§四 的「拿 PID 主动回 Y 搜 `source:`」未做，未顺手加。
2. **模块化**：新增 `source-url.js` 为纯函数（无 `@state-holder`、无模块级可变状态、无 `extends`）；admission/profile 只经导出签名依赖；profile 复用 `isPixivHost/segmentsOf/isLanguageSegment`，不复制 host/语言段/路径切分事实；单文件均 <20000 B，按功能边界预拆。
3. **禁止补丁套补丁**：删除 admission 的两条旧正则与两个旧解析函数，回链/页号只有一个权威实现（`sourceWorkOf`）；无覆写、旁路、兼容层或后置迁移。
4. **禁止给不存在的东西加判定**：解析层只返回结构事实（PID／页号／MD5／Y/D 站点 ID），未识别一律 `null`、调用方保持未知，不产出存在/不存在结论。`sourceWorkOf` 由 admission 实际调用，admission 只消费 P 身份子集；Y/D 站点 ID 与 MD5 按 R-10 补充作为解析事实交付、不接入归同，也不新增出网入口（工程内无图片直链入口）。`thumbnail` 是 R-10「缩略图不得当原图」的断言位，不改变页号事实。`pixivUidOf` 在 profile 内被 `parseHomepageUrl` 调用；共享原语均被 profile 调用；未新增对外路由/公开 API，未重复校验上层不变量，未写不可达分支或回退分支。
5. **必须留下良好的修改空间**：新增一类格式 = `source-url.js` 一个分支 + 一条用例；host/path/语言段规则单点表示；admission 只保留 `pixivBacklinkOf` 投影，profile 只保留 UID 形态；改一处不牵涉 UI 或抓取编排。

seq=2/2 gate=PASS
