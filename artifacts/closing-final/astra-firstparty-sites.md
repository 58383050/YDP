# 一手画师平台接入与自测 · 2026-12-15

基线 `831a14c11163e82195a1c18e666949bc76dae8d4`，Node 24.21.0、Python 3.10、gallery-dl 1.32.22。12 站新增专项 25/25，扩大回归 267/267，四校验器通过，代码超限 0。全仓仍有基线失败，未作独立审核或终局勾选。测试用内存库和临时目录，未修改生产数据库。

## 接入清单

下表为可重复的合成输入，省略 https://。`tests/integration/platform/135-firstparty.test.mjs:18` 定义每站输入，`:34` 逐站断言主页往返、作品识别、绑定、相册、双图准入、精确回查、命名、包名和作者反查。`:82` 调本机 `extractor.find` 验证 24 个实际生成的提取地址及 worker 选项。作者字段和作品号映射见 `src/server/platform/firstparty-catalog.js:4`。

| 来源 | 主页 | 作品 | 作者 / 作品字段 |
|---|---|---|---|
| Twitter / X | twitter.com/Art | x.com/Art/status/123/photo/1 | author.name / tweet_id |
| Bluesky | bsky.app/profile/art.test | bsky.app/profile/art.test/post/3ab | author.handle / post_id |
| Skeb | skeb.jp/@art | skeb.jp/@art/works/8 | creator.screen_name / post_num |
| Misskey | misskey.io/@art | misskey.io/notes/a3 | user.username / id |
| Pawoo | pawoo.net/@art | pawoo.net/@art/83 | account.username / id |
| ArtStation | art.artstation.com | www.artstation.com/artwork/Ab3 | user.username 或 userinfo.username / hash_id |
| DeviantArt | www.deviantart.com/art | www.deviantart.com/art/art/Sky-73 | author.username 或 username / index |
| Tumblr | www.tumblr.com/art | art.tumblr.com/post/45/sky | blog_name / id |
| Newgrounds | art.newgrounds.com | www.newgrounds.com/art/view/art/sky | user / slug |
| Bilibili 动态 | space.bilibili.com/31 | t.bilibili.com/987 | user_id / id |
| 微博 | weibo.com/u/31 | weibo.com/31/AbC | status.user.idstr 或 id / status.mblogid 或 id |
| Lofter | art.lofter.com | art.lofter.com/post/a_ff | blog_name / 博客与文章 ID 转十六进制 |

沿用 Pixiv 和 Yande.re、Danbooru、Konachan、Sakugabooru，未新增第三方站。`135-firstparty.test.mjs:107` 排除 FANBOX、Fantia、Patreon、Gumroad、Ci-en、SubscribeStar、Boosty、爱发电、Ko-fi、仿冒域和导航页。`tests/integration/platform/594-firstparty-worker.test.mjs:14` 验证真实 Patreon 提取器在请求前被拒。

## 规则与证据

- 135、158、835。`src/server/platform/firstparty.js:23` 生成主页，`:30` 生成作品，`:39` 解析别名。`profile.js:88` 和 `source-url.js:225` 消费同一解析结果。`src/server/identity/input-resolve.js:78` 以提取结果确认作者，`repository.js:157` 在首次绑定时调用 `src/server/platform/priority.js:48` 登记三序，保留已有停用状态。见 135 逐站用例及 `tests/unit/platform/835-firstparty.test.mjs:8`、`:43`。
- 594、708、1066。`src/server/platform/gallery-worker.py:13` 保留长整数精度，`:23` 配置图像选项，`:50` 只展开 B 站动态至文章的队列。`gallery-catalog.js:44` 转给 `firstparty-catalog.js:26`、`:59`，过滤视频、缩略图、明确非原图、转发、父帖附件和异作者。`src/server/download/card-resolver.js:120`、`service.js:22` 传递图片格式。594 用例 `:27`、`:49` 用真实 B 站和 Misskey 提取器配模拟 API，`:69`、`:83` 覆盖 X 原图参数、Bluesky 无后缀 blob、正式卡片与停用。835 用例 `:18`、`:28` 覆盖预览、评论插图和视频。
- 541、562、592。`src/server/identity/source-names.js:4` 固定 YWiki、Y 在前，`names.js:11`、`:18` 解析标准名与归档名。`src/server/download/naming.js:6` 和 `src/server/library/naming.js:49`、`:141` 负责路径清洗与反解析。`tests/unit/library/592-firstparty-name.test.mjs:6` 覆盖保留名、非法字符、控制字符和带点账号。594 的卡片用例实际得到 `Wiki_Artist/BLUESKY_art.test~3abc!1 Wiki_Artist.jpeg`。
- 566、946、1030。`src/server/identity/work-artist.js:27`、`src/server/wiring/artist-rename.js:133` 按作品反查并核绑定。`tests/integration/library/566-firstparty-package.test.mjs:9` 验证异作者不改名、同作者图片与已有同主干 `.mpkg` 同步移动、逐字节保留及按作品检索。沿用原有打包链，本用例未从零生成包。下列扩大回归包含 946 和 1030 的既有场景。

## 红态与复测

1. 实现前 `node --test tests/integration/platform/135-firstparty.test.mjs` 得 14 项、1 通过、13 失败。worker 初测 3 项、1 通过、2 失败，暴露 `unresolved extractor message` 和 blob 后缀缺失。后续 594、835 两文件复测曾得 9 项、7 通过、2 失败，额外收到了 `parent.png` 和 `art~sky!2`，修正后纳入下列绿态。
2. 最终专项和扩大回归均为零失败、零跳过。两组有重合，不累加。

```powershell
node --test --test-concurrency=1 tests/integration/platform/*firstparty* tests/unit/platform/*firstparty* tests/integration/library/566-firstparty-package.test.mjs tests/unit/library/592-firstparty-name.test.mjs
# tests 25  pass 25  fail 0  skipped 0
node --test --test-concurrency=4 tests/unit/account-health/dependency-direction.test.js tests/integration/platform/*gallery* tests/integration/platform/*firstparty* tests/unit/platform/*firstparty* tests/unit/identity/*names* tests/unit/library/naming.test.js tests/integration/library/1030* tests/unit/b12/946-* tests/integration/b12/946-startup-autorename.test.mjs tests/unit/platform/priority.test.js tests/unit/identity/835* tests/unit/b12/940* tests/integration/migration/519-package* tests/unit/download/*naming* tests/integration/library/566* tests/unit/library/592*
# tests 267  pass 267  fail 0  skipped 0
```

首轮 `node --test --test-concurrency=4` 得 3637 项、3618 通过、18 失败、1 跳过。JXL 测试清理卡住时停止了该测试的临时服务。将 HEAD 归档至独立临时目录复跑失败文件，两组分别 28 项失败 7、33 项失败 11，18 项同名复现。平台依赖方向也涉及新增文件，已移除对图库层的依赖。最终候选复跑全部 10 个失败文件，61 项、44 通过、17 失败。其余失败分布为目录发现 4、启动复查 3、通知预览 3、799 恢复 1、设置 515/514/84 共 5、B11 seq 7 共 1。未改动这些基线断言。最终候选未重跑全仓，17 仅为失败文件复跑结果。

本机临时日志在 `$env:TEMP` 下的 `r275-firstparty-suite-1215.log`、`r275-firstparty-baseline-1215.log`、`r275-firstparty-baseline-other.log`、`r275-firstparty-recheck-1215.log`。复跑命令如下。

```powershell
node --test --test-concurrency=4 tests/integration/identity/25-folder-discovery.test.mjs tests/integration/identity/25-real-startup.test.mjs tests/integration/notifications/25-candidate-preview.test.mjs tests/integration/restore/799-cross-work-reuse.test.js tests/integration/settings/515-legacy-source-keys.test.mjs tests/integration/settings/515-name-priority-notice.test.mjs tests/integration/settings/515-save-takes-effect.test.mjs tests/integration/settings/84-preference-package-http.test.mjs tests/unit/account-health/dependency-direction.test.js tests/unit/b11/7-no-source-write.test.mjs
```

## 门禁与快照

| 命令 | 实测输出 |
|---|---|
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G，572 nonG |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | `PASS BATCH-TABLE B03`，另跑 B02、B04、B06、B12 均 PASS |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2258` |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | 无输出 |
| `node tools/export-contract.mjs --out artifacts/closing-final/astra-firstparty-sites-contract-verified.json --seqs 135,158,541,562,566,592,594,708,835,946,1030,1066` | `SNAPSHOT modules=549 seq=414/12 missing=0 state=34` |

```powershell
$code = Get-ChildItem src,tests -Recurse -File | Where-Object Extension -Match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html|py)$'
'CODE_COUNT=' + @($code | Where-Object Length -gt 20000).Count
# CODE_COUNT=0，最大 main.js 19934 B。非代码截图和 JSON 数据未计入。
```

## 验证边界与选择

本机验证覆盖真实提取器分派和离线数据处理。未逐站联网下载或核实登录限制、可用性、画质和上传文件哈希。Skeb 1.32.22 提取器从 `resp[previews]` 返回公开作品图，已排除缩略和视频，无法据此确认与委托原件相同。访问条件由 gallery-dl 及现有 `R275_GALLERY_CONFIG` 决定。

- [选择] 对账号内编号采用 `账号~作品号!图片位置`，跨账号唯一编号省略账号。只存作品号会合并同号作品或多图，图片位置沿用提取器序号，包括 Newgrounds 的 0。
- [选择] YWiki、Y 之后沿用已有顺序，新来源首次绑定追加到三序末尾。相比预写全部适配器，保留已有顺序和停用状态，无需迁移生产库。

## 第 2—5 项自证

2. 模块化。URL 模块只负责站点地址和身份键，目录模块只将提取行转换为作品。组合根注入提取函数，图库与平台经图像层共用后缀判定。移除站点解析即失去该组地址与键，移除目录转换即失去作品产出。无新增继承或模块级可变持有者，去重表按调用创建。快照及依赖方向测试供独立审核核对，代码超限 0。
3. 单一实现。主页、作品入口消费同一地址模型。worker 复用 gallery-dl 提取器，名称顺序统一走 `nameKeys`，包与图共用文件主干。无后置迁移或覆盖链。
4. 有效调用。主页解析、身份确认、相册准入、卡片选图、启动反查与文件检索均有运行用例。目录边界处理真实异作者、非图片和错误作品。错误目标的测试断言提取调用数为 0。
5. 修改空间。站点模板与账号规则集中于 `firstparty.js`，外部元数据字段集中于 `credit`，文件名清洗复用 `toFolderName`。调整提取字段无需改下载、包检索和 UI。
