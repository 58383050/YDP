# B03 · 派单 25 · 本地作品账号关联

基线 aef7022。范围为启动识别 1098、人工优先与强弱分流 537–540、候选 548/549。25 沿用派单编号，不改规则账中 B05 的 EXIF 规则。未读取生产库或用户凭据，未改存量候选数据。

## 可复现的原因

截图中的两条 URL 只证明队列积累了两条线索，不能证明它们来自本轮、内容独立或其他标签均已查清。无法仅凭截图判断 #84 的实际站点响应或受影响数量。完整解析到同一 UID 的两件作品本来就能通过共识判断，旧路径没有比较画师名，🔞 本身不会导致失败。

本地 HTTP 夹具复现了一种会系统性漏绑的输入。两件作品 1080187、1080184 都返回 beanowl 和另一画师标签。前者精确命中 Y/50519，后者返回 200 和空数组。旧 resolveNames 保留 50519，却把整件作品标为 uncertain。多标签没有单件强证据，跨作品共识又要求每件 outcome 都是 ok，最终只写两条 local_work_candidate。重复扫描仍卡在相同条件。

## 修复与边界

- src/server/platform/adapters/booru-artist.js:2 统一 Y、D 的精确匹配和空数组事实，由 yandere.js:181、danbooru.js:119 调用。近似结果、错误结构、无效 UID 和请求失败不算空列表。
- src/server/identity/input-resolve.js:216–230 仅在启动核验里记录所有未命中是否均为空列表，保留原 outcome 和手动输入语义。
- [选择] src/server/identity/startup-discovery.js:36–43、81–86 对上述空列表作有限补强。要求本轮至少两件不同内容的本地直接作品，各自唯一指向相同 UID，且每件账号名与当前画师名按 NFKC、大小写、首尾空白及末尾图符归一后完整一致，保留内部标点并要求字母或数字。不依靠相似度或历史条数，避免同名、重复图片或跨站回链误绑。替代做法是全部留人工，会保留本次复现的漏绑。
- 仍经 startup-discovery.js:87–117 复核作品独占、已有绑定、解绑、否认和其他待定 UID。仅本轮已核实作品提升为 local_work_author，经 autoAssociate → writeBinding 落库。已有候选在下次启动重新取证后才可能转为 confirmed。未全局升级 local_work_candidate。

## 自测

执行 node --test tests/integration/identity/25-local-work-name-consensus.test.mjs。实现前 8 例中 6 过、2 失败，Y/D 均实际 pending_identity、预期 confirmed。实现后补齐近似名和人工否认，共 10/10 通过。第 30 行验证 404 留候选、下一轮空列表自动关联、证据升级、清队与抓取登记。第 57、65 行验证单件、重复内容、名称不符、异常结构、冲突 UID、无效 UID、近似返回和人工否认。

相关回归取 tests/{integration,unit}/{identity,platform} 下 *.test.js 和 *.test.mjs 共 85 个文件，执行 node --test --test-concurrency=1。首次 462 例中 460 过、1 失败、1 跳过。refresh-challenge.test.js:61 在进程代理下实际 ok，预期 uncertain。清除测试子进程 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY、NO_PROXY 后该文件 3/3 通过。
相同隔离环境复跑 85 文件，tests 462 / pass 461 / fail 0 / skipped 1，exit=0。

包核查 PASS_PACKAGE_CHECKS_ONLY。改动前后 verify-batch-plan、verify-schedule、verify-batch-table B03、verify-readers 全 PASS，最终 ZERO-READER keys=2154。按 pre-commit 代码后缀扫描 src、tests 超 20000 B 为 0，改动代码最大 17476 B。全文件扫描另有既有 101 PNG、2 JSON 超限，未改动。

## 第 2–5 项自查与回退

2. 适配器只解释站点响应，识别层汇总未命中原因，启动仲裁层核对归属。无新增继承、模块可变状态或内部字段访问。
3. Y/D 共用精确查名解析，绑定及后置动作复用唯一写入链，无迁移与覆写。
4. 新增事实均有消费者和正反例，未新增独立绑定入口。
5. 图符处理仅用于本次补强，不影响显示名、检索或站点原名。单独提交可用 git revert <提交哈希> 回退代码，不回写账号数据。
