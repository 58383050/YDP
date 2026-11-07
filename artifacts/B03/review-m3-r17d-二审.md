结论：FAIL

# B03 / M3 r17d 独立二审

本报告只绑定 `artifacts/B03/candidates/m03-plan.32228096.md` 的当前字节。阻断 1：SR-M3-R17D-B01，`src/server/artist-panel/query.js:72` 的 `counts.shown` 无结果读者，违反第4项。一审的 PASS 没有作为本席通过依据。本席自行建镜像、抽块、计算、运行和扫描；没有创建子代理，没有参与修复。

## 0. 阻断 SR-M3-R17D-B01

**文件：`src/server/artist-panel/query.js:72`（候选 :1545）。现象：公开返回 `counts.shown = artists.length`，全语料没有读取或解构该键的消费者。违反第4项“无调用方的公开面”。**

调用链为 query→artist-panel/routes :15→http sendJson；前端 main.js :28 仅提取 artists/accounts，未读 counts。两个读取 counts 的测试均仅读取 total（schema-negative.test :74/:93）。全文 `shown` 在产品/测试语料中只出现在定义；没有动态遍历 counts 的消费路径。JSON 序列化出站不是结果读者，与本轮已删 health.lastVerdict 的判断口径相同。

该键确为 HEAD 基线 query.js:35 已有，本席未将其错写成 r17 新增；但候选包含此文件完整字节且要求全35文件逐键审核，原有字节不自动豁免最高要求。已授权保留的 selected/formerNames/platformNames、既有 hideButton 债均按派单单独登记，未发现 counts.shown 的同类保留裁定或当前接收登记。不能借 seq510 的已选交集计数推出一个“当前展示总数”字段必须返回；seq510 原件还明确两者不得混同。

**必需整改：在既有 query 返回职责内收窄无读者的 counts.shown，保留有当前测试读取的 counts.total；不得添加假消费者保面。** 若主控认为有另行有效保留裁定，应提供具体裁定原文及实际接收范围再复审，本席不自行替它补造裁定。未执行整改。

可复现命令（PowerShell，工作目录为工程根）：

```powershell
node D:/tmp/b03r17d-sr-01-evidence/scan.cjs
node D:/tmp/b03r17d-sr-01-evidence/counts-proof.cjs
```

第二条 exit 0；末段原文：

```text
MODULES=76
RETURN src/server/artist-panel/query.js:72 return { artists, counts: { total: rows.length, shown: artists.length } };
SHOWN_MEMBER_OR_DESTRUCTURE_READS=0
COUNTS_READS=[{"file":"tests/integration/identity/schema-negative.test.js","line":74,"key":"counts","text":"filtered.counts"},{"file":"tests/integration/identity/schema-negative.test.js","line":93,"key":"counts","text":"panel.counts"}]
CLIENT src/web/main.js:28 this.accounts = panel.artists.flatMap((row) => row.accounts);
ALL_SHOWN_IDENTIFIER_OR_STRING_OCCURRENCES:
src/server/artist-panel/query.js:72 return { artists, counts: { total: rows.length, shown: artists.length } };
```

补充独立检索：镜像内 `rg -n '\bshown\b' src tests` 只输出 query.js:72 定义。没有把 grep 零读取独自当成证明：已同时核 AST 的 member/destructure、所有 counts 读取和实际前端接线。

## 1. 绑定、只读边界与镜像

- 候选 SHA256：`32228096973d9490c88e24335bbc2a28897ba4ffd8155b368ecbb4acf98593bd`；351795 B；BOM 无、CR 0；`split('\n').length = 5667`（包括末尾空元素）。候选层 `m03-plan.*` 只有 1 个文件。
- 开工 `git status --porcelain -- src tests`：stdout 为空，exit 0。
- 新镜像：`D:/tmp/b03r17d-sr-01`；从本仓 `git ls-files -z` 复制 459 个跟踪文件，显式排除 `dist/`（跟踪清单内该目录文件为 0）；随后按候选 §4 覆盖 35 个路径。`node_modules` 为指向仓库依赖目录的 junction，构建只在镜像生成。未读取旧工程、旧 tag、旧补丁链或他人的审核镜像。
- 取块从围栏开栏后的第一个字节至闭栏前，保留结尾 LF；35 块均无 BOM、无 CR。
- 独立证据与自写脚本：`D:/tmp/b03r17d-sr-01-evidence/` 下 `manifest.json`、`run.cjs`、四个 `.log/.json`、`scan.cjs/scan.json`、`refs.cjs/refs.json/refs-printed.txt`、`rules.json`、`seq-map.json`。这些均不在仓库。

## 2. 三向字节核验

§3 表 35 行、§4 块 35、镜像文件 35；字节与 SHA256 同时 35/35 全等；总计 **195749 B**；表外块 0、缺块 0。下面哈希均为本席实算的镜像哈希，已与表格及抽块分别比较。

| 文件 | 字节 | SHA256（三方一致） |
|---|---|---|
| src/server/account-health/faults.js | 4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 |
| src/server/account-health/human-actions.js | 5678 | 87d728e37886d927548e69575950a8406efac6f2f859367c8a02e91733c44b14 |
| src/server/account-health/probe-plan.js | 4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 |
| src/server/account-health/probe-runner.js | 6665 | 2e7d6e9a29549a5b4e5939e4c23120fb7a68d5f2e1091b5e0c2ba6a7e21d7d17 |
| src/server/account-health/probe-verdict.js | 2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 |
| src/server/account-health/repository.js | 6658 | 15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4 |
| src/server/account-health/routes.js | 4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 |
| src/server/platform/http-get.js | 2696 | aba85fd709a67fdf0e96d7eec927213949f84ab20322fd973d66b35a6265fd7c |
| src/server/platform/profile.js | 2796 | 6abf2d35f230ff22a2f4520c6510f45ba775ef97ff3b8f84c43c38ce1fab0bec |
| src/server/platform/sessions.js | 475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 |
| src/server/artist-panel/stream.js | 1803 | 9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5 |
| src/server/http.js | 4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 |
| src/server/db/migrations/006_account_health_columns.sql | 2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 |
| src/server/main.js | 2508 | f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4 |
| src/server/artist-panel/query.js | 3645 | 4be57b5f52606d5bfe43580e25019dc4a57c8c76a5b4f3ed7d0344ab66d8669b |
| src/server/artist-panel/routes.js | 1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 |
| src/server/config.js | 1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c |
| src/web/shell/tokens.json | 755 | e0ec7276a73b31cf8bfee3e6041a6d73652e06e94e38ef2d89e77a9ef9ea7312 |
| src/web/artist-panel/SourceButtons.vue | 10550 | 204d025f0bf4260a84c0e09b9fe3e255f0d3438d6a77386288ee348b86d1bd71 |
| src/web/App.vue | 873 | 2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c |
| src/web/main.js | 1305 | 59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef |
| playwright.config.js | 997 | 6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad |
| tests/unit/account-health/probe-plan.test.js | 6326 | fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980 |
| tests/unit/account-health/probe-verdict.test.js | 10570 | 190fd27ac85e16412be2cd32bdb9b49f78258ad30b2b5781c958e5e05cd8b6d1 |
| tests/unit/account-health/faults.test.js | 7943 | ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388 |
| tests/unit/account-health/human-actions.test.js | 9338 | 87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69 |
| tests/unit/account-health/dependency-direction.test.js | 4742 | 3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5 |
| tests/unit/platform/egress-whitelist.test.js | 4156 | 33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063 |
| tests/unit/server/config.test.js | 2482 | 36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1 |
| tests/integration/account-health/_fixture.js | 6903 | 810de23ce58c1d662a6a22a73338ed4ff00e61c9b24bcb2ed5f830894d21266d |
| tests/integration/account-health/runner.test.js | 20300 | 19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b |
| tests/integration/account-health/actions.test.js | 17287 | 6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e |
| tests/integration/account-health/sse.test.js | 3652 | f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f |
| tests/e2e/account-buttons.spec.js | 22593 | cfa9b8b4cb36716078c49335644ec3108bf23e28ae1be975ef6d0c9f4ce93487 |
| tests/e2e/fixtures/m3-env.js | 6310 | 58fc13e94192a9bd0c52b4f531830f7500fdc6613bdd4d54c7c3a7b5a757b6b4 |

## 3. 四条命令的独立实跑

工作目录均为 `D:/tmp/b03r17d-sr-01`；使用 node 直调，无 npx。以下取本席保存的 UTF-8 输出，没有照录或语义还原一审日志。完整 stderr 也在各日志中。

`node node_modules/vite/bin/vite.js build`

```text
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 5.18s
EXITCODE=0
```

`node --test tests/unit/**/*.test.js tests/integration/**/*.test.js`

```text
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4084.6788
EXITCODE=0
```

`node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`

```text
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (346ms)

  20 passed (10.4s)
EXITCODE=0
```

`node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`

```text
  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (324ms)

  1 passed (2.4s)
EXITCODE=0
```

277 / 20 / 1 全绿；四条 exit code 均为 0。账号按钮与 smoke 均一次通过，没有 browserType.launch 启动竞态或重跑。build 有既有 Sass 弃用警告；Playwright 有 NO_COLOR/FORCE_COLOR 环境提示，不影响 exit code。

## 4. 四文件所有行号引用的逐处复核

方法：自写 `refs.cjs` 将候选叙述、§3 表、§6 处置记录、简写和 §4 注释中的引用展开；对每项执行 `fs.readFileSync(...,'utf8').split('\n')` 并输出原文，先验证 `lines.join('\n') === text`。范围引用打印整个范围。HEAD 引用用 `execFileSync('git',['show','HEAD:src/server/artist-panel/query.js'])` 直接读取字节，没有经过 PowerShell 行管道。

计数口径：同一句反复引用同一位置也计次；一段 `:24/:27/:47` 为三个定位，`:14-23` 为一个范围；明确写出但省略冒号的基线位置也纳入。该口径与一审未说明细则的“去重”口径不同，**没有沿用一审的计数**。本席总计 **169 次定位**，按“文件＋版本分类＋目标位置/范围”去重为 **76 项**：107 次当前定位、14 次 HEAD 基线定位、45 次历史定位、3 次提及同一个已登记 D-2 错位。分文件：http-get 34、probe-runner 53、query 63、human-actions 19。

当前代码物理行数依次为 65 / 126 / 73 / 96；因均有末尾 LF，split 数依次为 66 / 127 / 74 / 97。历史引用只核其“原/删除前/当时探针/原错误后更正”的自洽标注，不伪称已核不存在的历史候选字节。

下表每行列出一个候选位置及其各次定位（同位置重复计数以 ×N 表示）。原文栏来自本席 node 读回。当前定位和 HEAD 定位均指向所述语句。唯一现存错位是 `http-get.js:61` 注释里的 `:27`，实为 `:25`；已明确登记 D-2，按 §8 独立判为非阻断。候选 :124 的 `:46/:47` 与 :5478 的 `:24/:27/:47` 全部正确。

| 候选行 | 文件与引用（次数） | node逐行原文 | 判定 |
|---|---|---|---|
| 6 | src/server/platform/http-get.js:22 | 22:       }; | 历史/删除前/原错误的自洽标注 |
| 6 | src/server/platform/http-get.js:25 | 25:       await res.text(); | 正确（当前语句） |
| 6 | src/server/platform/http-get.js:36 | 36:     } | 历史/删除前/原错误的自洽标注 |
| 6 | src/server/platform/http-get.js:46 | 46:     clearTimeout(timer); | 历史/删除前/原错误的自洽标注 |
| 7 | src/server/account-health/probe-runner.js:56 | 56:     repo.putFaultState(prevFaults, faults); | 正确（当前语句） |
| 7 | src/server/account-health/probe-runner.js:59 | 59:     publish({ kind: 'account-health', accountId, change: verdict, at: nowMs }); | 正确（当前语句） |
| 7 | src/server/account-health/probe-runner.js:60 | 60:     return { voided: false, record }; | 正确（当前语句） |
| 8 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 正确（当前语句） |
| 9 | src/server/account-health/human-actions.js:19 | 19:     return { next, event: { action: 'disable' }, hideButton: true }; | 正确（当前语句） |
| 9 | src/server/account-health/human-actions.js:34 | 34:   return { next, event: { action: 'normal' }, hideButton: false }; | 正确（当前语句） |
| 12 | src/server/artist-panel/query.js:56 | 56:       selected: repo.isSelected(artist.id), | 正确（当前语句） |
| 12 | src/server/artist-panel/query.js:57 | 57:       formerNames: names.formerNames, | 历史/删除前/原错误的自洽标注 |
| 12 | src/server/artist-panel/query.js:57 | 57:       formerNames: names.formerNames, | 正确（当前语句） |
| 12 | src/server/artist-panel/query.js:58 | 58:       platformNames: names.platformNames, | 历史/删除前/原错误的自洽标注 |
| 12 | src/server/artist-panel/query.js:58 | 58:       platformNames: names.platformNames, | 正确（当前语句） |
| 12 | src/server/artist-panel/query.js:59 | 59:       accounts, | 历史/删除前/原错误的自洽标注 |
| 16 | src/server/artist-panel/query.js:17-19 | 17:     const issueByFaultId = new Map(faultState.faults.map((f) => [f.id, f.issue]));<br>18:     for (const e of faultState.events) {<br>19:       const issue = issueByFaultId.get(e.faultId); | 历史/删除前/原错误的自洽标注 |
| 16 | src/server/artist-panel/query.js:19-21 ×2 | 19:       selected: repo.isSelected(artist.id),<br>20:       formerNames: names.formerNames,<br>21:       platformNames: names.platformNames, | 正确（HEAD基线） |
| 16 | src/server/artist-panel/query.js:19 | 19:       selected: repo.isSelected(artist.id), | 正确（HEAD基线） |
| 16 | src/server/artist-panel/query.js:57 | 57:       formerNames: names.formerNames, | 历史/删除前/原错误的自洽标注 |
| 16 | src/server/artist-panel/query.js:58 | 58:       platformNames: names.platformNames, | 历史/删除前/原错误的自洽标注 |
| 16 | src/server/artist-panel/query.js:59 | 59:       accounts, | 历史/删除前/原错误的自洽标注 |
| 20 | src/server/artist-panel/query.js:19-21 | 19:       selected: repo.isSelected(artist.id),<br>20:       formerNames: names.formerNames,<br>21:       platformNames: names.platformNames, | 正确（HEAD基线） |
| 20 | src/server/artist-panel/query.js:19 | 19:       selected: repo.isSelected(artist.id), | 正确（HEAD基线） |
| 20 | src/server/artist-panel/query.js:20 | 20:       formerNames: names.formerNames, | 正确（HEAD基线） |
| 20 | src/server/artist-panel/query.js:21 | 21:       platformNames: names.platformNames, | 正确（HEAD基线） |
| 24 | src/server/account-health/probe-runner.js:39 ×2 | 39:       const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind }); | 正确（当前语句） |
| 25 | src/server/artist-panel/query.js:19-21 | 19:       selected: repo.isSelected(artist.id),<br>20:       formerNames: names.formerNames,<br>21:       platformNames: names.platformNames, | 正确（HEAD基线） |
| 25 | src/server/artist-panel/query.js:19 | 19:       selected: repo.isSelected(artist.id), | 正确（HEAD基线） |
| 25 | src/server/artist-panel/query.js:20 | 20:       formerNames: names.formerNames, | 正确（HEAD基线） |
| 25 | src/server/artist-panel/query.js:21 | 21:       platformNames: names.platformNames, | 正确（HEAD基线） |
| 122 | src/server/platform/http-get.js:9 | 9:   const timer = setTimeout(() => controller.abort(), timeoutMs); | 正确（当前语句） |
| 122 | src/server/platform/http-get.js:22 | 22:       }; | 历史/删除前/原错误的自洽标注 |
| 122 | src/server/platform/http-get.js:25 | 25:       await res.text(); | 正确（当前语句） |
| 122 | src/server/platform/http-get.js:29 | 29:         status: res.status, | 历史/删除前/原错误的自洽标注 |
| 122 | src/server/platform/http-get.js:36 | 36:     } | 历史/删除前/原错误的自洽标注 |
| 122 | src/server/platform/http-get.js:40 | 40:       finalUrl: res.url, | 历史/删除前/原错误的自洽标注 |
| 122 | src/server/platform/http-get.js:45-47 | 45:   } finally {<br>46:     clearTimeout(timer);<br>47:   } | 正确（当前语句） |
| 122 | src/server/platform/http-get.js:46 | 46:     clearTimeout(timer); | 历史/删除前/原错误的自洽标注 |
| 123 | src/server/account-health/probe-runner.js:45 | 45:     let faults = prevFaults; | 正确（当前语句） |
| 123 | src/server/account-health/probe-runner.js:48 | 48:       faults = resolveIssue(faults, { issue: sharedIssueId({ accountId, kind }), at: nowMs }); | 正确（当前语句） |
| 123 | src/server/account-health/probe-runner.js:51 | 51:       faults = recordTrusted404(faults, { accountId, kind, at: nowMs, trusted: true }).state; | 正确（当前语句） |
| 123 | src/server/account-health/probe-runner.js:56 | 56:     repo.putFaultState(prevFaults, faults); | 正确（当前语句） |
| 123 | src/server/account-health/probe-runner.js:59 | 59:     publish({ kind: 'account-health', accountId, change: verdict, at: nowMs }); | 正确（当前语句） |
| 123 | src/server/account-health/probe-runner.js:60 | 60:     return { voided: false, record }; | 正确（当前语句） |
| 123 | src/server/account-health/probe-runner.js:60 | 60:     return { voided: false, record }; | 历史/删除前/原错误的自洽标注 |
| 124 | src/server/artist-panel/query.js:45 | 45:           health: { | 历史/删除前/原错误的自洽标注 |
| 124 | src/server/artist-panel/query.js:46 | 46:             state: rec.state, | 正确（当前语句） |
| 124 | src/server/artist-panel/query.js:47 ×2 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 正确（当前语句） |
| 125 | src/server/account-health/human-actions.js:19 | 19:     return { next, event: { action: 'disable' }, hideButton: true }; | 正确（当前语句） |
| 125 | src/server/account-health/human-actions.js:19 | 19:     return { next, event: { action: 'disable' }, hideButton: true }; | 历史/删除前/原错误的自洽标注 |
| 125 | src/server/account-health/human-actions.js:34 | 34:   return { next, event: { action: 'normal' }, hideButton: false }; | 正确（当前语句） |
| 125 | src/server/account-health/human-actions.js:34 | 34:   return { next, event: { action: 'normal' }, hideButton: false }; | 历史/删除前/原错误的自洽标注 |
| 133 | src/server/account-health/human-actions.js:47 | 47:   return { applied: true, record: decided.next }; | 历史/删除前/原错误的自洽标注 |
| 134 | src/server/account-health/probe-runner.js:39 ×2 | 39:       const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind }); | 正确（当前语句） |
| 134 | src/server/account-health/probe-runner.js:41 | 41:       return { voided: true, record }; | 历史/删除前/原错误的自洽标注 |
| 135 | src/server/artist-panel/query.js:19 | 19:       selected: repo.isSelected(artist.id), | 正确（HEAD基线） |
| 198 | src/server/account-health/probe-runner.js:77 | 77:     const { verdict, reason } = classifyObservation(obs, { platform, accountUid, baseUrl }); | 正确（当前语句） |
| 224 | src/server/account-health/probe-runner.js:108-118 | 108:       try {<br>109:         const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);<br>110:         const obs = await fetchGet(url);<br>111:         const { verdict } = classifyObservation(obs, {<br>112:           platform: acc.platform,<br>113:           accountUid: acc.accountUid,<br>114:           baseUrl,<br>115:         });<br>116:         if (verdict === 'success') decisions.push({ accountId: acc.accountId, action: 'unarchive' });<br>117:         else traces.push({ accountId: acc.accountId, verdict });<br>118:       } catch (err) { | 正确（当前语句） |
| 301 | src/server/account-health/human-actions.js:19 | 19:     return { next, event: { action: 'disable' }, hideButton: true }; | 正确（当前语句） |
| 301 | src/server/account-health/human-actions.js:34 | 34:   return { next, event: { action: 'normal' }, hideButton: false }; | 正确（当前语句） |
| 303 | src/server/account-health/probe-runner.js:56 | 56:     repo.putFaultState(prevFaults, faults); | 正确（当前语句） |
| 303 | src/server/account-health/probe-runner.js:59 | 59:     publish({ kind: 'account-health', accountId, change: verdict, at: nowMs }); | 正确（当前语句） |
| 303 | src/server/account-health/probe-runner.js:60 | 60:     return { voided: false, record }; | 正确（当前语句） |
| 314 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 正确（当前语句） |
| 1142 | src/server/platform/http-get.js:13 | 13:       res = await fetch(url, { signal: controller.signal, redirect: 'follow' }); | 正确（当前语句） |
| 1142 | src/server/platform/http-get.js:27 | 27:       return { | 已登记D-2；可接受为非阻断 |
| 4874 | src/server/platform/http-get.js:41 | 41:       redirectedOffDomain: !sameOrigin(url, res.url), | 正确（当前语句） |
| 5399 | src/server/platform/http-get.js:24 | 24:     try { | 历史/删除前/原错误的自洽标注 |
| 5425 | src/server/account-health/probe-runner.js:47 | 47:       record = recoverByProbe(record); // 165/145：只关当次主页故障、恢复隐藏按钮、不写 normal | 正确（当前语句） |
| 5425 | src/server/account-health/probe-runner.js:68 | 68:     if (autoCheckPaused(record, sentAt)) { | 正确（当前语句） |
| 5428 | src/server/account-health/probe-runner.js:77 | 77:     const { verdict, reason } = classifyObservation(obs, { platform, accountUid, baseUrl }); | 正确（当前语句） |
| 5428 | src/server/account-health/probe-runner.js:111 | 111:         const { verdict } = classifyObservation(obs, { | 正确（当前语句） |
| 5429 | src/server/account-health/probe-runner.js:28 | 28:     let record = repo.getRecord(accountId); | 正确（当前语句） |
| 5429 | src/server/account-health/probe-runner.js:29 | 29:     const prevFaults = repo.getFaultState(); | 正确（当前语句） |
| 5429 | src/server/account-health/probe-runner.js:40 | 40:       repo.putFaultState(prevFaults, state); | 正确（当前语句） |
| 5429 | src/server/account-health/probe-runner.js:55 | 55:     repo.putRecord(record); | 正确（当前语句） |
| 5429 | src/server/account-health/probe-runner.js:56 | 56:     repo.putFaultState(prevFaults, faults); | 正确（当前语句） |
| 5429 | src/server/account-health/probe-runner.js:67 | 67:     const record = repo.getRecord(accountId); | 正确（当前语句） |
| 5429 | src/server/artist-panel/query.js:13 | 13:   const faultState = health === null ? null : health.getFaultState(); | 正确（当前语句） |
| 5429 | src/server/artist-panel/query.js:42 | 42:         const rec = health.getRecord(account.id); | 正确（当前语句） |
| 5431 | src/server/account-health/probe-runner.js:73 | 73:     const obs = await fetchGet(url); | 正确（当前语句） |
| 5431 | src/server/account-health/probe-runner.js:110 | 110:         const obs = await fetchGet(url); | 正确（当前语句） |
| 5432 | src/server/account-health/probe-runner.js:72 | 72:     const url = homepageUrl(platform, accountUid, baseUrl); | 正确（当前语句） |
| 5432 | src/server/account-health/probe-runner.js:109 | 109:         const url = homepageUrl(acc.platform, acc.accountUid, baseUrl); | 正确（当前语句） |
| 5470 | src/server/platform/http-get.js:14-23 | 14:     } catch (err) {<br>15:       return {<br>16:         ok: false,<br>17:         status: 0,<br>18:         finalUrl: url,<br>19:         redirectedOffDomain: false,<br>20:         errorKind: err?.name === 'AbortError' ? 'timeout' : 'connection',<br>21:         headers: { accountUid: '', pageKind: '', isHomepage: false, requiresLogin: false, retryAfter: '' },<br>22:       };<br>23:     } | 正确（当前语句） |
| 5471 | src/server/platform/http-get.js:24-36 | 24:     try {<br>25:       await res.text();<br>26:     } catch (err) {<br>27:       return {<br>28:         ok: false,<br>29:         status: res.status,<br>30:         finalUrl: res.url,<br>31:         redirectedOffDomain: false,<br>32:         // abort 打断正文读取同属超时路径（timeout），不降级为 read_failed；其余读错误保持 read_failed。<br>33:         errorKind: err?.name === 'AbortError' ? 'timeout' : 'read_failed',<br>34:         headers: collectHeaders(res.headers),<br>35:       };<br>36:     } | 正确（当前语句） |
| 5472 | src/server/platform/http-get.js:52-57 | 52:     accountUid: headers.get('x-account-uid') ?? '',<br>53:     pageKind: headers.get('x-page-kind') ?? '',<br>54:     isHomepage: headers.get('x-homepage') === '1',<br>55:     requiresLogin: headers.get('x-requires-login') === '1',<br>56:     // 151：保留平台明确 Retry-After，随观察记录传到探活排期；不做产品判定，只采集。<br>57:     retryAfter: headers.get('retry-after') ?? '', | 正确（当前语句） |
| 5473 | src/server/platform/http-get.js:41 | 41:       redirectedOffDomain: !sameOrigin(url, res.url), | 正确（当前语句） |
| 5473 | src/server/platform/http-get.js:63-65 | 63: function sameOrigin(a, b) {<br>64:   return new URL(a).origin === new URL(b).origin;<br>65: } | 正确（当前语句） |
| 5475 | src/server/account-health/probe-runner.js:27 | 27:     const nowMs = ctx.nowMs ?? now(); | 正确（当前语句） |
| 5475 | src/server/account-health/probe-runner.js:66 | 66:     const sentAt = ctx.nowMs ?? now(); | 正确（当前语句） |
| 5475 | src/server/account-health/probe-runner.js:101 | 101:     const nowMs = ctx.nowMs ?? now(); | 正确（当前语句） |
| 5476 | src/server/account-health/probe-runner.js:105 | 105:       if (!isArchivedCheckDue(acc.lastCheckedAt ?? 0, nowMs)) { | 正确（当前语句） |
| 5477 | src/server/account-health/probe-runner.js:108-118 | 108:       try {<br>109:         const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);<br>110:         const obs = await fetchGet(url);<br>111:         const { verdict } = classifyObservation(obs, {<br>112:           platform: acc.platform,<br>113:           accountUid: acc.accountUid,<br>114:           baseUrl,<br>115:         });<br>116:         if (verdict === 'success') decisions.push({ accountId: acc.accountId, action: 'unarchive' });<br>117:         else traces.push({ accountId: acc.accountId, verdict });<br>118:       } catch (err) { | 正确（当前语句） |
| 5478 | src/server/artist-panel/query.js:24 | 24:       const list = openFaultsByAccount.get(f.accountId) ?? []; | 正确（当前语句） |
| 5478 | src/server/artist-panel/query.js:27 | 27:       list.push({ issue: f.issue, kind: f.kind, detail: detailByIssue.get(f.issue) ?? '' }); | 正确（当前语句） |
| 5478 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 正确（当前语句） |
| 5485 | src/server/account-health/human-actions.js:42-45 | 42:   try {<br>43:     save(decided.next);<br>44:   } catch (err) {<br>45:     return { applied: false, reason: 'save_failed', record, error: err }; | 正确（当前语句） |
| 5505 | src/server/account-health/human-actions.js:47 | 47:   return { applied: true, record: decided.next }; | 历史/删除前/原错误的自洽标注 |
| 5506 | src/server/account-health/probe-runner.js:39 ×3 | 39:       const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind }); | 正确（当前语句） |
| 5506 | src/server/account-health/probe-runner.js:41 | 41:       return { voided: true, record }; | 历史/删除前/原错误的自洽标注 |
| 5506 | src/server/account-health/probe-runner.js:81 | 81:     return deliverResult( | 正确（当前语句） |
| 5507 | src/server/artist-panel/query.js:19 | 19:       selected: repo.isSelected(artist.id), | 正确（HEAD基线） |
| 5507 | src/server/artist-panel/query.js:56 | 56:       selected: repo.isSelected(artist.id), | 正确（当前语句） |
| 5508 | src/server/artist-panel/query.js:57 | 57:       formerNames: names.formerNames, | 正确（当前语句） |
| 5508 | src/server/artist-panel/query.js:58 | 58:       platformNames: names.platformNames, | 正确（当前语句） |
| 5509 | src/server/platform/http-get.js:15 | 15:       return { | 正确（当前语句） |
| 5509 | src/server/platform/http-get.js:22 | 22:       }; | 历史/删除前/原错误的自洽标注 |
| 5509 | src/server/platform/http-get.js:29 | 29:         status: res.status, | 历史/删除前/原错误的自洽标注 |
| 5509 | src/server/platform/http-get.js:36 | 36:     } | 历史/删除前/原错误的自洽标注 |
| 5509 | src/server/platform/http-get.js:40 | 40:       finalUrl: res.url, | 历史/删除前/原错误的自洽标注 |
| 5509 | src/server/platform/http-get.js:46 | 46:     clearTimeout(timer); | 历史/删除前/原错误的自洽标注 |
| 5510 | src/server/account-health/probe-runner.js:56 ×2 | 56:     repo.putFaultState(prevFaults, faults); | 正确（当前语句） |
| 5510 | src/server/account-health/probe-runner.js:59 ×2 | 59:     publish({ kind: 'account-health', accountId, change: verdict, at: nowMs }); | 正确（当前语句） |
| 5510 | src/server/account-health/probe-runner.js:60 ×2 | 60:     return { voided: false, record }; | 历史/删除前/原错误的自洽标注 |
| 5511 | src/server/artist-panel/query.js:45 | 45:           health: { | 历史/删除前/原错误的自洽标注 |
| 5511 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 历史/删除前/原错误的自洽标注 |
| 5512 | src/server/account-health/human-actions.js:19 ×2 | 19:     return { next, event: { action: 'disable' }, hideButton: true }; | 历史/删除前/原错误的自洽标注 |
| 5512 | src/server/account-health/human-actions.js:34 ×2 | 34:   return { next, event: { action: 'normal' }, hideButton: false }; | 历史/删除前/原错误的自洽标注 |
| 5523 | src/server/artist-panel/query.js:19 | 19:       selected: repo.isSelected(artist.id), | 正确（HEAD基线） |
| 5528 | src/server/account-health/probe-runner.js:108-118 | 108:       try {<br>109:         const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);<br>110:         const obs = await fetchGet(url);<br>111:         const { verdict } = classifyObservation(obs, {<br>112:           platform: acc.platform,<br>113:           accountUid: acc.accountUid,<br>114:           baseUrl,<br>115:         });<br>116:         if (verdict === 'success') decisions.push({ accountId: acc.accountId, action: 'unarchive' });<br>117:         else traces.push({ accountId: acc.accountId, verdict });<br>118:       } catch (err) { | 正确（当前语句） |
| 5533 | src/server/account-health/human-actions.js:19 | 19:     return { next, event: { action: 'disable' }, hideButton: true }; | 正确（当前语句） |
| 5533 | src/server/account-health/human-actions.js:34 | 34:   return { next, event: { action: 'normal' }, hideButton: false }; | 正确（当前语句） |
| 5533 | src/server/account-health/probe-runner.js:60 | 60:     return { voided: false, record }; | 正确（当前语句） |
| 5533 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 正确（当前语句） |
| 5547 | src/server/artist-panel/query.js:3-8 | 3: // 账号健康域可读部分（M3 新增消费面 = 前端 GET /api/artist-panel，§5.1 / SR-M3-B06）：调用方传入<br>4: // health = 账号健康域仓储（只读函数，经注入、本文件不 import 上层域）时，各账号记录并入 health<br>5: // （状态 / 最近判定 / open 故障含共享标识 issue 与最近事件 detail）。<br>6: // 144（B12 已登记移交）：账号记录无权威主页字段，本读取面不再以探活模板拼装 homepage；<br>7: // 平台主页路径核实（G-CAND-165 PENDING / 09 缺口表 G162—G165）落地前，左键面不产生链接。<br>8: import { hoverNames, searchArtists } from '../identity/names.js'; | 正确（当前语句） |
| 5547 | src/server/artist-panel/query.js:13 | 13:   const faultState = health === null ? null : health.getFaultState(); | 正确（当前语句） |
| 5547 | src/server/artist-panel/query.js:40-48 | 40:     if (health !== null) {<br>41:       accounts = accounts.map((account) => {<br>42:         const rec = health.getRecord(account.id);<br>43:         return {<br>44:           ...account,<br>45:           health: {<br>46:             state: rec.state,<br>47:             faults: openFaultsByAccount.get(account.id) ?? [],<br>48:           }, | 正确（当前语句） |
| 5549 | src/server/artist-panel/query.js:25-27 | 25:       // 172（B14 批内移交 M4）：open 故障携带共享标识 issue，右键入口经同一 sharedIssueId<br>26:       // 指向同一处理对象；M3 不自建第二套处理区，F13 宿主随 M4 建面即接。<br>27:       list.push({ issue: f.issue, kind: f.kind, detail: detailByIssue.get(f.issue) ?? '' }); | 正确（当前语句） |
| 5620 | src/server/account-health/human-actions.js:19 | 19:     return { next, event: { action: 'disable' }, hideButton: true }; | 正确（当前语句） |
| 5620 | src/server/account-health/human-actions.js:34 | 34:   return { next, event: { action: 'normal' }, hideButton: false }; | 正确（当前语句） |
| 5620 | src/server/account-health/probe-runner.js:60 | 60:     return { voided: false, record }; | 正确（当前语句） |
| 5620 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 正确（当前语句） |
| 5621 | src/server/platform/http-get.js:24 | 24:     try { | 历史/删除前/原错误的自洽标注 |
| 5622 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 历史/删除前/原错误的自洽标注 |
| 5622 | src/server/artist-panel/query.js:56 ×2 | 56:       selected: repo.isSelected(artist.id), | 正确（当前语句） |
| 5622 | src/server/artist-panel/query.js:57 | 57:       formerNames: names.formerNames, | 历史/删除前/原错误的自洽标注 |
| 5622 | src/server/artist-panel/query.js:57 ×2 | 57:       formerNames: names.formerNames, | 正确（当前语句） |
| 5622 | src/server/artist-panel/query.js:58 | 58:       platformNames: names.platformNames, | 历史/删除前/原错误的自洽标注 |
| 5622 | src/server/artist-panel/query.js:58 ×2 | 58:       platformNames: names.platformNames, | 正确（当前语句） |
| 5622 | src/server/artist-panel/query.js:59 | 59:       accounts, | 历史/删除前/原错误的自洽标注 |
| 5623 | src/server/artist-panel/query.js:47 ×4 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 正确（当前语句） |
| 5623 | src/server/artist-panel/query.js:47 | 47:             faults: openFaultsByAccount.get(account.id) ?? [], | 历史/删除前/原错误的自洽标注 |
| 5623 | src/server/artist-panel/query.js:48 | 48:           }, | 历史/删除前/原错误的自洽标注 |
| 5623 | src/server/artist-panel/query.js:48 | 48:           }, | 正确（当前语句） |
| 5624 | src/server/platform/http-get.js:13 ×2 | 13:       res = await fetch(url, { signal: controller.signal, redirect: 'follow' }); | 正确（当前语句） |
| 5624 | src/server/platform/http-get.js:25 | 25:       await res.text(); | 正确（当前语句） |
| 5624 | src/server/platform/http-get.js:25 | 25:       await res.text(); | 历史/删除前/原错误的自洽标注 |
| 5624 | src/server/platform/http-get.js:27 ×2 | 27:       return { | 已登记D-2；可接受为非阻断 |

## 5. 第 4 项：五张表独立重扫

`scan.cjs` 使用现有 `@babel/parser`，没有新增依赖。语料为 src/tests 下 74 个 js/vue 模块及根部两个配置模块，共 76；Vue 脚本用空行补齐原行号。扫描结果是枚举入口，随后核实际调用链、参数传递、JSON 回读和 Vue 模板；**同名成员命中不冒充对象来源已经成立**。

### 表 A：导出面

全语料 127 面 = 120 具名声明 + 2 specifier + 5 default。候选文件范围 **55 面 = 50 具名声明 + 2 specifier + 3 default**。逐面解析相对 import，并核导入绑定在声明以外确有使用；选定范围零消费者导出为 0。配置 default 由 CLI 加载，构建及 Playwright 实跑确认。m3-env 的两个 specifier 沿原导入到 spec 的实际调用继续追踪。

| 定义位置 | 导出名 / 类型 | 实际消费（导入位置 → 使用行） |
|---|---|---|
| src/server/account-health/faults.js:6 | sharedIssueId / declaration | src/server/account-health/probe-runner.js:8 sharedIssueId -> 48<br>src/server/account-health/repository.js:5 sharedIssueId -> 53<br>tests/unit/account-health/faults.test.js:6 sharedIssueId -> 22/107/152/153 |
| src/server/account-health/faults.js:12 | HOMEPAGE_FAULT_KIND / declaration | src/server/account-health/probe-runner.js:8 HOMEPAGE_FAULT_KIND -> 24/65 |
| src/server/account-health/faults.js:14 | homepageIssue / declaration | src/server/account-health/routes.js:8 homepageIssue -> 38 |
| src/server/account-health/faults.js:24 | recordTrusted404 / declaration | src/server/account-health/probe-runner.js:8 recordTrusted404 -> 51<br>tests/unit/account-health/faults.test.js:6 recordTrusted404 -> 27/28/36/77/79/93/103/104/105/115/126/131/137/157/158/168/171/206 |
| src/server/account-health/faults.js:43 | resolveIssue / declaration | src/server/account-health/probe-runner.js:8 resolveIssue -> 48<br>src/server/account-health/routes.js:8 resolveIssue -> 50<br>tests/unit/account-health/faults.test.js:6 resolveIssue -> 78/106/159 |
| src/server/account-health/faults.js:53 | appendVoidedAudit / declaration | src/server/account-health/probe-runner.js:8 appendVoidedAudit -> 39<br>tests/unit/account-health/faults.test.js:6 appendVoidedAudit -> 44/63/85/139/174/191 |
| src/server/account-health/faults.js:69 | openIssuesFor / declaration | src/server/account-health/routes.js:8 openIssuesFor -> 36<br>tests/integration/account-health/actions.test.js:6 openIssuesFor -> 113/124/143/152/171/182/205/224/225/233/257/270<br>tests/integration/account-health/runner.test.js:6 openIssuesFor -> 38<br>tests/unit/account-health/faults.test.js:6 openIssuesFor -> 72/81/107/108/148/164/207 |
| src/server/account-health/faults.js:74 | faultsForAccount / declaration | src/server/account-health/routes.js:8 faultsForAccount -> 79<br>tests/integration/account-health/actions.test.js:6 faultsForAccount -> 125/266/267<br>tests/unit/account-health/faults.test.js:6 faultsForAccount -> 29/30/31/109/160/161 |
| src/server/account-health/human-actions.js:7 | decideAction / declaration | tests/unit/account-health/human-actions.test.js:6 decideAction -> 29/42/74/83/112/153/160 |
| src/server/account-health/human-actions.js:39 | commitAction / declaration | src/server/account-health/routes.js:7 commitAction -> 39<br>tests/unit/account-health/human-actions.test.js:6 commitAction -> 92/95/105 |
| src/server/account-health/human-actions.js:54 | applyProbeResult / declaration | src/server/account-health/probe-runner.js:7 applyProbeResult -> 31<br>tests/unit/account-health/human-actions.test.js:6 applyProbeResult -> 53/59/121/179/193/200 |
| src/server/account-health/human-actions.js:85 | recoverByProbe / declaration | src/server/account-health/probe-runner.js:7 recoverByProbe -> 47<br>tests/unit/account-health/human-actions.test.js:6 recoverByProbe -> 139 |
| src/server/account-health/human-actions.js:94 | autoCheckPaused / declaration | src/server/account-health/probe-runner.js:7 autoCheckPaused -> 68<br>tests/unit/account-health/human-actions.test.js:6 autoCheckPaused -> 133/134/135/141/146/147/168/173 |
| src/server/account-health/probe-plan.js:5 | DAY_MS / declaration | tests/integration/account-health/actions.test.js:5 DAY_MS -> 19<br>tests/integration/account-health/runner.test.js:7 DAY_MS -> 53/114/173/246/253/352<br>tests/unit/account-health/human-actions.test.js:13 DAY_MS -> 33/44<br>tests/unit/account-health/probe-plan.test.js:7 DAY_MS -> 30/37/47/48/49/50/54/63/74/76/83/85/87/95/101/102/103/104/108/118/143 |
| src/server/account-health/probe-plan.js:6 | MONTH_MS / declaration | tests/unit/account-health/probe-plan.test.js:7 MONTH_MS -> 47 |
| src/server/account-health/probe-plan.js:7 | RECHECK_MS / declaration | tests/unit/account-health/probe-plan.test.js:7 RECHECK_MS -> 95/97 |
| src/server/account-health/probe-plan.js:8 | COOLDOWN_MS / declaration | tests/unit/account-health/human-actions.test.js:13 COOLDOWN_MS -> 146/147/173<br>tests/unit/account-health/probe-plan.test.js:7 COOLDOWN_MS -> 122/124/125/138 |
| src/server/account-health/probe-plan.js:13 | ARCHIVED_CHECK_INTERVAL_MS / declaration | src/server/account-health/probe-runner.js:15 ARCHIVED_CHECK_INTERVAL_MS -> 122<br>tests/unit/account-health/probe-plan.test.js:7 ARCHIVED_CHECK_INTERVAL_MS -> 143/144/145 |
| src/server/account-health/probe-plan.js:18 | stageIntervalMs / declaration | tests/unit/account-health/probe-plan.test.js:7 stageIntervalMs -> 30/48/49/50/69 |
| src/server/account-health/probe-plan.js:24 | cumulativeCheckDays / declaration | tests/unit/account-health/probe-plan.test.js:7 cumulativeCheckDays -> 58 |
| src/server/account-health/probe-plan.js:35 | initialPlan / declaration | src/server/account-health/human-actions.js:4 initialPlan -> 16<br>tests/unit/account-health/human-actions.test.js:13 initialPlan -> 24/73/111/132/145/152/159/172/178<br>tests/unit/account-health/probe-plan.test.js:7 initialPlan -> 35/53/62/73/82/96/102/108/115/123/130/137<br>tests/unit/account-health/probe-verdict.test.js:8 initialPlan -> 81 |
| src/server/account-health/probe-plan.js:49 | stageForElapsed / declaration | tests/unit/account-health/probe-plan.test.js:7 stageForElapsed -> 101 |
| src/server/account-health/probe-plan.js:61 | planAfterCatchup / declaration | tests/unit/account-health/probe-plan.test.js:7 planAfterCatchup -> 64/102 |
| src/server/account-health/probe-plan.js:74 | parseRetryAfterMs / declaration | src/server/account-health/probe-runner.js:15 parseRetryAfterMs -> 78 |
| src/server/account-health/probe-plan.js:84 | planAfterVerdict / declaration | src/server/account-health/human-actions.js:4 planAfterVerdict -> 72<br>tests/unit/account-health/probe-plan.test.js:7 planAfterVerdict -> 75/86/96/108<br>tests/unit/account-health/probe-verdict.test.js:8 planAfterVerdict -> 81 |
| src/server/account-health/probe-plan.js:103 | withinCooldown / declaration | src/server/account-health/human-actions.js:4 withinCooldown -> 95<br>tests/unit/account-health/probe-plan.test.js:7 withinCooldown -> 124/125/126/131/138 |
| src/server/account-health/probe-plan.js:108 | isArchivedCheckDue / declaration | src/server/account-health/probe-runner.js:15 isArchivedCheckDue -> 105<br>tests/unit/account-health/probe-plan.test.js:7 isArchivedCheckDue -> 144/145 |
| src/server/account-health/probe-runner.js:17 | createProbeRunner / declaration | src/server/account-health/routes.js:6 createProbeRunner -> 12 |
| src/server/account-health/probe-verdict.js:10 | classifyObservation / declaration | src/server/account-health/probe-runner.js:6 classifyObservation -> 77/111<br>tests/unit/account-health/probe-verdict.test.js:7 classifyObservation -> 51/53/58/75/80/89/95/96/104/113/118/128/139/148/152/153/158/164/179/184/198/211/219/228 |
| src/server/account-health/repository.js:19 | createAccountHealthRepository / declaration | src/server/account-health/routes.js:5 createAccountHealthRepository -> 11<br>tests/integration/account-health/runner.test.js:5 createAccountHealthRepository -> 56/186/187/291/355 |
| src/server/account-health/routes.js:10 | createAccountHealthServices / declaration | src/server/main.js:10 createAccountHealthServices -> 27<br>tests/e2e/fixtures/m3-env.js:13 createAccountHealthServices -> 42<br>tests/integration/account-health/_fixture.js:11 createAccountHealthServices -> 117 |
| src/server/account-health/routes.js:22 | createAccountHealthRoutes / declaration | src/server/main.js:10 createAccountHealthRoutes -> 40<br>tests/e2e/fixtures/m3-env.js:13 createAccountHealthRoutes -> 53<br>tests/integration/account-health/_fixture.js:11 createAccountHealthRoutes -> 120 |
| src/server/artist-panel/query.js:10 | listArtistPanel / declaration | src/server/artist-panel/routes.js:4 listArtistPanel -> 15<br>tests/integration/identity/names.test.js:12 listArtistPanel -> 110/111/120/129/131/132<br>tests/integration/identity/repository.test.js:15 listArtistPanel -> 97/162<br>tests/integration/identity/routes.test.js:16 listArtistPanel -> 186<br>tests/integration/identity/schema-negative.test.js:9 listArtistPanel -> 68/73/91<br>tests/integration/library/presence.test.js:7 listArtistPanel -> 40<br>tests/integration/library/removal.test.js:8 listArtistPanel -> 132/135/138<br>tests/integration/library/scanner.test.js:8 listArtistPanel -> 22 |
| src/server/artist-panel/routes.js:9 | createPanelRoutes / declaration | src/server/main.js:9 createPanelRoutes -> 39<br>tests/e2e/fixtures/m3-env.js:17 createPanelRoutes -> 52<br>tests/integration/account-health/sse.test.js:9 createPanelRoutes -> 14 |
| src/server/artist-panel/stream.js:9 | PANEL_CHANGED / declaration | src/server/main.js:8 PANEL_CHANGED -> 26<br>tests/e2e/fixtures/m3-env.js:18 PANEL_CHANGED -> 45<br>tests/integration/account-health/sse.test.js:8 PANEL_CHANGED -> 23/46/63/70<br>tests/integration/account-health/_fixture.js:15 PANEL_CHANGED -> 108/109 |
| src/server/artist-panel/stream.js:12 | createEventStream / declaration | src/server/main.js:8 createEventStream -> 24<br>tests/e2e/fixtures/m3-env.js:18 createEventStream -> 41<br>tests/integration/account-health/sse.test.js:8 createEventStream -> 13/37/62/68<br>tests/integration/account-health/_fixture.js:15 createEventStream -> 105 |
| src/server/config.js:24 | loadConfig / declaration | src/server/main.js:2 loadConfig -> 12<br>tests/unit/server/config.test.js:6 loadConfig -> 9/18/42/48/52/61 |
| src/server/http.js:88 | createHandler / declaration | src/server/main.js:4 createHandler -> 43<br>tests/e2e/fixtures/m3-env.js:19 createHandler -> 55<br>tests/integration/account-health/sse.test.js:10 createHandler -> 15<br>tests/integration/account-health/_fixture.js:16 createHandler -> 162<br>tests/integration/identity/routes.test.js:8 createHandler -> 19<br>tests/integration/library/_fixture.js:13 createHandler -> 57<br>tests/integration/server/http.test.js:7 createHandler -> 10 |
| src/server/platform/http-get.js:5 | httpGet / declaration | src/server/account-health/probe-runner.js:4 httpGet -> 17<br>tests/integration/account-health/runner.test.js:8 httpGet -> 268/322/335/362/366 |
| src/server/platform/profile.js:13 | homepageUrl / declaration | src/server/account-health/probe-runner.js:5 homepageUrl -> 72/109<br>tests/unit/account-health/probe-verdict.test.js:9 homepageUrl -> 188/189 |
| src/server/platform/profile.js:22 | parseHomepageUrl / declaration | src/server/account-health/probe-verdict.js:3 parseHomepageUrl -> 28<br>tests/unit/account-health/probe-verdict.test.js:9 parseHomepageUrl -> 208 |
| src/server/platform/profile.js:36 | sameAccount / declaration | src/server/account-health/probe-verdict.js:3 sameAccount -> 29 |
| src/server/platform/sessions.js:5 | usableSession / declaration | src/server/account-health/probe-verdict.js:4 usableSession -> 38<br>tests/unit/account-health/probe-verdict.test.js:10 usableSession -> 168 |
| src/web/App.vue:21 | default / default | src/web/main.js:2 App -> 33 |
| src/web/artist-panel/SourceButtons.vue:86 | default / default | src/web/App.vue:19 SourceButtons -> 23 |
| tests/e2e/fixtures/m3-env.js:22 | profileReply / specifier | tests/e2e/account-buttons.spec.js:10 profileReply -> 342 |
| tests/e2e/fixtures/m3-env.js:22 | seedAccount / specifier | tests/e2e/account-buttons.spec.js:10 seedAccount -> 258/276/289/305/329/372 |
| tests/e2e/fixtures/m3-env.js:33 | startM3Env / declaration | tests/e2e/account-buttons.spec.js:10 startM3Env -> 22 |
| tests/e2e/fixtures/m3-env.js:78 | seedSevenStates / declaration | tests/e2e/account-buttons.spec.js:10 seedSevenStates -> 23 |
| tests/integration/account-health/_fixture.js:22 | fakePlatform / declaration | tests/e2e/fixtures/m3-env.js:20 fakePlatform -> 36<br>tests/integration/account-health/runner.test.js:9 fakePlatform -> 135 |
| tests/integration/account-health/_fixture.js:89 | profileReply / declaration | tests/e2e/fixtures/m3-env.js:20 profileReply -> 22<br>tests/integration/account-health/actions.test.js:7 profileReply -> 37<br>tests/integration/account-health/runner.test.js:9 profileReply -> 32/98/129/137/146/163/189 |
| tests/integration/account-health/_fixture.js:99 | m3Fixture / declaration | tests/integration/account-health/actions.test.js:7 m3Fixture -> 10/35/50/64/76/91/106/135/160/189/244/274/307<br>tests/integration/account-health/runner.test.js:9 m3Fixture -> 12/24/46/62/85/96/111/123/133/143/153/162/181/198/211/237/251/265/283/322/362 |
| tests/integration/account-health/_fixture.js:141 | seedAccount / declaration | tests/e2e/fixtures/m3-env.js:20 seedAccount -> 22/80<br>tests/integration/account-health/actions.test.js:7 seedAccount -> 11/36/51/65/77/92/107/136/161/190/245/275/308<br>tests/integration/account-health/runner.test.js:9 seedAccount -> 13/25/47/63/86/97/112/124/134/145/154/182/199/200/212/238/252/271/284/285/323/363 |
| tests/integration/account-health/_fixture.js:171 | call / declaration | tests/e2e/fixtures/m3-env.js:20 call -> 127<br>tests/integration/account-health/actions.test.js:7 call -> 12/20/26/39/43/52/55/66/68/79/83/96/115/140/165/174/201/215/234/261/288/312<br>tests/integration/account-health/runner.test.js:9 call -> 64/87/99/113/213 |
| playwright.config.js:4 | default / default | CLI implicit config loader |

### 表 B：不可达 return 与防御分支

AST 对 35 文件块体扫描“return/throw/break/continue 之后的同块语句”：0。再按调用约束核以下分支；这不是宣称通用静态分析可判定全部可达性。

| 对象 | 实测与调用约束 | 结论 |
|---|---|---|
| httpGet :15/:27/:37 | fetch 拒绝、正文读取拒绝、读取成功三个可达出口；键均为 ok/status/finalUrl/redirectedOffDomain/errorKind/headers | 三 return 无 body；全文 `\bbody\b` 命中 0 |
| httpGet :9、:24-36、:45-47 | timer 在 fetch 前创建；await res.text 在内层 try 中；AbortError 在 fetch 与读正文两处均映射 timeout；最后 finally 才清 timer | B19 未回退，stallBody/abortBody 集成用例实跑通过 |
| sameOrigin :63-65 | 唯一调用 :41 在 fetch/text 成功后，直比 URL origin | 无 try/catch，B21 未回退 |
| decideAction :8-34 | routes :33 只放行 disable/normal；disable 路径先返回，其余 normal 显式 :34 return；normal 状态幂等判定只在 :25 | 无 unknown_action、无多余动作枚举，B17/B20 未回退 |
| background :147-151 | 仅 :148/:149/:150 三条 return；唯一调用 buttonStyle :156，mainColor :143-145 + :154 早退排除 normal；暗色两可达 kind 各先返回 | 无不可达暗色尾部；没有为尾部造消费者 |
| config readConfigFile | ENOENT 为空配置边界；其它读错误及 JSON 解析错误抛出；file/env/default 输入实际存在 | 有可达输入，非未来回退 |
| collectHeaders :52-57 | 平台响应可以缺头；缺值为空串、布尔证据严格比较；retryAfter 进入 runner :78 | 当前 HTTP 边界 |
| parseHomepageUrl :23-32 | 外部 finalUrl 中不可解码百分号触发 URIError→null，158 专用单测实跑通过 | 保留 try/catch；不能套用 sameOrigin 的上游保证 |
| runner ctx.nowMs / acc.lastCheckedAt | 省略 ctx 与未查过账号均有当前调用形态；对应 :27/:66/:101/:105 | 有实际输入来源 |
| runner checkArchivedAccounts :108-119 | fetchGet 注入为当前测试接缝，抛错落 traces，填表 seq560 plan(3) 明写失败不影响主流程 | 不把该 plan 原文冒充 GM-239 原文 |
| query :13/:24/:27/:47 | 无 health、无账号故障、无事件 detail 均为实际读模型形态 | 缺省可达 |
| commitAction :42-45 | save 注入是实际持久化边界；DB RAISE 和 save 抛错均有真实用例 | 失败出口可达 |
| http/stream/main/SourceButtons 的边界处理 | 请求 JSON、路由错误、静态文件缺失、断开 SSE、启动磁盘检查、用户尚未悬停、动作请求失败均有当前触发路径 | 不新增校验，不恢复已删回退 |

### 表 C：tokens 全部 19 叶

| 叶路径 | 值 | 读取链 | 结论 |
|---|---|---|---|
| colors.light.primary | "#1976D2" | theme.js:22/23 → themeOptions palette.primary（:9-14） | 有实际读取 |
| colors.light.background | "#FFFFFF" | theme.js:22/23 → themeOptions palette.background（:9-14） | 有实际读取 |
| colors.light.surface | "#FFFFFF" | theme.js:22/23 → themeOptions palette.surface（:9-14） | 有实际读取 |
| colors.light.appBar | "#FFFFFF" | theme.js:22/23 → themeOptions palette.appBar（:9-14） | 有实际读取 |
| colors.light.text | "#000000" | SourceButtons.vue:100 → cssVars/style/CSS | 有实际读取 |
| colors.light.border | "rgba(0, 0, 0, 0.2)" | SourceButtons.vue:102 → cssVars/style/CSS | 有实际读取 |
| colors.dark.primary | "#1976D2" | theme.js:22/23 → themeOptions palette.primary（:9-14） | 有实际读取 |
| colors.dark.background | "#121212" | theme.js:22/23 → themeOptions palette.background（:9-14） | 有实际读取 |
| colors.dark.surface | "#1E1E1E" | theme.js:22/23 → themeOptions palette.surface（:9-14） | 有实际读取 |
| colors.dark.appBar | "#1E1E1E" | theme.js:22/23 → themeOptions palette.appBar（:9-14） | 有实际读取 |
| colors.dark.text | "#FFFFFF" | SourceButtons.vue:99 → cssVars/style/CSS | 有实际读取 |
| colors.dark.border | "rgba(255, 255, 255, 0.3)" | SourceButtons.vue:103 → cssVars/style/CSS | 有实际读取 |
| accountButtons.stateBorderWidthPx | 2 | SourceButtons.vue:77 → 模板样式/DOM | 有实际读取 |
| accountButtons.secondaryDotSizePx | 6 | SourceButtons.vue:78 → 模板样式/DOM | 有实际读取 |
| accountButtons.fault.main | "#A54438" | SourceButtons.vue:75 → 模板样式/DOM | 有实际读取 |
| accountButtons.identityPending.main | "#66509B" | SourceButtons.vue:76 → 模板样式/DOM | 有实际读取 |
| accountButtons.light.background | "#FFFFFF" | SourceButtons.vue:148 → 模板样式/DOM | 有实际读取 |
| accountButtons.dark.faultBackground | "#3A2320" | SourceButtons.vue:149 → 模板样式/DOM | 有实际读取 |
| accountButtons.dark.identityBackground | "#2A2438" | SourceButtons.vue:150 → 模板样式/DOM | 有实际读取 |

`spacing.unitPx`、`sizes.panelWidthPx`、`accountButtons.dark.background` 均不存在。颜色的 palette 参数链是实际 themeOptions 调用；CSS 变量通过模板 style 和 scoped CSS 进入 DOM，不能以没有完整 tokens 成员链误报零读取。

### 表 D：config 六字段

| 返回键 | 实际读者/用途 | 判定 |
|---|---|---|
| host | main.js:44 listen、:45 访问地址 | 有读者 |
| port | main.js:44/45 | 有读者 |
| dataDir | config.test.js:12 等；同一 dataDir 局部值在 config.js:31/32 派生 dbFile/libraryRoot | 返回层有测试读者；派生事实未复制 |
| dbFile | main.js:13 openDatabase | 有读者 |
| libraryRoot | library/routes.js 的服务装配及配置测试 | 有读者 |
| staticRoot | main.js:43 createHandler | 有读者 |

返回对象只有这六键；无 platformBaseUrl。:26/:29/:32 的 env→file→default 是三个当前配置来源，并非未来兼容入口。

### 表 E：返回对象逐键找读者

当前候选按“`return {…}` / `resolve({…})`，只数该对象第一层键”的可重复口径，**60 个对象、214 个键、10 个 spread**。逐键列在下表；空对象占对象数而不增加键数。该口径不是候选 r13 时点的 215/98 历史统计，不能以 98−8=90 代替本轮扫描。对返回变量 repo、隐式箭头对象、嵌套 event/health/audit 再单列核查。表内 T 表示既有测试读取；没有把 T 写成产品消费。

| 键序号 | 返回位置 | 函数/方法 | 键 | 同源读者或明确登记 |
|---|---|---|---|---|
| 1 | src/server/account-health/faults.js:19 | entry | issue | repository.js:112 故障关联 |
| 2 | src/server/account-health/faults.js:19 | entry | eventType | repository.js:120 |
| 3 | src/server/account-health/faults.js:19 | entry | at | repository.js:121 |
| 4 | src/server/account-health/faults.js:19 | entry | voided | repository.js:122 |
| 5 | src/server/account-health/faults.js:19 | entry | detail | repository.js:123 |
| 6 | src/server/account-health/faults.js:25 | recordTrusted404 | state | probe-runner.js:51；faults.test.js:27/28 |
| 7 | src/server/account-health/faults.js:25 | recordTrusted404 | issue | T faults.test.js:38（不可信分支）；同类返回契约 |
| 8 | src/server/account-health/faults.js:25 | recordTrusted404 | created | T faults.test.js:37/80 |
| 9 | src/server/account-health/faults.js:30 | recordTrusted404 | state | probe-runner.js:51；faults.test.js:27/28 |
| 10 | src/server/account-health/faults.js:30 | recordTrusted404 | issue | T faults.test.js:38（不可信分支）；同类返回契约 |
| 11 | src/server/account-health/faults.js:30 | recordTrusted404 | created | T faults.test.js:37/80 |
| 12 | src/server/account-health/faults.js:33 | recordTrusted404 | state | probe-runner.js:51；faults.test.js:27/28 |
| 13 | src/server/account-health/faults.js:33 | recordTrusted404 | issue | T faults.test.js:38（不可信分支）；同类返回契约 |
| 14 | src/server/account-health/faults.js:33 | recordTrusted404 | created | T faults.test.js:37/80 |
| 15 | src/server/account-health/faults.js:48 | resolveIssue | faults | repository.js:76/87/101，query.js:17/22 |
| 16 | src/server/account-health/faults.js:48 | resolveIssue | events | repository.js:111，query.js:18 |
| 17 | src/server/account-health/faults.js:65 | appendVoidedAudit | events | repository.js:111，query.js:18 |
| 18 | src/server/account-health/human-actions.js:10 | decideAction | noop | commitAction :41 的 decided.noop |
| 19 | src/server/account-health/human-actions.js:19 | decideAction | next | commitAction :43；human-actions.test.js |
| 20 | src/server/account-health/human-actions.js:19 | decideAction | event | T human-actions.test.js:34/84 的 event.action |
| 21 | src/server/account-health/human-actions.js:19 | decideAction | hideButton | T human-actions.test.js:30；无产品读取，既有M5登记 |
| 22 | src/server/account-health/human-actions.js:25 | decideAction | noop | commitAction :41 的 decided.noop |
| 23 | src/server/account-health/human-actions.js:34 | decideAction | next | commitAction :43；human-actions.test.js |
| 24 | src/server/account-health/human-actions.js:34 | decideAction | event | T human-actions.test.js:34/84 的 event.action |
| 25 | src/server/account-health/human-actions.js:34 | decideAction | hideButton | T human-actions.test.js:30；无产品读取，既有M5登记 |
| 26 | src/server/account-health/human-actions.js:41 | commitAction | applied | routes.js:58/64 |
| 27 | src/server/account-health/human-actions.js:41 | commitAction | reason | routes.js:65 |
| 28 | src/server/account-health/human-actions.js:41 | commitAction | record | routes.js:67-69 |
| 29 | src/server/account-health/human-actions.js:45 | commitAction | applied | routes.js:58/64 |
| 30 | src/server/account-health/human-actions.js:45 | commitAction | reason | routes.js:65 |
| 31 | src/server/account-health/human-actions.js:45 | commitAction | record | routes.js:67-69 |
| 32 | src/server/account-health/human-actions.js:45 | commitAction | error | routes.js:66 |
| 33 | src/server/account-health/human-actions.js:47 | commitAction | applied | routes.js:58/64 |
| 34 | src/server/account-health/human-actions.js:47 | commitAction | record | routes.js:67-69 |
| 35 | src/server/account-health/human-actions.js:56 | applyProbeResult | voided | probe-runner.js:36 |
| 36 | src/server/account-health/human-actions.js:56 | applyProbeResult | record | probe-runner.js:44 |
| 37 | src/server/account-health/human-actions.js:56 | applyProbeResult | audit | probe-runner.js:39 → appendVoidedAudit |
| 38 | src/server/account-health/human-actions.js:79 | applyProbeResult | voided | probe-runner.js:36 |
| 39 | src/server/account-health/human-actions.js:79 | applyProbeResult | record | probe-runner.js:44 |
| 40 | src/server/account-health/human-actions.js:88 | recoverByProbe | state | probe-runner.js:47 → repository.putRecord :42 |
| 41 | src/server/account-health/human-actions.js:88 | recoverByProbe | version | probe-runner.js:47 → repository.putRecord :43 |
| 42 | src/server/account-health/probe-plan.js:36 | initialPlan | version | T probe-plan.test.js:39；计划持久化 |
| 43 | src/server/account-health/probe-plan.js:36 | initialPlan | stage | planAfterVerdict :91；stageIntervalMs；T probe-plan.test |
| 44 | src/server/account-health/probe-plan.js:36 | initialPlan | anchorAt | T probe-plan.test.js:36/37/54/65/116；actions.test 持久化读回 |
| 45 | src/server/account-health/probe-plan.js:36 | initialPlan | nextDueAt | routes.js:69；probe-plan.test 多个排期断言 |
| 46 | src/server/account-health/probe-plan.js:36 | initialPlan | lastVerdict | T probe-plan.test.js:66/78、runner.test.js:51/57 持久化读回 |
| 47 | src/server/account-health/probe-plan.js:36 | initialPlan | normalSince | withinCooldown :104；T actions.test.js:60/169 |
| 48 | src/server/account-health/probe-plan.js:36 | initialPlan | pending | T human-actions.test.js:115；计划JSON持久化 |
| 49 | src/server/account-health/probe-plan.js:63 | planAfterCatchup | stage | planAfterVerdict :91；stageIntervalMs；T probe-plan.test |
| 50 | src/server/account-health/probe-plan.js:63 | planAfterCatchup | anchorAt | T probe-plan.test.js:36/37/54/65/116；actions.test 持久化读回 |
| 51 | src/server/account-health/probe-plan.js:63 | planAfterCatchup | nextDueAt | routes.js:69；probe-plan.test 多个排期断言 |
| 52 | src/server/account-health/probe-plan.js:63 | planAfterCatchup | lastVerdict | T probe-plan.test.js:66/78、runner.test.js:51/57 持久化读回 |
| 53 | src/server/account-health/probe-plan.js:86 | planAfterVerdict | lastVerdict | T probe-plan.test.js:66/78、runner.test.js:51/57 持久化读回 |
| 54 | src/server/account-health/probe-plan.js:86 | planAfterVerdict | nextDueAt | routes.js:69；probe-plan.test 多个排期断言 |
| 55 | src/server/account-health/probe-plan.js:89 | planAfterVerdict | lastVerdict | T probe-plan.test.js:66/78、runner.test.js:51/57 持久化读回 |
| 56 | src/server/account-health/probe-plan.js:89 | planAfterVerdict | nextDueAt | routes.js:69；probe-plan.test 多个排期断言 |
| 57 | src/server/account-health/probe-plan.js:92 | planAfterVerdict | stage | planAfterVerdict :91；stageIntervalMs；T probe-plan.test |
| 58 | src/server/account-health/probe-plan.js:92 | planAfterVerdict | anchorAt | T probe-plan.test.js:36/37/54/65/116；actions.test 持久化读回 |
| 59 | src/server/account-health/probe-plan.js:92 | planAfterVerdict | nextDueAt | routes.js:69；probe-plan.test 多个排期断言 |
| 60 | src/server/account-health/probe-plan.js:92 | planAfterVerdict | lastVerdict | T probe-plan.test.js:66/78、runner.test.js:51/57 持久化读回 |
| 61 | src/server/account-health/probe-runner.js:41 | deliverResult | voided | T runner.test、actions.test 的迟到结果断言 |
| 62 | src/server/account-health/probe-runner.js:41 | deliverResult | record | T runner.test.js:219 等；与 runProbe 返回链同源 |
| 63 | src/server/account-health/probe-runner.js:60 | deliverResult | voided | T runner.test、actions.test 的迟到结果断言 |
| 64 | src/server/account-health/probe-runner.js:60 | deliverResult | record | T runner.test.js:219 等；与 runProbe 返回链同源 |
| 65 | src/server/account-health/probe-runner.js:69 | runProbe | skipped | T runner.test.js 冷却暂停用例 |
| 66 | src/server/account-health/probe-runner.js:69 | runProbe | record | T runner.test 冷却/记录断言 |
| 67 | src/server/account-health/probe-runner.js:122 | checkArchivedAccounts | decisions | T runner.test.js:171，归档恢复决策 |
| 68 | src/server/account-health/probe-runner.js:122 | checkArchivedAccounts | traces | T runner.test.js:172，失败留痕 |
| 69 | src/server/account-health/probe-runner.js:122 | checkArchivedAccounts | intervalMs | T runner.test.js:173；B04调度接收登记 |
| 70 | src/server/account-health/probe-runner.js:125 | createProbeRunner | runProbe | services.runner.runProbe → runner.test/actions.test/m3-env 的真实调用 |
| 71 | src/server/account-health/probe-runner.js:125 | createProbeRunner | deliverResult | services.runner.deliverResult → runner.test/actions.test/m3-env 的真实调用 |
| 72 | src/server/account-health/probe-runner.js:125 | createProbeRunner | checkArchivedAccounts | services.runner.checkArchivedAccounts → runner.test/actions.test/m3-env 的真实调用 |
| 73 | src/server/account-health/probe-verdict.js:22 | classifyObservation | verdict | probe-runner.js:77/111 分类结果解构 |
| 74 | src/server/account-health/probe-verdict.js:22 | classifyObservation | reason | probe-runner.js:77 → observation.reason :89；分类单测 |
| 75 | src/server/account-health/probe-verdict.js:41 | classifyObservation | verdict | probe-runner.js:77/111 分类结果解构 |
| 76 | src/server/account-health/probe-verdict.js:41 | classifyObservation | reason | probe-runner.js:77 → observation.reason :89；分类单测 |
| 77 | src/server/account-health/repository.js:32 | getRecord | accountId | putRecord :40；runner/human-actions 的账号归属 |
| 78 | src/server/account-health/repository.js:32 | getRecord | state | human-actions/SourceButtons状态；putRecord :42 |
| 79 | src/server/account-health/repository.js:32 | getRecord | version | runner :71、human-actions :55；putRecord :43 |
| 80 | src/server/account-health/repository.js:32 | getRecord | plan | human-actions :72/95、putRecord :44；持久化读回 |
| 81 | src/server/account-health/repository.js:33 | getRecord | accountId | putRecord :40；runner/human-actions 的账号归属 |
| 82 | src/server/account-health/repository.js:33 | getRecord | state | human-actions/SourceButtons状态；putRecord :42 |
| 83 | src/server/account-health/repository.js:33 | getRecord | version | runner :71、human-actions :55；putRecord :43 |
| 84 | src/server/account-health/repository.js:33 | getRecord | plan | human-actions :72/95、putRecord :44；持久化读回 |
| 85 | src/server/account-health/repository.js:68 | getFaultState | faults | query.js:17/22；runner.js:29 |
| 86 | src/server/account-health/repository.js:68 | getFaultState | events | query.js:18；仓储/故障单测 |
| 87 | src/server/account-health/routes.js:13 | createAccountHealthServices | repo | createAccountHealthRoutes :23、main.js:39 |
| 88 | src/server/account-health/routes.js:13 | createAccountHealthServices | runner | runner.test/actions.test/m3-env 的 services.runner 调用 |
| 89 | src/server/account-health/routes.js:13 | createAccountHealthServices | clock | createAccountHealthRoutes :23/24 |
| 90 | src/server/account-health/routes.js:13 | createAccountHealthServices | publish | createAccountHealthRoutes :23/59 |
| 91 | src/server/account-health/routes.js:63 | <anonymous> | applied | SourceButtons.vue:180；actions.test |
| 92 | src/server/account-health/routes.js:63 | <anonymous> | reason | SourceButtons.vue:186；actions.test |
| 93 | src/server/account-health/routes.js:63 | <anonymous> | detail | SourceButtons.vue:186；DB失败E2E |
| 94 | src/server/account-health/routes.js:63 | <anonymous> | state | T actions.test 的 HTTP r.body.state |
| 95 | src/server/account-health/routes.js:63 | <anonymous> | version | T actions.test.js:18 等 HTTP版本断言 |
| 96 | src/server/account-health/routes.js:63 | <anonymous> | nextDueAt | T actions.test 的 HTTP计划排期断言 |
| 97 | src/server/account-health/routes.js:79 | <anonymous> | faults | T actions.test.js:100 等 g.body.faults |
| 98 | src/server/artist-panel/query.js:43 | <anonymous> | health | SourceButtons.vue:119/126 的 a.health |
| 99 | src/server/artist-panel/query.js:52 | <anonymous> | artistId | query.js:70；library/removal.test 的 row.artistId |
| 100 | src/server/artist-panel/query.js:52 | <anonymous> | name | T identity/routes.test.js:188 |
| 101 | src/server/artist-panel/query.js:52 | <anonymous> | status | T identity/routes.test.js:189 |
| 102 | src/server/artist-panel/query.js:52 | <anonymous> | selected | 无当前产品/测试读取；按既有裁定保留并移交B03-01 |
| 103 | src/server/artist-panel/query.js:52 | <anonymous> | formerNames | 面板行无读取；hoverNames同名读取不是本对象，既有裁定保留 |
| 104 | src/server/artist-panel/query.js:52 | <anonymous> | platformNames | 面板行无读取；hoverNames同名读取不是本对象，既有裁定保留 |
| 105 | src/server/artist-panel/query.js:52 | <anonymous> | accounts | web/main.js:28；identity/routes.test.js:190/191 |
| 106 | src/server/artist-panel/query.js:52 | <anonymous> | pendingArchive | T identity/repository.test.js:163 |
| 107 | src/server/artist-panel/query.js:72 | listArtistPanel | artists | web/main.js:28；面板/删除/搜索集成测试 |
| 108 | src/server/artist-panel/query.js:72 | listArtistPanel | counts | T schema-negative.test.js:74/93 只读 counts.total；嵌套 shown 另见阻断B01 |
| 109 | src/server/artist-panel/stream.js:14 | createEventStream | subscribe | artist-panel/routes.js:27 raw SSE |
| 110 | src/server/artist-panel/stream.js:14 | createEventStream | publish | main.js:26 与夹具发布事件 |
| 111 | src/server/artist-panel/stream.js:14 | createEventStream | subscriberCount | T account-health/sse.test.js:69 |
| 112 | src/server/artist-panel/stream.js:14 | createEventStream | close | T account-health/sse.test.js:33/58 |
| — | src/server/config.js:13 | readConfigFile | {} | 空对象；无键，仍计对象数 |
| 113 | src/server/config.js:27 | loadConfig | host | main.js:44/45 |
| 114 | src/server/config.js:27 | loadConfig | port | main.js:44/45 |
| 115 | src/server/config.js:27 | loadConfig | dataDir | T config.test.js:12 等；派生dbFile/libraryRoot |
| 116 | src/server/config.js:27 | loadConfig | dbFile | main.js:13 |
| 117 | src/server/config.js:27 | loadConfig | libraryRoot | library/routes.js装配；config.test |
| 118 | src/server/config.js:27 | loadConfig | staticRoot | main.js:43 |
| 119 | src/server/platform/http-get.js:15 | httpGet | ok | T runner.test.js:339/367 真实httpGet观察；非产品读取 |
| 120 | src/server/platform/http-get.js:15 | httpGet | status | probe-verdict.js:14/20/24；runner.js:89 |
| 121 | src/server/platform/http-get.js:15 | httpGet | finalUrl | probe-verdict.js:28 |
| 122 | src/server/platform/http-get.js:15 | httpGet | redirectedOffDomain | probe-verdict.js:16 |
| 123 | src/server/platform/http-get.js:15 | httpGet | errorKind | probe-verdict.js:13 |
| 124 | src/server/platform/http-get.js:15 | httpGet | headers | probe-verdict.js:21/30/34/38；runner.js:78 |
| 125 | src/server/platform/http-get.js:27 | httpGet | ok | T runner.test.js:339/367 真实httpGet观察；非产品读取 |
| 126 | src/server/platform/http-get.js:27 | httpGet | status | probe-verdict.js:14/20/24；runner.js:89 |
| 127 | src/server/platform/http-get.js:27 | httpGet | finalUrl | probe-verdict.js:28 |
| 128 | src/server/platform/http-get.js:27 | httpGet | redirectedOffDomain | probe-verdict.js:16 |
| 129 | src/server/platform/http-get.js:27 | httpGet | errorKind | probe-verdict.js:13 |
| 130 | src/server/platform/http-get.js:27 | httpGet | headers | probe-verdict.js:21/30/34/38；runner.js:78 |
| 131 | src/server/platform/http-get.js:37 | httpGet | ok | T runner.test.js:339/367 真实httpGet观察；非产品读取 |
| 132 | src/server/platform/http-get.js:37 | httpGet | status | probe-verdict.js:14/20/24；runner.js:89 |
| 133 | src/server/platform/http-get.js:37 | httpGet | finalUrl | probe-verdict.js:28 |
| 134 | src/server/platform/http-get.js:37 | httpGet | redirectedOffDomain | probe-verdict.js:16 |
| 135 | src/server/platform/http-get.js:37 | httpGet | errorKind | probe-verdict.js:13 |
| 136 | src/server/platform/http-get.js:37 | httpGet | headers | probe-verdict.js:21/30/34/38；runner.js:78 |
| 137 | src/server/platform/http-get.js:51 | collectHeaders | accountUid | probe-verdict.js:34 |
| 138 | src/server/platform/http-get.js:51 | collectHeaders | pageKind | probe-verdict.js:30 |
| 139 | src/server/platform/http-get.js:51 | collectHeaders | isHomepage | probe-verdict.js:21 |
| 140 | src/server/platform/http-get.js:51 | collectHeaders | requiresLogin | probe-verdict.js:38 |
| 141 | src/server/platform/http-get.js:51 | collectHeaders | retryAfter | probe-runner.js:78 |
| 142 | src/server/platform/profile.js:29 | parseHomepageUrl | platform | sameAccount :39 → probe-verdict :29 |
| 143 | src/server/platform/profile.js:29 | parseHomepageUrl | stableUid | sameAccount :40 → probe-verdict :29 |
| 144 | src/web/artist-panel/SourceButtons.vue:92 | data | dark | 模板:2/:30；background :148 |
| 145 | src/web/artist-panel/SourceButtons.vue:92 | data | hoverId | 模板:15/16；hoverAccount :113 |
| 146 | src/web/artist-panel/SourceButtons.vue:92 | data | menu | 模板:39-63；act :173 |
| 147 | src/web/artist-panel/SourceButtons.vue:92 | data | detailOpen | 模板:52/54，openMenu :163 |
| 148 | src/web/artist-panel/SourceButtons.vue:92 | data | actionError | 模板:65，act :172/186/189 |
| 149 | src/web/artist-panel/SourceButtons.vue:97 | cssVars | --sb-dark-bg | 模板 :2 的 cssVars → scoped CSS var(--sb-dark-bg) → E2E DOM |
| 150 | src/web/artist-panel/SourceButtons.vue:97 | cssVars | --sb-dark-text | 模板 :2 的 cssVars → scoped CSS var(--sb-dark-text) → E2E DOM |
| 151 | src/web/artist-panel/SourceButtons.vue:97 | cssVars | --sb-light-text | 模板 :2 的 cssVars → scoped CSS var(--sb-light-text) → E2E DOM |
| 152 | src/web/artist-panel/SourceButtons.vue:97 | cssVars | --sb-light-surface | 模板 :2 的 cssVars → scoped CSS var(--sb-light-surface) → E2E DOM |
| 153 | src/web/artist-panel/SourceButtons.vue:97 | cssVars | --sb-border-light | 模板 :2 的 cssVars → scoped CSS var(--sb-border-light) → E2E DOM |
| 154 | src/web/artist-panel/SourceButtons.vue:97 | cssVars | --sb-border-dark | 模板 :2 的 cssVars → scoped CSS var(--sb-border-dark) → E2E DOM |
| 155 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | id | 模板:9/11/15/17 |
| 156 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | state | visibleAccounts :110 |
| 157 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | kind | 模板:13；mainColor :143/144 |
| 158 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | label | 模板:19 |
| 159 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | secondary | 模板:21 |
| 160 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | tooltip | 模板:33-36 |
| 161 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | issues | 模板:41-45 |
| 162 | src/web/artist-panel/SourceButtons.vue:124 | toViewModel | faults | 模板:51/59；详细记录 |
| — | src/web/artist-panel/SourceButtons.vue:154 | buttonStyle | {} | 空对象；无键，仍计对象数 |
| 163 | src/web/artist-panel/SourceButtons.vue:156 | buttonStyle | border | 模板 :14 style → computedStyle → 175-183 E2E（border） |
| 164 | src/web/artist-panel/SourceButtons.vue:156 | buttonStyle | color | 模板 :14 style → computedStyle → 175-183 E2E（color） |
| 165 | src/web/artist-panel/SourceButtons.vue:156 | buttonStyle | backgroundColor | 模板 :14 style → computedStyle → 175-183 E2E（backgroundColor） |
| 166 | src/web/artist-panel/SourceButtons.vue:159 | dotStyle | width | 模板 :23 style → 紫点DOM → 181/182 E2E（width） |
| 167 | src/web/artist-panel/SourceButtons.vue:159 | dotStyle | height | 模板 :23 style → 紫点DOM → 181/182 E2E（height） |
| 168 | src/web/artist-panel/SourceButtons.vue:159 | dotStyle | backgroundColor | 模板 :23 style → 紫点DOM → 181/182 E2E（backgroundColor） |
| 169 | tests/e2e/account-buttons.spec.js:34 | <anonymous> | color | 各E2E css() 返回对象的 color 断言 |
| 170 | tests/e2e/account-buttons.spec.js:34 | <anonymous> | borderTopColor | 各E2E css() 返回对象的 borderTopColor 断言 |
| 171 | tests/e2e/account-buttons.spec.js:34 | <anonymous> | borderTopWidth | 各E2E css() 返回对象的 borderTopWidth 断言 |
| 172 | tests/e2e/account-buttons.spec.js:34 | <anonymous> | borderTopStyle | 各E2E css() 返回对象的 borderTopStyle 断言 |
| 173 | tests/e2e/account-buttons.spec.js:34 | <anonymous> | backgroundColor | 各E2E css() 返回对象的 backgroundColor 断言 |
| 174 | tests/e2e/account-buttons.spec.js:171 | <anonymous> | bx | 同用例 :173/174 geom.bx 几何位置比较 |
| 175 | tests/e2e/account-buttons.spec.js:171 | <anonymous> | by | 同用例 :173/174 geom.by 几何位置比较 |
| 176 | tests/e2e/account-buttons.spec.js:171 | <anonymous> | bw | 同用例 :173/174 geom.bw 几何位置比较 |
| 177 | tests/e2e/account-buttons.spec.js:171 | <anonymous> | bh | 同用例 :173/174 geom.bh 几何位置比较 |
| 178 | tests/e2e/account-buttons.spec.js:171 | <anonymous> | px | 同用例 :173/174 geom.px 几何位置比较 |
| 179 | tests/e2e/account-buttons.spec.js:171 | <anonymous> | py | 同用例 :173/174 geom.py 几何位置比较 |
| 180 | tests/e2e/fixtures/m3-env.js:59 | startM3Env | api | seedAccount(env) 参数 fx.api；E2E API调用 |
| 181 | tests/e2e/fixtures/m3-env.js:59 | startM3Env | baseUrl | account-buttons.spec.js page.goto |
| 182 | tests/e2e/fixtures/m3-env.js:59 | startM3Env | db | account-buttons.spec.js:314 等 DB RAISE注入 |
| 183 | tests/e2e/fixtures/m3-env.js:59 | startM3Env | identityRepo | seedAccount(env) 参数 fx.identityRepo |
| 184 | tests/e2e/fixtures/m3-env.js:59 | startM3Env | services | account-buttons.spec.js 恢复/故障种子/读回 |
| 185 | tests/e2e/fixtures/m3-env.js:59 | startM3Env | platform | account-buttons.spec.js:253 请求零出网检查 |
| 186 | tests/e2e/fixtures/m3-env.js:59 | startM3Env | close | account-buttons.spec.js:26 afterAll关闭 |
| 187 | tests/integration/account-health/_fixture.js:77 | <anonymous> | baseUrl | m3Fixture :117 服务注入 |
| 188 | tests/integration/account-health/_fixture.js:77 | <anonymous> | requests | runner.test 时间线/请求数断言 |
| 189 | tests/integration/account-health/_fixture.js:77 | <anonymous> | set | runner/actions/E2E注册应答 |
| 190 | tests/integration/account-health/_fixture.js:90 | profileReply | status | fakePlatform 服务读取 r.status（:39-65）；profileReply传入set |
| 191 | tests/integration/account-health/_fixture.js:90 | profileReply | accountUid | fakePlatform 服务读取 r.accountUid（:39-65）；profileReply传入set |
| 192 | tests/integration/account-health/_fixture.js:90 | profileReply | pageKind | fakePlatform 服务读取 r.pageKind（:39-65）；profileReply传入set |
| 193 | tests/integration/account-health/_fixture.js:90 | profileReply | isHomepage | fakePlatform 服务读取 r.isHomepage（:39-65）；profileReply传入set |
| 194 | tests/integration/account-health/_fixture.js:127 | m3Fixture | db | actions.test DB事务失败及持久化读回 |
| 195 | tests/integration/account-health/_fixture.js:127 | m3Fixture | identityRepo | seedAccount :142 参数 fx.identityRepo |
| 196 | tests/integration/account-health/_fixture.js:127 | m3Fixture | services | runner/actions/sse 各测试真实调用 |
| 197 | tests/integration/account-health/_fixture.js:127 | m3Fixture | platform | runner/actions 应答与请求断言 |
| 198 | tests/integration/account-health/_fixture.js:127 | m3Fixture | published | sse/actions/runner事件断言 |
| 199 | tests/integration/account-health/_fixture.js:127 | m3Fixture | setNow | runner/actions 冷却及Retry-After用例 |
| 200 | tests/integration/account-health/_fixture.js:127 | m3Fixture | api | seedAccount :143 参数 fx.api；集成HTTP调用 |
| 201 | tests/integration/account-health/_fixture.js:127 | m3Fixture | START_MS | runner/actions/sse 时间断言 |
| 202 | tests/integration/account-health/_fixture.js:153 | seedAccount | accountId | runner/actions 服务调用参数及API路径 |
| 203 | tests/integration/account-health/_fixture.js:153 | seedAccount | platform | runProbe({...acc}) 参数解构 :65 |
| 204 | tests/integration/account-health/_fixture.js:153 | seedAccount | accountUid | runProbe({...acc})/profileReply 同账号证据 |
| 205 | tests/integration/account-health/_fixture.js:153 | seedAccount | homepagePath | platform.set(acc.homepagePath) 注册应答 |
| 206 | tests/integration/account-health/_fixture.js:177 | call | status | seedAccount :152、各HTTP集成状态断言 |
| 207 | tests/integration/account-health/_fixture.js:177 | call | body | seedAccount :154、各HTTP集成 r.body.* |
| 208 | tests/unit/account-health/probe-verdict.test.js:31 | obs | ok | 分类样本输入；body专门验证分类不读取正文，非产品公开返回面 |
| 209 | tests/unit/account-health/probe-verdict.test.js:31 | obs | status | 样本送 classifyObservation → 分类断言（status） |
| 210 | tests/unit/account-health/probe-verdict.test.js:31 | obs | finalUrl | 样本送 classifyObservation → 分类断言（finalUrl） |
| 211 | tests/unit/account-health/probe-verdict.test.js:31 | obs | redirectedOffDomain | 样本送 classifyObservation → 分类断言（redirectedOffDomain） |
| 212 | tests/unit/account-health/probe-verdict.test.js:31 | obs | errorKind | 样本送 classifyObservation → 分类断言（errorKind） |
| 213 | tests/unit/account-health/probe-verdict.test.js:31 | obs | headers | 样本送 classifyObservation → 分类断言（headers） |
| 214 | tests/unit/account-health/probe-verdict.test.js:31 | obs | body | 分类样本输入；body专门验证分类不读取正文，非产品公开返回面 |

嵌套/箭头/返回变量补核：

| 面 | 键 | 同源消费 |
|---|---|---|
| decideAction :19/:34 的 event | action（各一键） | human-actions.test.js:34/:84 直读 event.action；无 at/version |
| applyProbeResult :61 audit | at/accountId/reason/fromVersion/currentVersion | runner :39 传 appendVoidedAudit；faults.js:56/:62-64 按各键落审计文本/时间 |
| query :45 health | state/faults | SourceButtons.vue:126/:119；无 lastVerdict |
| httpGet :21 headers 与 collectHeaders | accountUid/pageKind/isHomepage/requiresLogin/retryAfter | probe-verdict :21/:30/:34/:38、runner :78；成功与读失败分支共用 collectHeaders |
| repository 返回 repo | getRecord/putRecord/getFaultState/putFaultState/commitHumanAction/addAction/listActions/countOpenFaults | runner :28/:55/:29/:56、routes :34/:35/:53、repo :136、actions.test 的日志/主待办断言 |
| emptyPlan/记录映射 | plan 七字段、fault 五字段、event 六字段 | 计划算法/冷却、query 故障事件关联、仓储回写、持久化回读测试；id 与 faultId 的关联在 query :17-20 |
| uncertain 箭头返回 | verdict/reason | runner :77/:111 的分类解构、分类单测 |
| query accounts 箭头投影 | id/platform/accountUid/displayName/status | health 合并、SourceButtons 和既有面板测试；不伪称所有键当前都由 UI 使用 |
| query counts | total/shown | total 被 identity/schema-negative.test.js:74/:93 读取；shown 无任何结果读者，**SR-M3-R17D-B01 阻断** |
| SourceButtons tooltip | type/reason/manual | 模板 :34-36，184 E2E |
| main 健康路由箭头 | status | server/http 与 smoke 健康检查 |

重点删除面：httpGet 三返回无 body；runner :60 只有 voided/record，但局部 faults :45/:48/:51、:56 落库和 :59 publish 完整；query 全文 lastVerdict 0，health 只有 state/faults；human-actions 两个 event 只有 action。四个文件没有新增零读者声明：

| 文件 | 绑定枚举（个） | 零读取 | 人工复核 |
|---|---|---|---|
| src/server/platform/http-get.js | parameter=5；local=3；catch=2；function=2 | 0 | controller/timer/res、collectHeaders/sameOrigin及各参数均有实际使用；两个catch err均读name |
| src/server/account-health/probe-runner.js | import=14；parameter=20；local=23；function=3；catch=1 | 0 | httpGet→17；homepageUrl→72/109；classifyObservation→77/111；applyProbeResult→31；recoverByProbe→47；autoCheckPaused→68；recordTrusted404→51；resolveIssue→48；appendVoidedAudit→39；sharedIssueId→48；HOMEPAGE_FAULT_KIND→24/65；isArchivedCheckDue→105；ARCHIVED_CHECK_INTERVAL_MS→122；parseRetryAfterMs→78 |
| src/server/artist-panel/query.js | import=2；parameter=10；local=15 | 0 | hoverNames→32；searchArtists→69 |
| src/server/account-health/human-actions.js | import=3；parameter=15；local=4；catch=1 | 0 | initialPlan→16；planAfterVerdict→72；withinCooldown→95 |

`selected`/`formerNames`/`platformNames` 三个**面板行字段仍无产品读者**。全语料 `.selected` 是 identity/routes 请求体；`names.formerNames/platformNames` 与 names.test 读取的是 hoverNames 的结果，不能冒充面板行读者。保留是已有主控裁定和跨组接收，不是本轮创造消费者。`hideButton` 唯一读取为 human-actions.test.js:30；产品显隐在 SourceButtons.vue:110 依据 state，沿既有登记留 M5，未伪造产品消费。httpGet.ok、若干诊断/测试辅助键也明确按 T 读取，未虚构产品调用。

反向加回四键验证：本轮未做（派单明确可选）。扫描只用于当前镜像；仓库、候选均没有插桩或加回字段。

## 6. 不得回退项逐项实测

| 项 | 本席实测 | 结论 |
|---|---|---|
| B16 | config 无 platformBaseUrl；repository 无 listRecords/countEvents | 未回退 |
| B17/B20 | 无 unknown_action；decideAction normal 状态判定 :25 仅一处，动作分支外 :34 显式 return；autoCheckPaused 的 :95 是冷却职责 | 未回退 |
| B18 | 179 用例 :132-142 对 fault/identity 两账号逐一断 width=2px、style=solid、对应状态色（:136-138）；无 .focus() 或焦点断言 | 未回退；有真实元素，非空断言 |
| B19 | timer :9，res.text :25 在 try/catch 内；AbortError→timeout :20/:33，finally :45-47 清理；正文停滞和断流用例均通过 | 未回退 |
| B21 | sameOrigin :63-65 无 try/catch、唯一调用 :41 | 未回退 |
| B22 | tokens 无 spacing/sizes 两节点；profile parseHomepageUrl :23-32 保留 try/catch→null | 未回退 |
| B23 | m3-env 四个导出 profileReply/seedAccount/startM3Env/seedSevenStates，无 call；_fixture :161 startServer 私有，:122 调用；:171 call 仍是原始导出 | 未回退 |
| B24 | SourceButtons background 仅三 return :148/:149/:150；tokens 无 accountButtons.dark.background | 未回退 |
| r13 六删 | fakePlatform 返回 baseUrl/requests/set，无 clear；m3Fixture 返回 db/identityRepo/services/platform/published/setNow/api/START_MS 八键，无 dir/stream/clock/publish/routes | 未回退，内部绑定仍供关闭/装配使用 |
| r13b 三删 | commitAction :47 无 event；deliverResult :41 无 audit；seedAccount :153 返回 accountId/platform/accountUid/homepagePath 四键、无 artistId | 未回退；局部 artistId 仍在请求体 :146 使用 |

## 7. seq 覆盖、越界及六条原件抽查

本席解析 §5.3：42 行、42 唯一 seq，恰为 144—184 加 560；与 ledger 的 ID 对应错误 0、缺项 0。196 条整个 B03 的最终完成不是本候选声称的范围，本报告只审本次 M3 的 42 条及已登记接缝。

PENDING 清单在候选 :277-279 继续保留：150、151 部分、154、155、158、179 焦点、180、183。派单中“158 焦点”的写法没有被用于替原件改编号：158 为平台稳定标识细则，焦点框实际属于 179，已直接核 G-CAND-187。150/154/158 在 §5.3 明写 PENDING；155 该表备注空，但 §2.4-6 与 probe-verdict 注释仍保留未决面，不将空备注解释为已决。180/183 测试只核既定主色、边框和暗底类别，没有锁定暗底 Hex 或阅读性阈值。151 的明确 Retry-After 与七天节奏已实现部分不扩成其它退避算法已决。

候选 :5636 与 :5646-5647 明写移交不写成已实现；144→B02 与 184→M4 均未冒充闭环。首部 :3 仍写“本候选未宣布 PASS”。`[选择]` 词面实数 8，位置为 116/249/251/538/1156/1161/2055/2058，未找到本轮新增工程选择条目。已删除历史候选不作字节比较来源，故不伪称独立复现了“历轮选择逐字不变”。

以下均直接打开 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` JSON 找 id，对象与规则账对应记录逐字相等；没有只拿 ledger 代替原件。

| seq / ID | 原件定位 | 候选核对结果 |
|---|---|---|
| 510 / G-CAND-531 | G_CURRENT_EFFECTIVE_CLEAN.json:4661 | 原件要求真实已选总数与合法筛选交集，不要求当前必须暴露行级 selected；候选 :135/:5507 只作数据面依据，明确 119/543/568/571 不是返回要求，未写宽 |
| 560 / GM-239 | GM_F01.json:1，数组第24项 | 原文仅低频复查可靠归档身份、确认后取消归档；候选把失败留痕归 fill.json plan(3)，30 天常量标为选择且不作验收条件，执行调度在 B04，未冒充原文给了30天 |
| 179 / G-CAND-187 | G_CURRENT_EFFECTIVE_CLEAN.json:1169 | 2px 状态边框与两主色已锁定；焦点展示未锁定。候选 :4803 与 E2E :132-142 没有把焦点排除条件立为验收门槛 |
| 183 / G-CAND-191 | G_CURRENT_EFFECTIVE_CLEAN.json:1193 | 保留暗底类别、主色及2px边框；暗底具体Hex/实际可读性未锁。候选 tokens 是实现取值，E2E :199-214 不把该Hex或对比度数值锁成规则 |
| 144 / G-CAND-151 | G_CURRENT_EFFECTIVE_CLEAN.json:954 | 真正原平台主页不可用探活模板冒充。当前无href，§6.4-1 登记 B02，右键只正常/停用，未把左键未交付改成已实现 |
| 184 / G-CAND-192 | G_CURRENT_EFFECTIVE_CLEAN.json:1199 | 悬停类型/真实原因/人工状态、详细记录进入F13；候选 §6.4-2 把宿主移交 M4，UI 明示尚待M4而非已有F13，缺原因不编造 |

## 8. 一审三条非阻断的独立判法

| 编号 | 独立实测 | 判法与理由 |
|---|---|---|
| R17D-N-01 | 候选 :67/:5440/:5582 仍写 startServer 同模块 :126；镜像 _fixture :126 为 `});`，真实调用在 :122 | **可接受为非阻断**。测试夹具私有性、同模块调用事实可独立复现；:5495 已正确给 :122，不改变导出面、测试行为、判定或跨批事实。残留是重复说明的定位笔误，不是本轮四产品文件的当前定位错误 |
| R17D-N-02 | 8个逻辑键确为 selected/formerNames/platformNames/body/faults/lastVerdict/event.at/event.version；98−8算术等于90；98原始归因口径无法从当前字节还原 | **可接受为非阻断**。历史汇总不充当本轮通过证据；本席已重新逐键枚举当前60/214/10及补充嵌套面，不依赖90证明无缺项。新发现 counts.shown 另以B01阻断，不能把它算入“余90均有读者”的空泛结论。不能把“算术成立”写成“98原始集合已复现” |
| R17D-N-03 | http-get :61 注释 :27 失效，实际 await res.text 在 :25，:13 fetch 仍正确；候选 :5624 已登记 owner=S4 | **可接受为非阻断**。这是已明示且已登记的注释定位债，不改变计时/异常控制流与真实语句定位；本席完全按实际代码取证，未让注释充当功能或上游保证的唯一证明。不要求本轮整改 |

## 9. 五项逐项独立结论

1. **功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。——通过。** 42条无遗漏，277/20/1独立全绿、build通过；PENDING和144/184移交如实保留，通过只适用于本候选已裁定的M3范围，不宣布跨批完成。
2. **模块化：依赖单向，职责分层，领域可脱离 UI 测试。——通过。** 分类、排期、人工决策、故障归并、持久化和编排各有既有职责；域不反向依赖UI；node套件独立运行，依赖方向/出网守卫通过。
3. **禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。——通过。** 当前四处收窄在既有返回位置；没有为无用面建立旁路或假读者。迁移声明与依赖/表结构守卫一致，没有本轮新增迁移修缮。
4. **禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。——不通过。** r16-B01—B04收窄落实，四文件无新增零读者局部绑定；但嵌套返回键 counts.shown 仍无消费者，见本报告SR-M3-R17D-B01。既有三行字段与hideButton的保留现状如实登记，不把它们误作本项新阻断。
5. **必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。——通过。** 四处删除未把字段保留转化为调用方耦合；仍由各职责计算状态/版本/故障，读取面按本地记录投影。注释行号与既有hideButton等已登记债不作为本轮新增机制；没有借整改增加第二事实源。

## 10. 未核验项与证据限制

- 不存在于当前候选层的历史 r13/r16/r17/r17b 字节、先前FAIL/PASS判别、31文件相对r16不变，以及历轮选择原文逐字不变，未读取历史镜像复算；本轮35文件只以当前表/抽块/镜像三向全等作证。
- 未复现历史脚本的98个未归因键集合；当前扫描的214键是明确口径下本席的新统计，不冒充历史215。
- 可选“加回四键再扫”未做。静态AST枚举需要人工核跨函数/JSON/Vue消费，不能宣称一段扫描器自动证明所有语义。
- 本次按要求抽查6条至原件，没有把42条规则的全部原文重审伪称为已完成。其余seq做了ID/范围机械核对和当前用例运行；真实平台主页、B04调度、M4/F13接收尚不在本轮验收闭环。
- 没有连接真实平台、生产实例、数据库或账号凭据；E2E均走本地夹具。没有对实际可读性作人工视觉验收，也没有把PENDING项补成门槛。
- §2.3 引用已删除r6候选的S1—S14原文仍无法在当前候选内独立回放，此为既有交接登记；本轮可见8处标记已实数核对。

## 11. 收工与报告边界

收工 `git status --porcelain -- src tests`：

```text
（stdout为空）
EXITCODE=0
```

```text
FINAL_CANDIDATE_SHA256=32228096973d9490c88e24335bbc2a28897ba4ffd8155b368ecbb4acf98593bd
FINAL_CANDIDATE_BYTES=351795
FINAL_THREE_WAY=35/35
FINAL_TOTAL_BYTES=195749
FINAL_BAD=[]
```

仅新增指定二审报告；src/tests、候选和既有报告均未写入；未执行git add/commit。本报告的FAIL不写回候选首部，不替主控实施整改或后续跨批验收。
