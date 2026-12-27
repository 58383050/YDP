# AgAin 的 Y 回链与否认后独立分档

2026-12-13，基线 86c70a513eba5e7655f968e26f53746907d07aec，Node v24.21.0。范围为 seq 1098、549，联动 25、1046。生产库 .data/r275.db 只用 DatabaseSync 的 readOnly:true 与 PRAGMA query_only=ON 查询。生产图库只列目录。未重启应用、未向生产接口提交决定、未回填历史数据。

## 1. #25 为什么只有一张

候选 #275 为 pending，Y 52128，名称 again_(depr4447)。原始证据仅有 catalog_tag 和 P 133614452 → Y 1240297。candidate-reads.js:2 隐去 catalog_tag，BindingCandidateDialog.vue:56 按种类及 URL 分组，所以页面显示一件。#25 当时没有已绑定账号。

```sql
SELECT id,account_uid,status,evidence FROM binding_candidate WHERE artist_id=25;
SELECT id,rel_path,present,content_key FROM local_file WHERE artist_id=25 ORDER BY id;
SELECT source,source_pid,origin_url FROM work_source
 WHERE source_pid IN ('1196685','1240297','122800199','1136180');
SELECT artist_id,account_uid FROM account WHERE platform='Y' AND account_uid IN ('35115','52128');
SELECT * FROM artist_folder WHERE artist_id=918;
```

实得 13 件在场文件、13 个不同内容键。120757783 的 p0/p2/p3 合为一个作品号。localWorks 直接读取生产查询结果得到 11 个 PID，依次为 133614452、111602800、117403641、119199821、120319408、120757783、121685212、122800199、124198053、126160626、139277158。文件 #485 位于 AgAin/old/122800199 p0 AgAin.png，磁盘目录也有该文件。上述 work_source 查询只命中 1136180。启动发现按文件取样，未写入作品库仍可成为候选证据。

startup-samples.js:19–46 对已有 Y 待办的纯 P 目录取 2+1 件。实测 backlinkSamples 仅 [133614452,111602800,117403641]，第八件从未传给旧的 Y 补查。startup-identity.js 的 findYande 按单个 PID 搜 source，limit=100；没有只查第一张的逻辑。platform/source-url.js:229 的 workLinkOf 对用户给出的英文 URL 直接返回 {source:'P',workId:'122800199'}。

通过项目 Y 适配器及 auxiliaryEgressOf('Y') 只读复查，fetchPosts({tags:'source:*122800199*',limit:100,egress}) 返回 ok、1196685、https://www.pixiv.net/en/artworks/122800199、again_(depr4447)。fetchPostTags({id,verifyId:true,egress}) 核实 1240297 的 source 为 https://i.pximg.net/img-original/img/2025/08/08/03/44/55/133614452_p0.png ，两帖 artist 均为 again_(depr4447)。

[选择] startup-discovery.js:326 把完整 P 分组传给 cross-source-evidence.js:59。保留优先阶段和原样本的冲突检查。完整阶段已有一组线索且无待重试错误时，按顺序对余下 PID 只查 source，够两组独立证据即停。未扩大 IQDB 上传或 Pixiv 本站作者请求。相比固定增加到 8 件，这能覆盖更后位置。相比全库无条件穷举，零命中目录不会新增请求。仍按内容键、目标号去重，由 startup-discovery.js:86–121 核唯一作者、归属、否认、解绑和已有账号。

**实际重放**。将 #25 的文件记录和 #275 复制到 :memory: 重新建档，调用 discoverPendingArtists，真实 Y 搜索与作者查询，省略优先阶段、IQDB 和画师链接，P 接口隔离为 404。顺序得到 133614452→1240297、111602800→空、117403641→空、119199821→空、120319408→1190365。结果 confirmed，账号 Y 52128，binding_origin=auto，两个 local_work_author。当前站点第 5 个 PID 已足够，因此不会等到第 8 个；回环测试单独证明第 8 个能补足。生产 #275 未执行确认。

## 2. 勾选否认如何处理

BindingCandidateDialog.vue:25,49,86 默认不勾选，notification-api.js:34 传 createIndependentArtist。旧实现 binding.js:264 已经把候选置 denied、记事件，勾选时创建选中画师，走 writeBinding 人工绑定、来源名称、确认状态和抓取集合。已有账号按原人工规则改判，符合条件时触发抓取登记。没有 artist_folder 或文件迁移步骤。实查 #4 已 denied，Y 35115 已属 #918，artist_folder 对 #918 返回空。此次不重放已处理决定。

- identity/routes.js:44、http/routes.js:174 把勾选路径接到 split-candidate.js:78。未勾选沿原否认路径。站点读取在事务外，写入时重新核对候选、文件身份和内容。绑定仍只由 binding.js:101,264 完成。
- [选择] 遍历全库在场文件，按来源和作品号读取本站有序标签。platform/works/metadata.js:35 使用本站元数据，platform/adapters/yandere.js:174 保留帖子标签数组顺序。无分类记录时，用精确文件名标签或候选证据定位并按 ID 核对站点，不把文件名子串当作作者。异站 P 文件还须匹配 source 的准确 PID。P 账号直接取已登记的作品作者 UID。没有可定位线索的文件留原位。
- split-candidate.js:12,26 只取首个 artist，跳过 circle、copyright 等类型、已登记社团以及用户点名的 niliuchahui。真实 1136180 的 Y 分类为 2sham=artist、haori_io=artist、hololive=copyright。因此否认并独立建立 haori_io 时不动该图。未登记且站点误标为 artist 的其他社团无从推定。
- [选择] library/split-folder.js:9–59 沿用 toFolderName、replaceArtistName、dedupeName 和 rename-undo。保留一级子目录、页号、Y 标签顺序及 .rot。独立画师段同步改名，避免复扫失认。目标画师目录已占用时返回冲突，不合并身份。同一新目录内的文件名冲突按既有规则去重。library/repository.js:132 原行改 artist_id 和 rel_path，保留文件 ID、版本和内容键。attribution/review.js:292 经冲突闸门及 applyOwnerDecision 更新已有主归属，不凭 YID 伪造 PID。
- 文件操作日志覆盖 SQLite 提交。遇到异常，数据库回滚，按逆序恢复文件并移除本次新建的空目录。该机制处理可捕获错误，未模拟断电或进程强杀。目录冲突、文件变化或站点核验失败时不把候选标成已处理。

## 3. 验证记录

```powershell
node --test tests/integration/identity/1098-again-backlinks.test.mjs tests/integration/identity/549-independent-files.test.mjs
```

初始 4 例 1 过 3 败。1098 实际 pending，549 勾选后目录 undefined，触发器强制归属更新失败仍返回 200。补测跨站改名时复扫返回 unattributed=[again_(depr4447)/122800199 p0 AgAin.png]，候选样本外的本站元数据匹配 P 文件初测 0 件、预期 1 件。修复后 8/8 通过，另覆盖未勾选、目录冲突、不同目录同名副本、社团过滤、旋转文件、原记录及主归属、回滚。全部写操作均在临时库和临时图库。

### 全仓复核和门禁

初跑的环境代理使 MockAgent 用例走向代理。仅测试进程使用 NO_PROXY=* 后，831 和 1066 两个文件 9/9 通过。全仓还发现以下问题，分别复现后处理。

- 身份域直接引用归属域违反依赖方向，改由 http/routes.js 注入 review.assignSplitOwner。既有通知路由直接引用 attribution/source-links 同样被结构测试挡住，改为通过 review.sourceHref 注入原函数，候选链接仍由同一函数生成。未改依赖检查。元数据实例原契约只有三项，分档的只读查询改用独立导出 taggedSources。结构、元数据及通知实链均复跑。
- 773、789 的旧备份夹具从现行库逆构造 031 时遗留 039 索引，复现 index idx_work_source_work already exists。两个测试在临时副本撤去该索引，未改恢复或导入产品代码。
- 158 原断言扫描整个 profile.js，误计独立的画师导航。改核 homepageUrl 函数并实测 Y/D 不套用 Pixiv 地址。B11 seq 7 旧扫描范围包含独立反搜表单上传，改核 httpGet 不能传方法、只传 url/options，并核实表单接口只有 IQDB 调用。两处均未改产品网络行为。

```powershell
$env:NO_PROXY='*'
node --test --test-concurrency=6 --test-timeout=180000
# tests 3365 / pass 3364 / fail 0 / skipped 1 / duration_ms 180751.1451
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
# PASS_PACKAGE_CHECKS_ONLY files=102 G=536 nonG=572
node tools/verify-batch-plan.mjs
# PASS V1–V7
node tools/verify-schedule.mjs
# PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03
# PASS BATCH-TABLE B03
node tools/verify-readers.mjs
# PASS ZERO-READER keys=2161
node tools/export-contract.mjs --seqs 549,1098 --out "$env:TEMP/astra-again-snapshot-$PID.json"
# SNAPSHOT modules=527 seq=380/2 missing=0 state=33
@(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }).Count
# CODE_COUNT=0；startup-discovery.js 19831 B
git diff --check -- src tests
# 无输出
```

环境说明：seq 80 的 npm start 恢复模式用例在本机退出清理时挂住，90 秒限时轮曾超时。最终轮依据新建临时目录时间、子进程启动时间、回环监听和 /api/health=db_corrupt 核实测试恢复服务后，手工停止该临时子进程（127.0.0.1:6017），让夹具完成回收。未停止生产进程。全仓数字包含这次清理协助，不代表该环境能无人干预完成清理。

## 4. 第 2—5 项自证

2. **模块化**。样本补查只产出回链批次，分档筛选与协调在 split-candidate.js，目录操作和逆序撤回在 split-folder.js，库表更新只经 repository，主归属操作由组合根注入。依赖方向与无环用例通过。缓存和操作日志均为本次调用局部变量，未新增模块可变状态或 extends。代码体积门禁为零超限。
3. **单一实现**。沿用 workLinkOf、独立证据计数、既有仲裁、denyCandidate、writeBinding、applyOwnerDecision、命名与操作日志。未增加补丁、生产迁移脚本或历史数据回写。
4. **真实调用**。新增查询由勾选否认路径调用，transferFile 由目录分档调用。对异步取证后候选和文件变化、站点读取失败、重名、迁移暂停及落库异常分别处理。未勾选不扫描、不建目录。
5. **修改空间**。首位标签归属只在 firstArtist 判定，命名仍归 naming.js，站点顺序在适配器中保留。增减社团事实、调整补查范围或改变目录规则均不需改通知 UI 或复制绑定逻辑。
