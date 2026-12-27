# 第二阶段链接导入链测试最终纠偏

- 批次：B03　执行席：group/group（本席直接执行；未派 astra、未递归派单）
- 日期：2026-12-19
- 依据：`dispatch-group-phase2-link-coverage-final-correction.md`、`report-group-phase2-link-coverage-notification-tests.md`
- 状态：测试纠偏完成；产品未改；仍红项见 §4

## 0. 边界与判据

- 判据＝`AGENTS.md`「最高要求」五项（功能完整、模块化、禁止补丁套补丁、禁止给不存在的东西加判定、留下良好修改空间）。
- 仅修改 `tests/integration/identity/835-link-import-chain.test.mjs`（18,429 B < 20 KB）并新增本报告；未改 `src/`、`dist/`、运行库、配置；未提交、未推送、未触生产或外网。
- 全部用例使用 `libraryFixture` 临时库/图库目录与合成站点响应；命令前清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`。本文件不启动服务、不占端口。

## 1. 本轮改动

1. **修正 MD5 正负例冲突**：删除原负例「Yande MD5 直图不得发起任何请求」的错误断言，拆为两例：
   - `835 Yande MD5 直图查询无有效证据时不绑定不建档`（:227）：可信 `yande.re`/`files.yande.re` MD5 可查询；站点返回空结果时须保持 `uncertain`，不得绑定、建档或登记首次全量，且只允许查询可信 Yande 域。绿。
   - `835 未知/伪造域及无可靠线索直图不联网不臆造 ID`（:247）：D/G/R34/S 直图（项目内尚无可证明的反查入口）、未知域与伪造子域不得触发站点适配器查询，结果保持 `uncertain`，不产生账号/画师/登记。绿。
2. **对齐真实适配器响应契约**：Yande MD5 正例（:328）的 `/post.json` 合成响应补为 `{ posts: [...], tags: {...} }`，并同时覆盖 `md5:<hash>` 查询与随后 `id:789` 查询；保留原断言（必须实际查询 MD5、必须绑定 `Y/501`）。仍红（产品无 MD5 反查）。
3. **补 R34 作品链接真实核实链**：在 G/R34/S 用例（:79）增加 `https://rule34.xxx/index.php?page=post&s=view&id=987`，走真实 `createGalleryBooruClient` → `fetchPostTags`/`fetchArtist` → 绑定 `R34/r_artist` → 首次全量登记。绿。
4. **补 Y/D 专用画师主页真实领域红态**：新增 `https://yande.re/artist/show/501`（:193）与 `https://danbooru.donmai.us/artists/601`（:196），注入合成 `/artist.json`、`/post.json`、`/artists/601.json`、`/artists.json`、`/posts.json` 响应，断言真实领域核实后强证据绑定并登记首次全量。两例均红。
5. **保留其余断言**：将重复的绑定/账号/登记/首次全量断言收敛为 `assertBound`（:62），保留原候选唯一、平台、UID、strength、账号落库、`enrolled`、`full_history` 任务与首例 `getFetchScope` 断言；目录创建、同名复用、`first_full_done` 原断言未改。

## 2. 实际命令与结果

### 2.1 语法与体积

- 命令：`node --check tests/integration/identity/835-link-import-chain.test.mjs`
- 输出：exit 0；文件大小 `18429` B。

### 2.2 既有链与修正负例（批量）

- 命令：`$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''; node --test --test-concurrency=1 --test-name-pattern='835 (G/R34/S|P |Y/D 作品|一手站点主页与作品|Yande MD5 直图查询|未知/伪造域)' tests/integration/identity/835-link-import-chain.test.mjs`
- 实际：`tests 6 / pass 6 / fail 0`，exit 0。
- 绿：G/R34/S 作品与标签页（含新增 R34 作品链）、P 主页/作品/pximg、Y/D 作品、12 一手站点主页/作品、Yande MD5 无证据负例、未知/伪造域负例。

### 2.3 Y/D 专用画师主页（单独）

- 命令：`$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''; node --test --test-concurrency=1 --test-name-pattern='835 [YD] 专用画师主页' tests/integration/identity/835-link-import-chain.test.mjs`
- 实际：`tests 2 / pass 0 / fail 2`，exit 1。
- Y：`AssertionError: https://yande.re/artist/show/501  'uncertain' !== 'ok'`（:193）。
- D：`AssertionError: https://danbooru.donmai.us/artists/601  'uncertain' !== 'ok'`（:196）。

### 2.4 Yande MD5 正例（单独）

- 命令：`$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''; node --test --test-concurrency=1 --test-name-pattern='835 Yande 图片直链 MD5' tests/integration/identity/835-link-import-chain.test.mjs`
- 实际：`tests 1 / pass 0 / fail 1`，exit 1。
- `AssertionError: Yande MD5 直链须经站点查证... 'uncertain' !== 'ok'`（:328）。

### 2.5 全文件

- 命令：`$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''; node --test --test-concurrency=1 tests/integration/identity/835-link-import-chain.test.mjs`
- 实际：`tests 12 / pass 6 / fail 6`，exit 1。

## 3. 覆盖矩阵（本轮实测）

| 站点/组 | 主页 | 作品 | 标签/作者页 | 直图 | 结果 |
|---|---|---|---|---|---|
| P | `/users/9001` 绿 | `/artworks/555` 绿 | — | pximg PID 绿 | 绿（绑定+首次全量） |
| Y | `/artist/show/501` **红** | `/post/show/777` 绿 | `/post?tags=` 既有覆盖 | MD5 正例 **红**；无证据负例绿 | 作品绿 / 主页红 / MD5 红 |
| D | `/artists/601` **红** | `/posts/888` 绿 | `/posts?tags=` 既有覆盖 | CDN 无项目内反查证据（登记） | 作品绿 / 主页红 |
| G | 标签页即画师归属页 绿 | `s=view&id=654` 绿 | `s=list&tags=` 绿 | 无项目内反查证据（登记） | 绿 |
| R34 | 标签页即画师归属页 绿 | `s=view&id=987` **本轮新增绿** | `s=list&tags=` 绿 | 无项目内反查证据（登记） | 绿 |
| S | active 后作品/标签 绿 | `/post/show/999` 绿 | `/post?tags=` 绿 | 无项目内反查证据（登记） | 绿（需 active） |
| 12 一手站 | 12/12 绿 | 12/12 绿 | — | 无项目内反查证据（登记） | 绿（绑定+首次全量） |

## 4. 仍红项（产品未改）

1. `835 Y 专用画师主页`（:193）：`parseHomepageUrl`（`src/server/platform/profile.js:81-105`）只认一手站与 Pixiv；`source-url.js` 无 Y `/artist/show/<id>` 解析，结果 `uncertain`。
2. `835 D 专用画师主页`（:196）：同上，无 D `/artists/<id>` 解析，结果 `uncertain`。
3. `835 一手站点主页导入成功后立即创建同名画师文件夹`（:269）：`actual: null`，URL-only 导入未建目录。
4. `835 G 作品导入遇到同名文件夹时复用原画师`（:282）：`2 !== 1`，未复用同名目录原画师。
5. `835 链接导入的新账号首次全量完成后记录 first_full_done=1`（:298）：`0 !== 1`，完成位未写回。
6. `835 Yande 图片直链 MD5 须经站点核实后才可绑定画师`（:328）：`uncertain`，`yandeMd5FromUrl` 仅产 `lead`（`src/server/platform/source-url.js:213-227,242-243`），无站点 MD5 查询入口。

## 5. 其余直图「可靠可核实线索」核对（仅本项目代码/适配器/文档）

| 直图类别 | 项目内证据 | 结论 |
|---|---|---|
| P `i.pximg.net` | `source-url.js:169-178` 从 `img-original`/`img-master`/`img-thumb`/`img` 路径提取 PID/页号；`fetchIllust` 可核实；用例 :113 绿 | 有可靠可核实线索 |
| Y `/image/<md5>`、`/jpeg/<md5>`、`/sample/<md5>`、`/post/show?md5=` | `source-url.js:215-227,242-243` 解析 32 位 MD5 为 `lead`；`yandere.js:78-190` 具备 tags 查询能力；用例 :328 要求实际核实 | 有项目内 MD5 线索，但反查实现缺失（红） |
| D `cdn.donmai.us/...` | `danbooru.js:1,51-68,95,118` 读取 `post.md5` 并支持 `tags` 查询参数，但项目代码/文档无 `md5:` 反查调用或 CDN 直图解析 | **无法证明，登记**（用例 :247 仅锁不臆造/不查询） |
| G/R34 图片 CDN | `gallery-booru.js:15-42` 仅支持 `id:`/标签查询；`source-url.js` 无直图解析；文档无 md5 反查依据 | **无法证明，登记** |
| S `sakugabooru.com` 直图 | `source-url.js` 无直图解析；适配器仅作品/标签路径 | **无法证明，登记** |
| 12 一手站直图 | `firstparty.js` 只定义主页/作品 URL；`source-url.js` 无直图解析；文档无可靠反查依据 | **无法证明，登记** |

登记口径：以上「登记」仅表示在本项目代码、现有适配器和文档中找不到可证明的可靠可核实线索，不宣称外部站点绝无能力；后续若用户要求支持，需先补项目内可验证契约与合成响应测试。

## 6. 未执行与文件

- 未运行全仓回归、构建、校验器、e2e、发布；未派 astra；未提交。
- 修改：`tests/integration/identity/835-link-import-chain.test.mjs`
- 新增：`artifacts/B03/circle-y123-20261218/report-group-phase2-link-coverage-final-correction.md`
