# 第二阶段产品交付 · 2026-12-19

仅产品改动，基于既有未提交成果续作。未运行测试、构建、门禁或实机，未提交、发布。以下路径相对 src/。

- **02-01 / 02-02（472–477、479–480、495–497、537–540、548–549、551）**。缓存署名与现场查证分批裁决会漏看原档或 UID 分歧。server/identity/credit-import.js:95 合并后再拆分，沿用首位个人、跨站社团与人工保护。split-candidate.js:152 复用迁图、mpkg、.rot 和归属事务。server/library/split-folder.js:9 目录冲突返回中文 409、目录名和占用者，同站限制仍用 binding.js 的指定中文。
- **02-03（3、58、88、489、617、835）**。原识别入口走自动绑定、无本地图时跳过建目录。server/identity/identify.js:10、link-import.js:11 接入显式人工导入、重复账号复用、同名确认。platform/source-url.js:214 和 identity/input-resolve.js:64 核 Y/D 主页、已启用 Moebooru 主页及 Y MD5 单一匹配。crawl/startup.js:11 改按账号登记，engine.js:238 在结算事务按真实遍历、详情完整性及归属记完成位。
- **02-04（472、489、495、548、835、1046、1053）**。原搜索丢社团和证据，pending 直接出卡。server/identity/link-credits.js:4 输出署名顺位，web/artist-panel/SearchCandidates.vue:135 支持多选、Ctrl+A、按项重查导入和失败重试。identity/candidate-review.js:6 与 startup-discovery.js:360 将完整核查与入队分开，保留直接多候选和人工拆分确认。

## 本轮文件（按目录合列）

- server/identity/ 下 binding.js、candidate-evidence.js、candidate-reads.js、candidate-review.js、credit-import.js、fetch-scope.js、first-full.js、identify.js、input-resolve.js、link-credits.js、link-import.js、repository.js、split-candidate.js、startup-discovery.js、startup-samples.js。
- server/ 下 crawl/{engine,repository,scheduler,startup,task-drain}.js、http/routes.js、library/split-folder.js、platform/source-url.js、platform/adapters/{booru-artist,danbooru,yandere}.js、wiring/notification-domain.js。
- web/ 下 artist-panel/{ArtistPanel,PanelList,SearchCandidates}.vue、misc-search/artist-search.js、shell/BindingCandidateDialog.vue。

## 交 group 核验

复跑 549、617-first-full、835 各组、1053-dpy、25/472/551/1098，补实测抓取中新增账号、部分详情失败、目录冲突取消与复用、批量混合成败和查证耗尽前后 A04。

- library/835-import-folder 后两例相同前置却分别要求自动复用与 409，835-link-import-chain 的 G 也要求直接复用。本轮按裁决先确认，再以 ownerArtistId 关联或另设目录。web/835-coop-batch-import 打乱输入且未提供 rank，无法从名称或 UID 推断首署，缺顺位时保留原顺序。
- 旧 835 用例仍有主动绑定为 auto、证据为空、多候选新建一个待识别档的预期。当前新绑定为 manual，合作搜索先展示证据，按勾选分别建档。请核对旧断言与最新裁决。
- P 直图沿用既有链。D/G/R34/S 和其他一手站直图未见已验证反查契约，不从文件名猜 ID。Y 按 ID 查画师及 MD5 查询未做外站实测。三站反向搜图留第四阶段。