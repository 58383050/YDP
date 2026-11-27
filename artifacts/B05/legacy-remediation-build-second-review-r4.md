LEGACY_BUILD_SECOND_REVIEW_INCREMENTAL_R4: FAIL/1

# 存量整改施工 · 二审增量 r4（环境处置后独占重测）

日期：2026-11-17；时区：Asia/Shanghai（UTC+08:00）。范围仅为二审r3唯一阻断R2的环境处置后复测；已经闭合的J2／J3／J4／J6不重做。本审没有修改产品、spec、fixture、配置、账本或项目说明。

**结论：R2未闭合，仍计一个运行证据阻断。** 原命令本次能够启动、运行全部227例并写入新的`.last-run.json`；此前三张受拒截图也全部重建成功。但另外两张存量截图发生open EPERM，实际结果为 **225 passed / 2 failed，退出码1**。不是此前同三个文件继续失败，也不是本轮新建的截图失败。

## 1. 复跑命令与本会话实际输出

18:55:44跑前读取`Win32_Process`，无node Playwright或`src/server/main.js`进程；本会话只启动以下一轮Playwright，串行运行，无`--workers`、`--output`、重试、跳过或限幅参数。子shell沿用r3的本地连接环境：清空HTTP_PROXY／HTTPS_PROXY／ALL_PROXY，NO_PROXY设为`127.0.0.1,localhost`；没有写配置。

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

stdout与stderr合并写入本机`%TEMP%`下的`D:/tmp/legacy-second-r4-e2e.txt`，另记录START／EXITCODE／END。实际运行窗：**18:56:03.0257961→18:57:34.6387836**。日志`:1/:11/:292`起原文：

```text
START: 2026-11-17T18:56:03.0257961+08:00
Running 227 tests using 4 workers
  2 failed
    [chromium] › tests\e2e\waterfall\preview.spec.js:52:1 › 691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先） ──
    [chromium] › tests\e2e\waterfall\tag-display.spec.js:110:1 › 41/B05-R3 取表失败不永久等待：可交互、原文如实显示、标签入口可用
  225 passed (1.5m)
EXITCODE=1
END: 2026-11-17T18:57:34.6387836+08:00
```

逐行解析`^\s*ok\s+(\d+)\s+\[`及`^\s*x\s+(\d+)\s+\[`，独立统计：

```text
ok=225
unique_ok=225
x=2
x_ids=[157,200]
not_ok=0
all_unique_ids=227
missing_all_ids=[]
duplicate_all_ids=[]
missing_success_ids=[157,200]
failed_summary=2
exit_code=1
```

全部完成编号1—227无缺重，**成功编号不完整**，缺157、200；不能把“总编号齐全”“not ok=0”写成227成功。日志`:176`、`:223`分别记录这两条x。三个此前失败用例本轮为ok：preview`:42`为id155（日志`:173`），tag-display`:70`为id198（`:219`），waterfall`:341`为id227（`:251`）。

**退出与停服：** runner自然退出码1。没有停止任何进程；停服pid、停前统计均不适用。本轮webServer pid为45116（日志首部及运行中进程命令`node src/server/main.js`相符），本审没有对其执行Stop-Process。18:58:16复查无遗留Playwright或该webServer进程。

原始日志实测：`42698 B / SHA-256 bd475b4ddc430bdb70241ee2bd771493f5c09622a5ad4f38d6e27cae65c2b5e8`。

## 2. 本轮EPERM：两件新命中的存量文件

两个失败均发生在auto fixture `tests/e2e/fixtures/proof.js:51`的`await shot(testInfo, page)`；固定路径由同文件`:25`定义。以下错误首行、所有者及ACE列均来自本审实际日志与`Get-Acl`，不以“疑似并发”代替访问证据。本轮未执行句柄排查，因此不把主控先前对另外四件文件的RmGetList结果扩展到这两件。

### 2.1 preview.spec.js:52，id157

日志`D:/tmp/legacy-second-r4-e2e.txt:256`：

```text
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\preview\02-691-后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先）.png'
```

`Get-Item`实读：56010 B；CreationTime `2026-11-17 07:45:37`；LastWriteTime `2026-11-17 18:25:08`；Attributes `Archive`。创建及最后写入均早于本轮。

命令为`Get-Acl -LiteralPath '<上述完整路径>' | Format-List Owner,AccessToString`，实际所有者与ACE列：

```text
Owner          : LAPTOP-1D4DKA43\CodexSandboxOffline
AccessToString : S-1-5-21-1738696634-4258160572-2624762383-2660549741 Allow  Modify, Synchronize
                 LAPTOP-1D4DKA43\CodexSandboxUsers Allow  Modify, Synchronize
                 S-1-5-21-1998467718-2583141788-780437310-3845736398 Allow  Modify, Synchronize
                 NT AUTHORITY\SYSTEM Allow  FullControl
                 BUILTIN\Administrators Allow  FullControl
                 BUILTIN\Users Allow  ReadAndExecute, Synchronize
                 LAPTOP-1D4DKA43\CodexSandboxOffline Allow  FullControl
                 APPLICATION PACKAGE AUTHORITY\ALL APPLICATION PACKAGES Allow  ReadAndExecute, Synchronize
                 APPLICATION PACKAGE AUTHORITY\所有受限制的应用程序包 Allow  ReadAndExecute, Synchronize
```

**文件身份：相对r3是“新命中的另一文件”，属于本轮前已有的存量文件，不是此前删除的preview/01-690文件，也不是本轮新建失败。**

### 2.2 tag-display.spec.js:110，id200

日志`D:/tmp/legacy-second-r4-e2e.txt:275`：

```text
Error: EPERM: operation not permitted, open 'D:\program files\tools\codeg-YDP\artifacts\B03\screenshots\tag-display\05-41-B05-R3-取表失败不永久等待：可交互、原文如实显示、标签入口可用.png'
```

`Get-Item`实读：25800 B；CreationTime `2026-11-17 04:37:18`；LastWriteTime `2026-11-17 18:25:29`；Attributes `Archive`。创建及最后写入均早于本轮。

同样以`Get-Acl -LiteralPath '<上述完整路径>' | Format-List Owner,AccessToString`实读：

```text
Owner          : LAPTOP-1D4DKA43\CodexSandboxOffline
AccessToString : S-1-5-21-1738696634-4258160572-2624762383-2660549741 Allow  Modify, Synchronize
                 LAPTOP-1D4DKA43\CodexSandboxUsers Allow  Modify, Synchronize
                 S-1-5-21-1998467718-2583141788-780437310-3845736398 Allow  Modify, Synchronize
                 NT AUTHORITY\SYSTEM Allow  FullControl
                 BUILTIN\Administrators Allow  FullControl
                 BUILTIN\Users Allow  ReadAndExecute, Synchronize
                 LAPTOP-1D4DKA43\CodexSandboxOffline Allow  FullControl
                 APPLICATION PACKAGE AUTHORITY\ALL APPLICATION PACKAGES Allow  ReadAndExecute, Synchronize
                 APPLICATION PACKAGE AUTHORITY\所有受限制的应用程序包 Allow  ReadAndExecute, Synchronize
```

**文件身份：相对r3是“新命中的另一文件”，属于本轮前已有的存量文件，不是此前删除的tag-display/04文件，也不是本轮新建失败。**

两件均为沙箱身份所有，ACE如上；运行直接证明open被拒，足以确认当前产物访问仍未全部恢复。本审没有改ACL、没有删除这两件、没有把它们移到其它目录回避失败，也没有由文件所有者单一事实推断全部访问机制。

## 3. 三张原受拒截图与test-results的重建

18:56:02跑前逐件`Test-Path`，三张均为False；`test-results/`在18:55:44为False。跑后实测如下，所有新mtime/CreationTime均在本轮运行窗内，故本轮确已生成这三张截图：

| 完整路径（工程根目录下） | 新mtime（UTC+08:00） | 字节 |
|---|---|---:|
| `artifacts/B03/screenshots/preview/01-690-点击封面在软件内部打开大图预览（不离开瀑布流页面）.png` | `2026-11-17T18:56:58.8317116+08:00` | 55417 |
| `artifacts/B03/screenshots/tag-display/04-41-B05-R3-迟到译表不改写已选文本：挂起取表→交互边界→释放响应.png` | `2026-11-17T18:57:21.1285553+08:00` | 27012 |
| `artifacts/B03/screenshots/waterfall/22-697-列数单一设置：全档可选、-8-档生效并刷新保持、自动回断点表.png` | `2026-11-17T18:57:33.8876990+08:00` | 27575 |

`test-results/` **已重建**：CreationTime `2026-11-17T18:56:06.5699730+08:00`，LastWriteTime `18:57:34.5794190+08:00`。新的`.last-run.json`为145 B，创建`18:57:34.5794190`、写入`18:57:34.5804191`；实读内容：

```json
{
  "status": "failed",
  "failedTests": [
    "9504f6a307321734e5b2-7697e82e8c9eff2ada45",
    "1166bad8e76d10e16bc6-5be9f535ca673ad866e3"
  ]
}
```

因此原`.last-run.json`启动障碍已解除，此前三件截图写入障碍也已解除；当前R2未闭合的直接证据是第2节另外两件，而非把旧错误继续照抄为现状。

## 4. locked残留清理结果

**不可删，目录保留；本审没有绕道新建或改名目录。** 只检查用户明确授权的`D:\program files\tools\codeg-YDP\test-results.locked-20261117`，解析的绝对路径确在本工程；目录内仍只有45 B的`.last-run.json`，其mtime为18:33:38。

最初包含写权限探测及递归清理的命令，被工具执行策略拒绝，返回`rejected: blocked by policy`，没有执行删除。随后仅对指定旧文件使用`FileMode.Open / FileAccess.Write / FileShare.ReadWrite`作无写入字节的权限探测，并捕获异常；实际结果为：

```text
WRITE_PROBE=DENIED
System.UnauthorizedAccessException: 对路径“D:\program files\tools\codeg-YDP\test-results.locked-20261117\.last-run.json”的访问被拒绝。
LOCKED_EXISTS=True
```

因此用户给定的“若能写该文件则删除目录”前提不成立，没有继续尝试删除或变更ACL。这里不是已执行删除后收到操作系统删除错误；删除未执行，写探测则确实被操作系统拒绝。该旧文件`Get-Acl`的Owner/ACE与第2节两件相同：Owner为`LAPTOP-1D4DKA43\CodexSandboxOffline`，普通Users为ReadAndExecute，沙箱相关身份为Modify/FullControl，完整列已实读。旧目录不被本轮Playwright的默认输出路径消费，不另计R2之外的阻断。

## 5. 五件spec跑前／跑后指纹

跑前18:55:44、跑后18:58:16分别实际读取文件计算SHA-256；不是引用r3表格，也不以mtime替代。全部无漂移：

| spec（均在`tests/e2e/`下） | B | 跑前 SHA-256 | 跑后 SHA-256 |
|---|---:|---|---|
| `waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` |
| `waterfall/paging.spec.js` | 18955 | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` |
| `dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` |
| `dashboard/results-artist-groups.spec.js` | 10529 | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` |
| `dashboard/results-source-filter.spec.js` | 7386 | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` |

额外核对fixture/config跑前跑后也一致：

```text
tests/e2e/fixtures/proof.js
880ef12587bd817e47a0e71c64cb9160c6d7fe895e568426ee4c0c66c11eaf7d
playwright.config.js
b8dc06f2e4db4be416f0ef4f55546be7eb0afcb46c8fe8d7605df2f890a025fa
```

## 6. R2判定及解除条件

**R2未闭合，OPEN；阻断数1。** 唯一依据为本会话实际原命令输出225 passed／2 failed、退出1；不将历史绿轮、此前三件已重建或`.last-run.json`已可写替代227 passed／0 failed。

触发输入是当前候选、4 worker、全部auto fixture和本单原命令；直接位置为`proof.js:25/:51`以及第2节两条失败用例/日志。违反的是最高要求第1项的完整运行证据出口，不据此推断产品功能或等待整改回归。

解除条件仍为：在有环境处置授权的会话恢复第2节两件固定截图的正常访问后，保持当前spec、fixture、配置和断言，独占运行原命令，在本会话实际取得227个成功id无缺重、零x/failed、`227 passed`、退出0。不能跳过截图、加retries、改输出约定或忽略EPERM。本单没有授权删除这两件或调整ACL，故本审只取证并报告，不扩写集。

## 7. 观察项及为何不阻断

| 编号 | 现象／证据 | 为何不另阻断 |
|---|---|---|
| O-1 | locked目录仍在；无字节写入的写权限探测实际拒绝，清理命令也被工具策略拒绝 | 本单明确允许删不掉时如实记不可删；新test-results已创建并成功写结果，旧隔离目录不参与本轮运行。不是第二个功能缺漏，也没有为它另建旁路。 |

两件当前EPERM列在R2，不降级为观察。日志中的NO_COLOR警告和NativeCommandError包装不是额外失败，用例实际失败以x、异常栈及汇总为准。

## 8. 五项逐条表态

1. **功能完整：本轮出口未满足。** 全部227个完成编号齐全，但成功仅225；R2未取得所需0 failed，不能PASS。既闭合的代码项不因本次产物权限失败重新判为代码缺陷。
2. **模块化：维持既有通过结论。** 五件spec及fixture/config字节未变，未新增依赖、职责、extends或状态持有者；五件均≤20000 B。本轮不重做已闭合J4。
3. **禁止补丁套补丁：满足本轮边界。** 原命令原fixture运行，未修改等待逻辑、另建补丁文件、旁路或兼容层；新test-results由测试自行创建。
4. **禁止给不存在的东西加判定、校验：满足本轮边界。** 只验证本单实际失败路径和既有验收断言，没有新增产品校验或公开面。
5. **必须留下良好的修改空间：维持既有通过结论。** 未引入重复业务实现、第二套测试规则或配置事实；本报告记录本次实际结果，不改变既有证据与判据。

本审仅新建本报告、TEMP运行日志，并执行获准测试及指定残留的无字节写入权限探测；未改源码/配置/账本/项目说明/hooks，未执行Git写操作，未删除任何文件。未宣布整链收口。
