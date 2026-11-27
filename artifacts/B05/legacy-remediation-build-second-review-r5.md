LEGACY_BUILD_SECOND_REVIEW_INCREMENTAL_R5: PASS/0

# 存量整改施工 · 二审增量 r5（截图跨身份ACL修复后重测）

日期：2026-11-17；时区：Asia/Shanghai（UTC+08:00）。范围仅为二审r4唯一阻断R2的环境修复后复测；已闭合的J2／J3／J4／J6不重做。

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四个子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许方案 §3 登记在案的持有者，新逻辑优先纯函数）。**单文件上限 20 KB**，超限只能按功能边界拆分，禁止压缩/生成绕过/调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮结论：R2闭合，CLOSED。** 本会话独占运行原命令，实际取得 **227 passed / 0 failed，退出码0，runner自然退出**。未停止任何进程；没有并发、输出或重试参数。五件spec及fixture/config跑前跑后SHA完全一致。

## 1. 环境输入与跑前状态

本审实读`D:/tmp/envfix-screenshots-acl.md`作为环境处置索引，不以其中的处理计数或结论替代本轮运行证据。另独立读取r4两张受拒文件的ACL，两者仍为`LAPTOP-1D4DKA43\CodexSandboxOffline`所有，但现在均含下列显式授权：

```text
IdentityReference : LAPTOP-1D4DKA43\24964
FileSystemRights  : Modify, Synchronize
AccessControlType : Allow
IsInherited       : False
```

所查路径为：

- `artifacts/B03/screenshots/preview/02-691-后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先）.png`
- `artifacts/B03/screenshots/tag-display/05-41-B05-R3-取表失败不永久等待：可交互、原文如实显示、标签入口可用.png`

19:05:31读取`Win32_Process`，无node Playwright或`src/server/main.js`进程；`Test-Path test-results.locked-20261117`为False。本会话仅启动一轮Playwright，未并行运行其它测试。

19:05:52.784完成跑前指纹及截图元数据记录：截图树1109件；`test-results/.last-run.json`为145 B、mtime为18:57:34.580，仍是r4结果。跑前截图路径/mtime清单放在获准TEMP下`D:/tmp/legacy-second-r5-artifacts-before.json`，用于跑后比较及遇错时区分既有/新建文件；未改截图内容或ACL。

## 2. 原命令与本会话实际输出

命令逐字为：

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

未加`--workers`、`--output`、`--retries`、重复、过滤或其它改变执行集合的参数。子shell沿用前轮本地连接环境：清空HTTP_PROXY／HTTPS_PROXY／ALL_PROXY，NO_PROXY设为`127.0.0.1,localhost`；没有写配置。stdout和stderr合并到`D:/tmp/legacy-second-r5-e2e.txt`，另记录START、EXITCODE、END。

**起止时间：2026-11-17 19:05:53.4563674→19:07:24.3645330（UTC+08:00）。** 原始日志`:1/:11/:249—:251`：

```text
START: 2026-11-17T19:05:53.4563674+08:00
Running 227 tests using 4 workers
  227 passed (1.5m)
EXITCODE=0
END: 2026-11-17T19:07:24.3645330+08:00
```

本审直接解析日志的成功行编号，并同时检查失败标记、汇总与EPERM：

```text
ok=227
unique_ok=227
min_id=1
max_id=227
missing_success_ids=[]
duplicate_success_ids=[]
x=0
not_ok=0
failed_summary_lines=[]
EPERM=0
exit_code=0
```

成功id **1—227无缺号、无重号**；日志无失败汇总，227个成功记录加退出0共同支持0 failed。不是仅检查`not ok=0`，也不是用历史绿轮抵消当前结果。

r4两条失败用例本轮均成功：

```text
  ok 157 [chromium] › tests\e2e\waterfall\preview.spec.js:52:1 › 691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先） (837ms)
  ok 201 [chromium] › tests\e2e\waterfall\tag-display.spec.js:110:1 › 41/B05-R3 取表失败不永久等待：可交互、原文如实显示、标签入口可用 (1.0s)
```

两行分别位于本轮日志`:176`、`:222`；不沿用r4的运行编号来代替用例身份。

**停服情况：未停服、未停止任何进程。** runner自然打印末行、自然退出0；停服pid和停前统计不适用。本轮日志首部webServer pid为32524，本审未对其执行停止命令。19:07:26复查无遗留node Playwright或该webServer进程。这一轮不依赖“停webServer后取绿色末行”的例外。

日志实测指纹：

```text
D:/tmp/legacy-second-r5-e2e.txt
BYTES=39754
SHA256=0dd96979632add974bdc821e57129dc0c4188553d5c6adeef4bc0f9fe5a22d70
```

## 3. test-results与截图产物正常写入

跑后`test-results/`目录mtime为`2026-11-17T19:07:24.3063827+08:00`；`.last-run.json`从跑前145 B重写为45 B，mtime为`19:07:24.307`，内容实读为：

```json
{
  "status": "passed",
  "failedTests": []
}
```

它是本轮在默认输出目录正常写入的结果，没有另设output目录，也没有手工改结果文件。

截图树跑前/跑后均为1109件，本轮没有新增路径，**226件既有截图的mtime在本轮运行窗内更新**。这是实际产物写入数，不替代227条测试成功数；本审没有因此增设“截图数必须等于用例数”的新判据。此前五张受拒截图的跑后字节与新mtime如下：

| 路径（工程根目录下） | 跑后字节 | 本轮新mtime（UTC+08:00） |
|---|---:|---|
| `artifacts/B03/screenshots/preview/01-690-点击封面在软件内部打开大图预览（不离开瀑布流页面）.png` | 53890 | `2026-11-17 19:06:49.726` |
| `artifacts/B03/screenshots/preview/02-691-后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先）.png` | 50116 | `2026-11-17 19:06:50.574` |
| `artifacts/B03/screenshots/tag-display/04-41-B05-R3-迟到译表不改写已选文本：挂起取表→交互边界→释放响应.png` | 27012 | `2026-11-17 19:07:11.550` |
| `artifacts/B03/screenshots/tag-display/05-41-B05-R3-取表失败不永久等待：可交互、原文如实显示、标签入口可用.png` | 25800 | `2026-11-17 19:07:12.604` |
| `artifacts/B03/screenshots/waterfall/22-697-列数单一设置：全档可选、-8-档生效并刷新保持、自动回断点表.png` | 27158 | `2026-11-17 19:07:23.625` |

这些产物由既有auto fixture正常写入；fixture没有被删改、关闭或忽略异常。本轮无EPERM，因此没有“失败文件为既有还是新建”的待判项。`test-results.locked-20261117`跑后再次实测False。

## 4. 五件spec跑前／跑后SHA-256

跑前19:05:52、跑后19:07:51分别实际读取文件计算SHA-256，结果逐件相同：

| spec（`tests/e2e/`下） | B | 跑前 SHA-256 | 跑后 SHA-256 |
|---|---:|---|---|
| `waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` |
| `waterfall/paging.spec.js` | 18955 | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` |
| `dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` |
| `dashboard/results-artist-groups.spec.js` | 10529 | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` |
| `dashboard/results-source-filter.spec.js` | 7386 | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` |

额外核对fixture/config跑前跑后SHA也相同：

```text
tests/e2e/fixtures/proof.js  2686 B
880ef12587bd817e47a0e71c64cb9160c6d7fe895e568426ee4c0c66c11eaf7d

playwright.config.js  2318 B
b8dc06f2e4db4be416f0ef4f55546be7eb0afcb46c8fe8d7605df2f890a025fa
```

所以本轮绿色不是通过修改spec、fixture或配置取得；五件字节也与r4候选一致。

## 5. R2判定、阻断与观察

**R2闭合，CLOSED。** 解除条件所要求的原命令、独占、配置4 worker、保留候选/fixture/断言、本会话227 passed／0 failed均已由上述实际输出满足。default test-results和固定截图路径正常写入，runner自然退出0。判断依据是本轮运行及指纹，不是环境维护报告或作者历史绿色声明。

阻断项：**无**。本轮新增观察项：**无**。没有因历史报告措辞、处理数字或章节顺序另设门槛；既有观察与已闭合代码项不在此轮复判范围。

## 6. 五项逐条表态与写集

1. **功能完整：本增量满足。** 唯一剩余R2已取得本会话实际227 passed／0 failed、成功id完整、退出0；测试集合未删减。该结论只闭合本轮验收出口，不替代45项终局全量复核。
2. **模块化：维持既有通过结论。** 五件spec、fixture与配置均无字节变化，五件仍≤20000 B；本轮未新增跨层依赖、职责、extends或状态持有者，不重做已闭合J4。
3. **禁止补丁套补丁：本轮满足。** 使用原命令、原fixture、默认输出路径，无旁路文件、兼容层或第二套业务实现；未以临时输出回避固定截图。
4. **禁止给不存在的东西加判定、校验：本轮满足。** 只取既有测试及本单明确要求的指纹、产物证据，未新增产品校验、公开面或回退分支。
5. **必须留下良好的修改空间：维持既有通过结论。** 没有新增需同步维护的代码事实、配置或重复实现；只新增本次不可覆盖的审核记录。

本审只新建本报告及获准TEMP下的日志/跑前产物元数据；获准测试按既有路径正常刷新运行产物。未改任何spec、产品码、fixture、配置、ledger、AGENTS、HANDOFF或hooks，未改ACL、未删除目录/文件、未执行Git写操作。

**r2 的 R2 已在本会话闭合；是否进入终局全量二审由主控决定。**
