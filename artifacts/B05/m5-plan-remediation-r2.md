# B05 M5 方案 · 整改 r2

对象：`artifacts/B05/m5-plan.md`（整改前 26003 B / SHA-256 `a94f0a7d1f54f104b88cc78e4bc8a49f8c8edddbab64bbf89eea384af6a815b0`）。
依据：`artifacts/B05/m5-plan-second-review-full-r1.md`（FAIL/8）与派单 §2；每项按「二审核法」逐条对齐，未改动一审已闭环的 `listClusters` 双消费方、755 边界可读、681 缺口登记形态。

判据 = 项目最高要求五项（原文照抄）：

1. 功能完整：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。四个子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许方案 §3 登记在案的持有者，新逻辑优先纯函数）。单文件上限 20 KB，超限只能按功能边界拆分，禁止压缩/生成绕过/调阈值。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## R1 簇身份、定位时间与排序键（已修）

**改了哪节**：§1 行 675/676/678/679；§2.1 `SIM/REPO`、`SIM/CLUS`、`WF/VIEW` 块；§3 017 行；§4 `cluster.js`/`view.js`；§6 675—679、685；§7「簇身份粒度」「簇排序合成」。

**改成什么**：
- **页级身份**：`clusterKey({workId,pageKey})`；`buildClusters` 成员＝`{workId,pageKey,qualifiedNew}`；`similarity_pair` 存 `work_id/page_key/peer_work_id/peer_page_key/pair_origin`；排序键新增 `workId/pageKey`（`compareWorks` 不读这两键，全序语义不变）。
- **合格新图依据**：`planPairs` 的 `reused` 落 `pairOrigin='reused'`、`pending` 算完落 `'new'`；`listClusters` 据此给 `qualifiedNew`，不再另存时间。
- **簇定位键**：`clusterTime(cluster,{postedAtOfPage})` ＝ `qualifiedNew` 成员的 `postedAt` 最大值；无合格新图→`null`（不移动，旧图不拖簇）；时间经 `postedAtOf`/`postedAtOfSource`（`sort-key` 同一规则）现读，不落库。
- **排序实参**：`orderWithClusters(entries, clusters, ...)` 接收带 `workId/pageKey` 的 entries，把有定位时间的簇成块放到该时间在非簇序列中的落点；块内仍用既有全序。
- **最近完成轮**：新增公开读面 `getLatestCompletedRound(artistId)`（只取 `completed`），view 与 GET 都从它出发；`getLatestRound` 只服务 GET 的 running 态。新 running 轮期间刷新仍取上一 completed 轮簇。

**为何闭合**：二审核法三点均有可运行断言形态——A.p0 与 B.p0 同簇 / A.p1 不同簇（`'676 页级簇身份'`）、旧图＋两个合格新图取最新时间（`'679'`）、新 running 轮期间仍用上一 completed 轮（`'676 运行中新轮仍用上一完成轮簇'`），且 676/678 的排序断言在 `tests/integration/waterfall/cluster-order.test.js` 经真实 view 出料，不直接调 `clusterTime`。

## R2 681 缺口向执行段传播（已修）

**改了哪节**：§1 行 681/683—689/1041/1068 归属；§5 依赖表与门控段；新增 §5.1「义务段传播」、§5.2「缺口登记」；§6 总注与 681；§8。

**改成什么**：把「`comparePair` 无生产来源」拆成逐 seq 的两列表——**本批交付段**（注入缝、纯函数、持久状态、信号与消费段）与**未交付执行段**（真实比值/簇结果），列出去向（§5.2／@B06）与接入条件（比较器来源、封面提供方、账号事实）。门控段明确：三个提供方未就位前，依赖它们的执行段一律不判「已交付」；不增加空实现、缺省 `no_match`，不把 B06 改名当算法提供方。

**为何闭合**：683/684 的「本批段已交付、只等 B06/B08」前提不再越过执行缺口；683 的封面 @B06、684/689/1041/1068 的渲染 @B08 保留，但每行都标注了执行段缺口；§6 总注声明测试替身只作接口证据、不构成生产提供方。

## R3 发布前相似接缝（已修）

**改了哪节**：新增 §2.4；§5 新增「发布前相似调用接缝与发布判定」行；§1 行 683；§6 683；§4 新增 `similarity/admission.js` 职责行。

**改成什么**：写清 B04 入流链与唯一调用点（`crawl/engine.js:93` → `appendTaskEvent(kind='pair')` → `gates.applySimilarity`），并给出 `SIM/ADMIT` 契约（输入 `ref` 形状、`artistOf`/`pagesOf`/`factsOf` 注入、只返回 `{ok}`）；组合根归属＝`src/server/main.js` 构造 `pairs` 后交 `createEngine`；执行顺序写明「首次相似调用前 `releaseSet` 为空」，发布判定仍只归 gates，不建第二套。

**为何闭合**：二审核法要求从真实准入候选起测、首次相似调用前发布集合为空、回执由现有权威链落账后才入流；§6 683 的 `admission.test.js` 断言正是这条链（具名替身只作接口证据）。若封面/比较器缺一，组合根不构造 `pairs` 并登记欠账，不以夹具冒充生产。

## R4 686 前台最高优先（已修）

**改了哪节**：新增 §2.5；§5 新增「资源仲裁」行；§1 行 686；§6 686。

**改成什么**：指名既有仲裁面——`platform/port-pool.js#acquire` 的 `rankOf`（preview 1 > download 2 > background 3、FIFO、无抢占）与 `crawl/scheduler.js#claimNext/atBoundary`（档 1、作品边界让位）；M5 只以 `tier:'background'` 申请、逐对串行、对间 `await` 让出事件循环，不新建调度器、不复制档位判定；并声明封面请求由 B06 提供方经同一池以 background 档取得，否则接入不成立。

**为何闭合**：§6 686 的两个断言在**同一竞争场景**核资源获得/执行顺序——后台封面请求在池队列等待时 preview/download 先获释放槽、后台随后继续；runner 有 pending 对时 GET/page/refresh 先返回且先于下一对落账。

## R5 完成事实一次性消费（已修）

**改了哪节**：§2.3 HTTP/事件表；§2.6 前端消费（重写）；§3（删除 store 触发器、登记 `similarity-subscribe.js` 监听器集合）；§4（删 store 行、加分发模块行）；§1 行 688/689/1041/1068；§6 688/689/1068；§7 新增「完成事实消费」。

**改成什么**：完成身份＝`roundId`，GET 载荷与 SSE 载荷都带它；SSE 只作触发器，前端按 `artistId` 重取 GET 并核对 `roundId+status==='completed'`（DB 为唯一权威）；去重键 `(artistId,roundId)`、WaterfallPage 实例态 `Set`（mount 建、beforeDestroy 丢）；只有 `similarity-complete` 会刷新/回顶，group 与普通变更不动；B08 按同一键去重。删除 `store.waterfallRevision`（不再需要无值信号，也不再与「无值」和「带载荷」两种口径打架）。

**为何闭合**：覆盖二审核法的交错反例——A 完成→B group 不重复触发；同轮状态被重读不重复动作；B 完成各自一次；`reordered=false` 只通知不刷新；普通更新保位。完成身份只有 017 一处，未加第二份轮次权威。

## R6 DPY 逐画师/平台/账号路径（已修）

**改了哪节**：§1 行 752/753/761；§2.2 `DPY/REPO`/`DPY/COMP` 契约与「mark 展开路径」；§4 DPY 三个文件职责；§6 752/753/758/760/761；§7「DPY 请求形态」「DPY 进度载体」「逐账号成功条件」；§5.1/§5.2。

**改成什么**：前端只提交锚点 `{anchorWorkId, confirmed}`；服务端以 `postedAtOf(anchorWorkId)` 取锚点时间（取不到 422，不猜日期），`identityRepo.listSelection()` 取勾选集，逐画师 `listAccounts` 按平台分组，**同画师同平台一个 target**；边界值由 `boundaryOf(锚点时间, WF/REPO:pagesOf)` 算出；逐账号走注入的 `accountBoundaryOf({artistId,platform,accountUid,anchorPostedAt})`（无缺省），`allAccountsSucceeded` 才写 marker。账号名单只来自 `listAccounts`，「找到账号」≠「计算成功」。按账号历史事实提供方当前不存在（`crawl_work` 无 account 维），已登记缺口与去向。

**为何闭合**：§6 752 从真实 POST 入口进入（不断言 `targets`）、两个勾选画师且其一两个同平台账号；753/761 断言一账号失败不影响另一画师、失败 target 不写 marker、重试真实补算；二审核法的「多 target 专用入口绕过」被锚点提交形态消除。

## R7 时间输入与 boundaryBreak 生产调用（已修）

**改了哪节**：§1 行 751/755/756；§2.1 `WF/VIEW` 日期读面、新增 `WF/REPO` 与 `WF/FLT` 块、`sortedCards` 编排；§4 `filter.js`/`view.js`/`repository.js`；§6 751/755/756；§7「已看判定」「边界筛选生效面」「边界定位口径」。

**改成什么**：`getMarker` 只供 `boundaryWorkId`，时间由 `postedAtOfSource({workId, source: 卡片平台})`/边界作品同平台来源现读（不复制日期）；`seenStateOf({postedAt, boundaryPostedAt})` 明示输入；`boundaryBreak({recovery})` 由 `WF/REPO:recoveryOf`（补扫轮 released 事实）判定；两者由 `WF/FLT:applyBoundary` 组合进 `sortedCards`：`listCards → applyBlacklist → applyBoundary → compareWorks → orderWithClusters`。边界筛选在有 marker 时生效（[选择]，理由/备选见 §7），严格/宽松枚举仍不预置。硬准入不复制，只在旧发布集合上消费。

**为何闭合**：751 的纯函数用例改指服务端 `tests/unit/dpy/marker.test.js`；756 从真实 view/HTTP 入口验（`dpy-filter.test.js`）：合格补回可见、同日期未补回被隐藏、尺寸未过者根本不在已发布集合。二审核法要求的「生产调用入口 + 时间供货」均有落点。

## R8 按键最新决定（已修）

**改了哪节**：§1 行 759；§2.2 `DPY/REPO`（`latestRequestOf`/`saveMarkerIfLatest`）与「并发新决定的提交/落账协议」；§3 018 行；§6 759。

**改成什么**：`latestRequestOf({artistId,platform})` ＝该键 `dpy_target.computation_id` 最大值（派生自持久事实，不另存「最新」）；提交时先落 computation＋全部 target，运行中即可见；`saveMarkerIfLatest` 在单事务内取最新并调 `shouldApplyComputation`，不通过返回 `false`（`status='superseded'`）；`resume()` 同判据丢弃被新请求取代的 target。

**为何闭合**：§6 759 按 C1{A/P,B/P}、C2{A/P} 的四种态断言——C1 晚完成 A/P 被拒、B/P 仍生效；C2 完成后 A/P 生效；C2 未完成/仅覆盖部分 target；重启后旧 C1 完成同样被拒；不只测 `shouldApplyComputation(1,2)` 返回值。

## 观察处置

- **O1（已消）**：§1 行 755 删除残留符号 `DPY/MK:boundary`；边界值只由 `DPY/REPO:getMarker`/`listMarkers` 供货，边界计算改用具名 `DPY/MK:boundaryOf` 并在 §2.2 有签名与消费方。
- **O2（已消）**：§1 行 754 的 `WW/DCD` 改全路径 `src/web/waterfall/DpyConfirmDialog.vue`；缩写对照行同时登记 `SIM/ADMIT`、`WF/REPO`，并把 `T/U`/`T/I`/`T/E` 改为域根（域子目录随域）。
- **O3（已消）**：756 用例族落独立 `tests/integration/waterfall/dpy-filter.test.js`，676/678/679 落独立 `tests/integration/waterfall/cluster-order.test.js`；§4 明确 `view.test.js`（19732 B）与 `waterfall.spec.js`（19992 B）不在触碰清单，施工前按功能分文件。
- **O4（已消）**：缺口载体唯一化为 `artifacts/B05/evidence/receipts.md` 的「M5 缺口」节（追加、不改写 M1 段）；§2/§5/§6/§8 全文只引用该路径，不再出现不存在的载体或「两目录均已存在」式自报。

## 五项逐条表态（第 2—5 项自证）

1. **功能完整**：30/30 seq 无缺行；交付段均有 §6 断言，执行段缺口逐条有去向与接入条件（§5.1/§5.2）；未把计划用例写成已运行证据。
2. **模块化**：域间只经导出接口与组合根注入（view 只读 `similarity`/`markers`；COMP 只经 `pagesOf`/`accountBoundaryOf`）；无 `extends`；§3 登记全部新状态（监听器集合登记在案，完成去重表为组件实例态）；不新增超限文件，两个接近上限的既有测试文件不触碰。
3. **禁止补丁套补丁**：排序仍只 `compareWorks`（簇是后置块放置）；发布判定仍只 `gates.applySimilarity`；DPY 边界与最新决定各只一处；SSE 仍单条流；未建覆写/旁路/兼容层，也未以夹具冒充生产链。
4. **禁止给不存在的东西加判定**：无手动重跑、拆/合簇、撤销、阈值；`comparePair`/`accountBoundaryOf` 必注入、无缺省、未就位不装配；新增读面（`getLatestCompletedRound`/`listMarkers`/`latestRequestOf`/`recoveryOf`/`pagesOf`）都有声明消费方。
5. **必须留下良好的修改空间**：页级身份、完成身份、最新决定各只一处定义；簇时间与边界时间都不落库（按 `sort-key` 日期派生）；一处改动只牵动本域，同一事实不在两处表示。

REMEDIATION_R2: DONE bytes=54725 lines=453 sha256=13cb77570b35d1fa7540e935e1735e3422be952028bba1de757dd31c12ff4282
