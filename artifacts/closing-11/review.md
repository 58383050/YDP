# CLOSING-11 独立二审 r1

B05 · seq 654 · 全量核对四项整改及其直接消费方、`dist/web`。

## 候选与验证范围

工作树基线为 `024798abdadb619a1b3a8edb1c76d019960018ff`，审核现有未提交源码和测试以及本地 `dist/web`。候选变更清单为 25 个源码/测试文件，按相对路径排序后逐文件 SHA-256 汇总指纹 `8f9af18fe9d68e4700c533604339cbd2cf44907b8ac33a26e07ef32441c9c470`。派单头机检返回 `OK artifacts/closing-11/dispatch-review.md (11 lines)`。seq 654 的原件 GM-081 要求手动改变勾选范围后回到瀑布流顶部。本轮四项以派单与后发用户要求为准，同时复验该原件义务及其 669、835 等直接消费面。

## 已完成门禁与构建复验

| 命令 | 独立结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0。2,664 项 / 2,663 通过 / 0 失败 / 1 跳过 / 0 取消，488.602 秒。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，文件 102、G 536、非 G 572、`zip_compared=true`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，109 已实现 / 33 待依赖 / 2 不涉及 / 9 未实现。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1887` |
| `Get-ChildItem src,tests -Recurse -File`，以钩子所列后缀检查 `Length -gt 20000` | `CODE_COUNT=0 CHECKED=1390`，最大文件 `src/server/identity/repository.js` 为 19,957 B。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests` | 退出 0，无差异警告。 |
| `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing11-r1-build` | 退出 0，755 模块，23.44 秒。独立产物与 `dist/web` 的 HTML、JS、CSS 均逐字节 SHA-256 一致。 |

当前构建指纹（SHA-256）：

- `index.html` `014e00081067b74c6d1678dff16b85532ceb06e2bad1cca49bd9e4466310bc97`
- `assets/index-LwHPy7jG.js` `91519adf62f19eb15fb82df2218a71c2a63b4c20be009e706aadc495c0805a22`
- `assets/index-BhMFYnwa.css` `31b1524cd41f0c4b72356dd78338576f25376b2cbf630d14fb5913a86d77536e`

Chrome 使用指定 `dist/web`，截图指向临时目录。执行 `node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --workers=2 --output=D:/tmp/r275-closing11-r1-browser --reporter=line 654-closing-7-ux 262-source-ports 835-identify-search 669-search-sort 1098-pixiv-home-login 654-selection-rebuild-top`，**31 通过，0 失败，44.9 秒**。独立截图包括三张端口账号卡及画师侧栏的排序、本地命中和显式提交，位于 `D:/tmp/r275-closing11-r1-browser` 与 `D:/tmp/r275-closing11-r1-browser-screenshots`。

## F-01 · 名称排序与 Windows Shell 不一致

**类别**为 `REVIEW.md` §1.1，派单第 3 项。排序入口 `src/web/artist-panel/ArtistPanel.vue:168` → `src/web/artist-panel/panel-model.js:98` → `:66`、`:80`、`:93`，使用按文种分组的浏览器 `Intl.Collator`。在 Windows 10 build 19045（zh-CN）建立七个同级临时目录，对其调用文件系统 Shell 对象的 `IShellFolder::CompareIDs(0, ...)`。对同名画师，用真实临时图库扫描后打开 Chrome 中的候选侧栏。实际显示与 Windows 按名称排序如下。相同的原生顺序也由 `StrCmpLogicalW` 确认。[Microsoft Learn · IShellFolder::CompareIDs](https://learn.microsoft.com/en-us/windows/win32/api/shobjidl_core/nf-shobjidl_core-ishellfolder-compareids)

```text
Windows Shell  artist 2 | artist_2 | artist002 | artist02 | artist2 | artist-2 | artist10
Chrome         artist 2 | artist_2 | artist-2 | artist002 | artist02 | artist2 | artist10
```

给定的数字、英文、假名、中文拼音混排样例已对齐。`artist-2` 在候选中排到数字组前，三个不同长度的数字串由 `Intl.Collator` 判为同序。以下命令可在 PowerShell 中复验。用 Windows 顺序作为 JS 输入，消除种子插入顺序的差异。截图位于 `D:/tmp/r275-closing11-r1-ad-hoc-sort.png`。

```powershell
@'
import ctypes, functools
names = ["artist 2","artist_2","artist002","artist02","artist2","artist-2","artist10"]
compare = ctypes.WinDLL("shlwapi").StrCmpLogicalW
compare.argtypes = [ctypes.c_wchar_p] * 2
print(" | ".join(sorted(names, key=functools.cmp_to_key(compare))))
'@ | python -

@'
import { buildEntries } from './src/web/artist-panel/panel-model.js';
const names = ['artist 2','artist_2','artist002','artist02','artist2','artist-2','artist10'];
const rows = names.map((name, artistId) => ({ name, artistId }));
console.log(buildEntries(rows, [], 'search', 'name').map(({ name }) => name).join(' | '));
'@ | node --input-type=module -
```

既有 `654-filename-sort.test.mjs:5` 与 `669-search-sort.spec.js:64` 覆盖数字大小和文种顺序。整改验收需在同一排序入口增加 Windows 原生对照，含连字符和前导零。文件夹修改时间并列也调用同一比较器。

## F-02 · 画师名以 `-数字` 结尾时，合法本地作品被误判为未命中

**类别**为 `REVIEW.md` §1.1、§1.2，派单第 4 项及既有下载命名和图库扫描直接接缝。本工程可生成 `555 p0 artist-2.jpg`（`src/server/download/naming.js:15`），但 `src/server/library/naming.js:131` 把标准名 `artist-2` 的末尾 `-2` 当作去重标记。扫描在 `src/server/library/scanner.js:43` 把解析后 `artist` 与实际目录 `artist-2` 比较，拒绝建文件索引。随后 `src/server/artist-panel/query.js:95` → `src/server/library/repository.js:115` 查不到该作品，`src/web/misc-search/artist-search.js:163` 在显式提交后请求远端。影响已按约定命名并完成扫描的本地文件。

用 `tests/e2e/fixtures/waterfall-env.js` 启动临时真库、候选静态产物及真实图库路由，把 `artist-2/555 p0 artist-2.jpg` 和 `regular/556 p0 regular.jpg` 放入临时图库。POST `/api/library/rescan` 后，在 Chrome 同一输入框分别输入两作品号，最后在 `pid555` 按回车。远端仅连测试假 Pixiv。实际输出如下。截图位于 `D:/tmp/r275-closing11-r1-ad-hoc-local-miss.png`。

```text
SCAN added=["artist-2","regular"] unattributed=["artist-2/555 p0 artist-2.jpg"]
SCAN updated=["regular/556 p0 regular.jpg"]
LOOKUP_556=["regular"] REMOTE=0
LOOKUP_555=[] REMOTE=0
ON_DISK=true REMOTE=[{"text":"pid555"}] OUTCOME=ok
```

整改验收需区分现行文法下真实画师名末尾的 `-数字` 与真实去重后缀。实测 `downloadFileName` 生成的 `555 p0 artist-2.jpg` 和 `D_888 artist-2.jpg` 均被 `parseImageName` 读作画师 `artist`。修复应落在图库的匹配职责，同一文件索引继续作为侧栏读源。seq 575 / 585 已规定扫描时机，本条反例在已扫描的库上出现。

另用 `tests/e2e/fixtures/main-server.js:startMainServer` 在临时根启动真实组合根，使用 `sharp` 生成有效 JPEG，并用 `downloadFileName` 生成 P/D 文件名。`POST /api/library/rescan` 将 `artist-2/555 p0 artist-2.jpg` 和 `artist-2/D_888 artist-2.jpg` 都列为 `unattributed`。`GET /api/artist-panel?q=pid556` 返回 HTTP 200 和画师 `regular`，`q=pid555` 和 `q=did888` 均为 HTTP 200、`artists: []`。

## F-03 · 标题栏首次账号读取失败后，端口卡内无法恢复登录

**类别**为 `REVIEW.md` §1.2、§1.5，派单第 2 项及卡片展开交互的直接回归。`src/web/dashboard/PortCard.vue:20` 的账号组件跟随整张卡常驻。`src/web/dashboard/PortAccount.vue:21` 只在挂载时读取账号，`:32` 至 `:33` 只在读取成功时设置 `loaded`。首次请求失败时，`:41` 显示错误，`:7` 仍显示「正在读取端口账号」，`:8` 一直禁用登录。旧布局随端口详情折叠销毁账号组件，再展开会重新读取。新布局由 `PortCard.vue:90` 只切换详情，端口卡内失去了这条恢复路径。

用真实 Chrome 加载 `dist/web`。对 7911 的首个账号 GET 返回 HTTP 503，后续同路径 GET 返回 HTTP 200 和 `null`。首次故障后两次展开，中间折叠一次，卡内仍累计只有 1 次 GET，登录禁用，且同时显示读取中和失败。刷新页面后发出第 2 次 GET，显示「尚未登录」，登录按钮恢复可操作。截图位于 `D:/tmp/r275-closing11-r1-account-read-failure.png`。该行为由十张卡共用的账号组件产生。整改验收需覆盖首读失败后能在该卡内重新获取状态并恢复操作。

## 四项核对与直接回归

| 核对项 | 独立结果 |
| --- | --- |
| 7911 登录超时 | `PortAccount.vue:46` → `api.js:54` 只轮询服务端状态。`login.js:138` 对端口 Pixiv 使用 15 秒正文读取预算，`:159` 发生传输超时才在原口重试一次。`pixiv-session.js:22` 返回传输失败，`:27` 至 `:31` 仍核对登录首页的主体。用 `fakePixiv` 延迟 5.4 秒、`fakeProxyLine` 提供实际本地转发，以真实 `httpGet` 的 `{kind:'port'}` 调用 `verifyPixivSession`。默认预算约 5,009 ms 返回 `timeout`，15 秒预算约 5,431 ms 返回 `ok:true`、UID `777`。`654-port-login-timeout.test.mjs:7` 另外让首次探测在 100 ms 超时，之后验证同一个 7911 流程第二次探测成功并能读出绑定。 |
| 标题右侧账号栏 | `PortCard.vue:10` 将账号组件放在标题与状态之间，`PortAccount.vue:3` 显示邮箱或 UID，随后显示名称、登录／重新登录、退出。`platform/routes.js:40` 至 `:47` 按端口读取和写入。Chrome 对十张折叠卡执行登录、重新登录及退出，断言请求逐一归到原口并保持折叠。另用无邮箱响应确认可见 UID `9001`、名称和两个按钮。点击标题时展开，点击状态徽章时收起。1366、1024、800、600、425 像素宽视口中，长邮箱场景两个操作按钮的中心都能命中。较窄时账号信息在标题右侧网格内换行或省略。首次读取失败的恢复回归见 F-03。 |
| 文件名排序 | Chrome 及单测通过指定混排样例。Windows 同机文件夹实际比较的差异见 F-01。目录真实时间倒序用例通过。 |
| 本地作品检查 | `654-closing-7-ux.spec.js:56` 验证按钮移除、P/Y/D 作品号输入后实时命中本地画师、同号 Pixiv UID 命中不同账号、作品跨站避免串号、未命中后点击或回车发起对应站点检索。`835-identify-search.spec.js` 的 6 例覆盖空库添加、手工关联与识别。`654-selection-rebuild-top.spec.js` 验证 GM-081 回顶以及 GM-224 名称筛选保持原瀑布流范围。文件名合法但索引遗漏的反例见 F-02。 |

定向命令 `node --test --test-concurrency=1 tests/integration/platform/654-port-login-timeout.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/unit/web/654-filename-sort.test.mjs` 独立跑出 **3 通过，0 失败**。登录取证使用临时 SQLite、假站点和隔离代理。实机 7911 线路、真实站点及真实账号的连续登录表现未验证。

另用 `startPlatformEnv` 和 `fakeProxyLine` 对持续超时分支独立取证。对两个探测都缩短测试传输时限，观测到浏览器启动 1 次、请求预算参数为 `[[7911,15000],[7911,15000]]`、终态 `failed / timeout`、账户接口返回 `null`。这条检查验证重试次数和失败收口，实际 15 秒预算的取证见上表的真实延迟测试。

## 最高要求对照

1. **功能完整**。F-01、F-02 和 F-03 均有 Windows 或 Chrome 的运行反例。seq 654 的原件义务另有已通过用例支撑。
2. **模块化**。本轮新增跨域调用是组合根注入 `library.repo.artistIdsForWork`，消费方只读返回的 ID 集合。账号组件经 HTTP 包装读取端口会话，登录重试状态处于已有 `@state-holder login-flows` 下的单会话闭包。核查改动文件的导出面与调用方，未发现新增继承、深引用内部字段或未登记的可变持有者，体积检查通过。
3. **禁止补丁套补丁**。登录核验仍走唯一的 Pixiv 会话核验函数。作品 ID 沿用共享前缀解析，图库读法沿用现行文件名解析。核查两条主链与直接调用方，未见额外覆盖链。
4. **禁止给不存在的东西加判定、校验**。`artistIdsForWork` 有生产查询调用，`requestPortAccount` 有 `PortAccount.vue` 消费。移除按钮后 `focusSearch` 仍有空状态入口经 `PanelList.vue:54` 消费。真实超时与本地未命中分支均已运行。
5. **必须留下良好的修改空间**。排序调用点统一在 `panel-model.js:93`，命名冲突落在同一个图库解析接缝。两处问题各有明确修复范围。

## 结论

独立门禁通过。三个阻断分别涉及 Windows 文件名次序、合法本地作品命中、端口账号首读失败后的恢复。工作树交付只写本报告，未提交。

CLOSING11_AUDIT_R1: FAIL
