# B02 seq 1098 平台独立自动建联 · 独立增量复审 r2

## 1. 范围与候选指纹

仅复核 r1 F-01、整改 Diff、直接消费者及联动回归。以整改终态重算候选指纹。独立日志、运行回执和临时数据均位于 `D:/tmp/r275-source-independent-audit-r2`。

审核基线为 `source-independent-review.md`，基线候选 `FILE=1582 BYTES=122692 SHA=dc9dc815e5be3debd678b63ec973f1452ee554cc32cc060194db3d9a5df0ceea`。独立重算工作树与 `D:/tmp/r275-source-independent-audit-r2/candidate`，均为 `FILE=1583 BYTES=122784 SHA=a61b80bde1e9d342fbc8130ec32d22601f04c9697f2e3aa2117bf57998310765`，与 `source-independent-rem-r1.md` 一致。`BYTES` 表示指纹清单长度。另按逐路径完整 SHA-256 比较，工作树与隔离副本差异 0，r1 到 r2 变化为 6 处。

| 本轮生产 Diff | 本轮验证 Diff |
| --- | --- |
| `identity/identity-events.js`、`identity/repository.js`、`identity/startup-discovery.js`、`wiring/startup-identity.js` | 新增 `1098-startup-artist-lifetime.test.mjs`，修改 `_startup-source-discovery-fixture.mjs` |

派单检查 `OK (11 lines)`。隔离目录保留批处理启动脚本、包入口、工作区配置和测试读取的账目及比较向量。`启动R275.bat` 与工作树逐字节同一 SHA-256 `395675b16bfa881e511367748f2e3605c3405a3f1a2fd4d4f3142e09c446bc77`。

## 2. F-01 与三个竞态窗口

**F-01 根因闭合（REVIEW.md §1.1、§1.5）。** 适用 GM-065 的新收录生命周期、GM-003／074 的强弱证据边界，以及用户裁定「每个平台各自根据强证据建联」。独立红态副本以 r1 审核的四个生产文件取代 r2 Diff，保留同一回归用例、夹具和其余候选。执行 `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-artist-lifetime.test.mjs`，0 通过、3 失败，退出 1。r2 定向复跑的相同三条全通过。

| 真实重扫窗口 | r1 红态实际结果 | r2 绿态实际结果 |
| --- | --- | --- |
| P61 首次 503 进入退避。两次 `POST /api/library/rescan` 删除旧画师并以同 ID 新建 fresh，随后经 `POST /api/accounts` 人工绑定 fresh 的 Y | 重新请求 P61，通知详情 HTTP 200 报 `artistName=fresh, accountUid=610, works=[61]`，发布身份变更 | 旧链仅首发 P61，候选、通知及身份变更均为空。另一次新发现请求 P62，fresh 新增 P620，并保留人工 Y711。用例 L55。 |
| 旧 P61 请求在途。fresh 复用旧 ID 及 P61，释放旧响应 | 接着请求旧 P62，fresh 的通知详情出现 P610，证据为 61、62 | 只请求 P61，绑定、抓取范围、待审与变更事件均为空。用例 L85。 |
| 旧 Y71 作品响应在途。fresh 复用旧 ID 及 Y71，释放旧响应 | 接着请求 `/artist.json?name=author_y`，产生 `binding_auto` 和身份发布 | 仅有 `/post.json`，无作者后续请求、自动绑定、抓取范围、待审或身份发布。用例 L117。 |

三例都操作真实临时目录、扫描路由、SQLite ID 复用及通知汇总／详情路由。相同 PID 的两例证明生命周期检查能区分新旧画师，即使当前图库作品号相同。证据在 `red-control.tap` 与 `targeted.tap`。

事务调用路径为 `library/routes.js` 的重扫 → `library/scanner.js:126` → `library/removal.js:29` → `identity/repository.js:285–286`。删除及 `artist_removed` 一同提交。事件查询以最近删除序号界定生命周期。仓储在采样时返回该序号，已删除画师返回 `null`。发现流程把原值保留到退避队列（`startup-discovery.js:80–94,115–120`），每次网络返回后丢弃已更换生命周期的采样（L103–108）。随后缓存读取、`reconcile` 进入事务及写入均同步（L65–75、L110–116）。有效采样到提交之间的最后一次检查之后不存在可交错重扫的异步等待点。

## 3. 直接消费者与持续联动

- **查询与提交边界。** `startup-identity.js:23–55` 在 P 授权等待后、元数据查询入口、实际端口获授后和回包后使用同一生命周期检查。失效的查询返回既有取消结果。端口池经 `port-pool.js:331–362` 归还已获端口，取消结果不会进入线路故障换口。Y/D 在 `input-resolve.js:203–255` 的作品查询和作者查证均调用该元数据入口。过期响应在作者查证前被截断，若已获得一组结果仍以 `startup-discovery.js:107` 判断能否仲裁。
- **接口与通知。** `identity-events.js:24–26` 的删除边界由现有解绑历史查询（L37–43）及仓储读取（`repository.js:33,66–68`）共同消费。事件查询职责为身份事件读写和解释，移走身份事件即使移除记录、解绑保护及边界查询全部失效。边界底层函数由仓储解构保留在内部，唯一新增的仓储方法 `getArtistLifetime` 供启动采样和检查调用。应用正常入口 `main.js:427–431` 注入 `publishIdentity`。`notification-domain.js:41,58` 继续从仓储事实组装通知及详情，`notifications/routes.js:85` 和 `stream-wiring.js:39` 使用现有契约。
- **同画师持续处理。** 定向 `1098-startup-independent-platforms.test.mjs:29` 的 #715 通过，P 两作品首次 503；退避时 Y 已绑定、原同 UID 候选已转正、启动任务已运行。恢复后 P 两件作品各重试一次，增加 P 绑定。画师从待识别变为已确认不会改变删除边界。P 内歧义、Y 共有作品／UID 已人工占用、已有人工作者、本平台解绑、旧全画师解绑格式均通过。
- **已有人工决定。** 沿用 r1 独立用例，在 r2 临时副本运行 `node --test --test-concurrency=1 --test-reporter=tap ../manual-protection.test.mjs`。3 通过、0 失败、退出 0，实测 `P=denied Y=auto pending=0`、账号行复用后的 `P=pending Y=auto` 与历史无平台型 `P=pending Y=pending`。
- **定向入口。** `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-*.test.mjs tests/integration/identity/binding.test.js tests/integration/crawl/1098-catalog-start.test.mjs` 为 47 通过、0 失败、0 跳过。

Chrome 另外执行既有 `1098-live-candidate-notice.spec.js:5`，1 通过、退出 0。临时 Playwright 配置采用同一系统 Chrome 和该用例自启动的应用夹具。实测相似项重连读取挂起时，身份事件仍使通知显示 A04 候选 #42。浏览器用例注入 SSE 事件与通知响应，真实 F-01 通知数据与事件写入另由第 2 节回环覆盖。日志 `notice-direct.tap`。仓库默认配置运行也通过同一测试，附带测试服务经已核对的本机进程应用退出接口收尾，HTTP 200，命令退出 0，见 `notice-e2e.tap` 和退出回执。

## 4. 单画师浏览器与同候选 916 位证据

独立正常入口使用同版本 `src/server/main.js`，应用以临时 SQLite、扫描目录和回环上游启动。候选与清单哈希分别为第 1 节指纹与 `fefdd5f6b566783a943a5bc5b458eed94f06952c66e64b2fac9bb1fca45c61ad`。单画师阶段写出的 `single-pass.json` 携带两值，916 位阶段在启动时校验。

从隔离候选依次执行。构建产物来自同候选普通 Vite 构建，位于 `D:/tmp/r275-source-independent-audit-r2/web`。

```powershell
$env:CLOSING24_CANDIDATE = 'a61b80bde1e9d342fbc8130ec32d22601f04c9697f2e3aa2117bf57998310765'
node artifacts/closing-24/evidence/source-independent-harness/prove-cohort.mjs single D:/tmp/r275-closing24-cohort-916.json D:/tmp/r275-source-independent-audit-r2
node artifacts/closing-24/evidence/source-independent-harness/prove-cohort.mjs full D:/tmp/r275-closing24-cohort-916.json D:/tmp/r275-source-independent-audit-r2
```

**单画师 `COHORT_SINGLE: PASS`，退出 0。** P 两条 503 暂挂期间，SQLite 观察到 Y 已关联、抓取范围与任务各 1 条，随后才恢复 P。终态 P 和 Y 各 1 个自动绑定、1 条 `full_history/done`。3 个静态封面就绪，2 个已发布，动态或证据不足误收 0，回环越界与未定义路径均为 0。独立只读 SQLite 复核通过。启动实例的 525 个源码文件逐路径完整 SHA-256 差异为 0。日志 `single.tap`。

系统 Chrome 实际选中画师、加载封面、打开并解码预览，控制台及页面异常 0。三张实测截图已经查看，见 [画师侧栏](D:/tmp/r275-source-independent-audit-r2/candidate/artifacts/closing-24/evidence/source-independent-harness/prove-it-screenshots/single-01-artist.png)、[瀑布流封面](D:/tmp/r275-source-independent-audit-r2/candidate/artifacts/closing-24/evidence/source-independent-harness/prove-it-screenshots/single-02-cover.png)及[预览](D:/tmp/r275-source-independent-audit-r2/candidate/artifacts/closing-24/evidence/source-independent-harness/prove-it-screenshots/single-03-preview.png)。上游身份、登录、作品内容与图像字节是合成回环数据。证据针对应用本地行为与授权清单的工作负载。

**916 位 `COHORT_FULL: PASS`，退出 0。** 24351 条解析记录，3045 个独立详情键。881 位共自动关联 1166 个平台账号（P 815／Y 331／D 20），其中 277 位为多平台。实际目录请求 1166 次，抓取范围 881，`full_history/done` 881。35 位无可解析记录者保持待识别，候选和任务均为 0。同平台 P 歧义者保留 2 条 P 待审，Y 自动绑定。1200 个合成站点作品中 795 个静态封面就绪，405 个动态或证据不足的作品排除。应用回环越界、未定义路径、动态误收均为 0。任务结束取样发布数为 0，进程退出后只读复验见 116 个已发布作品，均符合夹具静态准入。两阶段启动源码各 525 文件，与同一候选逐路径完整 SHA-256 比较均差异 0。日志 `cohort.tap`、`audit-sql.log`、`stage-source-match.log`。单画师 `platform-facts.jsonl` 实测 Y 补捞 6 条、P 补捞 1 条。

## 5. 全仓门禁

| 独立命令 | 证据 |
| --- | --- |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、G 536、nonG 572，退出 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，75 行，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1992`，退出 0。 |
| `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/r275-source-independent-audit-r2/contract.json` | `modules=481 seq=274/1 missing=0 state=28`，退出 0。 |
| `Get-ChildItem src,tests -Recurse -File`，筛选钩子后缀及 `Length -gt 20000` | `CODE_COUNT=0`，最大 19926 B，`main.js` 19921 B。 |
| `node node_modules/vite/bin/vite.js build` | 正常入口生成 `dist/web/index.html` 和资源文件，761 模块；日志 `vite-normal-build.tap`。 |

全仓首轮独立隔离未在 Node 测试前准备 `dist/web`，且一次 Vite 相对输出目录设到了临时副本的 `src/web`，造成 Chrome 超时和部分 Vue 源码读取失败。已从候选修复隔离副本，重算指纹一致，改用默认构建入口和完整运行依赖。首轮日志 `full-node.tap` 用于记录审核环境问题。第二轮 `full-node-prepared.tap` 曾在 `tests/integration/account-health/sse.test.js:12` 见单次 `fetch failed`，同副本原命令定向复跑 3/3 通过。

最终在 `D:/tmp/r275-source-independent-audit-r2/gate`，以完整复制的 `启动R275.bat`、默认构建的 `dist/web` 和同仓 R275 验收留档运行 `node --test --test-concurrency=1 --test-reporter=tap`。**2736 项，2735 通过、0 失败、1 环境跳过，退出 0。** 独立 TAP 为 `full-node-final.tap`，退出回执为 `full-node-final.exit`。前一轮 SSE 用例最终通过。Windows 批处理真实入口用例通过，读原图期间首页及静态模块均返回 HTTP 200。跳过项为既有 r5 B1 监听环境测试，全部候选口被占用时无法构造该条件。最终复算全仓测试副本与工作树，均为第 1 节指纹。

## 6. 五项判据与结论

| 项目最高要求 | 增量核对 |
| --- | --- |
| 1. 功能完整 | §2 三个真实重扫窗口全部红转绿，§3 既有保护及 #715 通过，§4 同候选单画师和 916 位独立验证通过，对应 seq 1098。全仓结果见 §5。 |
| 2. 模块化 | 事件模块的写入、历史读取和生命周期边界同属身份事件。仓储只负责组合画师存在性与事件查询。移走启动发现，采样、重试队列和保真检查均失去消费方。接线层注入查询、端口与发布函数。Diff 只有导出函数和回调依赖，未新增 `extends`。新增模块级值是冻结常量，令牌和批次状态在函数调用内。修改文件和全仓代码的 20 KB 机检通过。 |
| 3. 单一权威实现 | `artistRemovalBoundary` 同时服务解绑历史和启动生命周期，删除事实仍在扫描移除事务中写入。候选、绑定、抓取范围及通知沿既有实现。 |
| 4. 实际调用面 | 新调用面由真实启动发现消费。生命周期判断对应真实授权、网络查询、端口排队和重试等待点。同步仲裁内已移除重复的画师存在性检查。 |
| 5. 修改空间 | 删除边界由事件查询定义，采样携带同一值，网络接线与提交检查消费同一个闭包。扫描、人工决定和通知接口继续各由其既有职责承接。 |

**复审结论 PASS。** 关闭 F-01，增量范围内 0 个阻断。五项判据与全部运行门禁成立。

SOURCE_INDEPENDENT_AUDIT_R2: PASS
