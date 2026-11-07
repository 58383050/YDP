结论：FAIL

FIRST_REVIEW_FAIL

# B03 / M3 r17b 独立一审报告

## 0. 绑定与依据

- 候选：`artifacts/B03/candidates/m03-plan.c0e7f1d7.md`（候选层 `m03-plan.*` 计数 = 1）
- 自算 SHA256：`c0e7f1d754ba64d5c4432f6159425eb81ab9ba6f89e8d4cdc6c8f8db42232e5f`（与派单一致）
- 字节：346733（与派单一致）；UTF-8、无 BOM、LF（全文无 `\r`）
- 审核席：独立只读一审会话（brief nonce `a6e15de9-702d-40f1-85f9-e51fc58908ff`），账号 `custom:workbuddy-intl4 / deepseek-v4.1-flash-sg`
- 范围：候选全文（首部、§1—§6）+ 独立镜像 `D:/tmp/b03r17-res-01` 实跑与逐字节核对
- 依据：项目最高要求五项、`AGENTS.md` §4/§5、本轮派单必做实测 1—7
- 结论性质：一审结论，不宣布最终交付 PASS；未核验项见 §11

## 1. 开工 `git status --porcelain -- src tests`

```
（空）
```

## 2. 镜像与三向字节

- 镜像 `D:/tmp/b03r17-res-01`：`git ls-files -z` 取 459 个跟踪文件逐字节复制（无仓库 `dist/`；`node_modules` 以 junction 指向仓库，只读使用）。
- 候选 §4 的 35 块按「开栏行末起、闭栏行首前止」抽取，写为镜像对应路径（原始字节，LF、无 BOM）。
- 三向（§3 表 35 行 / §4 抽块 / 镜像读回）：**35/35 全等**；**合计 195749 B**；§4 内表外块 **0**（§5 的 38 个日志围栏不在 §4 范围）。
- 说明：§3 表头文字写「合计 195946 字节」，与同表 35 行实测合计 195749 不符——见 §8 FR-02。

| # | 文件 | §3 | §4 | 镜像 | SHA256(前12) | 判定 |
|---:|---|---:|---:|---:|---|---|
| 1 | src/server/account-health/faults.js | 4480 | 4480 | 4480 | 2c6d4e3a3b9d | EQ |
| 2 | src/server/account-health/human-actions.js | 5678 | 5678 | 5678 | 87d728e37886 | EQ |
| 3 | src/server/account-health/probe-plan.js | 4752 | 4752 | 4752 | c14b2f4b50c0 | EQ |
| 4 | src/server/account-health/probe-runner.js | 6665 | 6665 | 6665 | 2e7d6e9a2954 | EQ |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 2982 | 2982 | 1faacf50feec | EQ |
| 6 | src/server/account-health/repository.js | 6658 | 6658 | 6658 | 15eda3ebc24d | EQ |
| 7 | src/server/account-health/routes.js | 4315 | 4315 | 4315 | 3bf1db90fb31 | EQ |
| 8 | src/server/platform/http-get.js | 2696 | 2696 | 2696 | aba85fd709a6 | EQ |
| 9 | src/server/platform/profile.js | 2796 | 2796 | 2796 | 6abf2d35f230 | EQ |
| 10 | src/server/platform/sessions.js | 475 | 475 | 475 | 11dbd5389753 | EQ |
| 11 | src/server/artist-panel/stream.js | 1803 | 1803 | 1803 | 9d8c6cd43a9b | EQ |
| 12 | src/server/http.js | 4153 | 4153 | 4153 | 71b676c685d4 | EQ |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 2347 | 2347 | 0190b2fa521b | EQ |
| 14 | src/server/main.js | 2508 | 2508 | 2508 | f7841a7e5089 | EQ |
| 15 | src/server/artist-panel/query.js | 3645 | 3645 | 3645 | 4be57b5f5260 | EQ |
| 16 | src/server/artist-panel/routes.js | 1504 | 1504 | 1504 | 77159984297e | EQ |
| 17 | src/server/config.js | 1210 | 1210 | 1210 | f146bf1f8e0c | EQ |
| 18 | src/web/shell/tokens.json | 755 | 755 | 755 | e0ec7276a73b | EQ |
| 19 | src/web/artist-panel/SourceButtons.vue | 10550 | 10550 | 10550 | 204d025f0bf4 | EQ |
| 20 | src/web/App.vue | 873 | 873 | 873 | 2b6240a0c684 | EQ |
| 21 | src/web/main.js | 1305 | 1305 | 1305 | 59ed513e9ede | EQ |
| 22 | playwright.config.js | 997 | 997 | 997 | 6f882796550f | EQ |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326 | 6326 | 6326 | fa3a3c2b36f1 | EQ |
| 24 | tests/unit/account-health/probe-verdict.test.js | 10570 | 10570 | 10570 | 190fd27ac85e | EQ |
| 25 | tests/unit/account-health/faults.test.js | 7943 | 7943 | 7943 | ef6807028e81 | EQ |
| 26 | tests/unit/account-health/human-actions.test.js | 9338 | 9338 | 9338 | 87170b7b8fbf | EQ |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742 | 4742 | 4742 | 3df0e97b3ee5 | EQ |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156 | 4156 | 4156 | 33b60b8be634 | EQ |
| 29 | tests/unit/server/config.test.js | 2482 | 2482 | 2482 | 36c7ad2884c3 | EQ |
| 30 | tests/integration/account-health/_fixture.js | 6903 | 6903 | 6903 | 810de23ce58c | EQ |
| 31 | tests/integration/account-health/runner.test.js | 20300 | 20300 | 20300 | 19171d07c0e6 | EQ |
| 32 | tests/integration/account-health/actions.test.js | 17287 | 17287 | 17287 | 6902c29434b2 | EQ |
| 33 | tests/integration/account-health/sse.test.js | 3652 | 3652 | 3652 | f2e298543839 | EQ |
| 34 | tests/e2e/account-buttons.spec.js | 22593 | 22593 | 22593 | cfa9b8b4cb36 | EQ |
| 35 | tests/e2e/fixtures/m3-env.js | 6310 | 6310 | 6310 | 58fc13e94192 | EQ |
| 合计 | 35 文件 | 195749 | 195749 | 195749 | — | 35/35 |

## 3. 镜像内四条命令（node 直调，独立重跑）

### 3.1 `node node_modules/vite/bin/vite.js build`

```
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.51s
```

EXIT=0（stderr 仅既有 Vuetify/Sass 弃用警告；产物落在镜像 `D:/tmp/b03r17-res-01/dist/web/`，未写仓库 `dist/`）。

### 3.2 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`

```
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3694.5998
```

EXIT=0。

### 3.3 `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`

```
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (449ms)

  20 passed (14.0s)
```

EXIT=0。

### 3.4 `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`

```
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (388ms)

  1 passed (2.4s)
```

EXIT=0。

四条命令 **277 / 20 / 1 全绿、exit 全 0**，与派单期望一致；无用例因删键失败。

## 4. 五张表重扫

### 4.1 导出面（A 表）

- 实测 35 文件：**50 具名声明 + 2 重导出项 + 3 default = 55 面**（`human-actions.test.js:166` 的 `export function autoCheckPaused` 为字符串守卫，不计）。
- 50 具名面逐一在 `src/`+`tests/` 全语料找读者：**零消费 0 个**；`startServer` 已无 export、`m3-env` 重导出仅 `profileReply, seedAccount`（`call` 已删）。
- 与候选 A 表「55 面全部有当前消费方」一致。

### 4.2 不可达 return / 重复防御（D 表）

- `SourceButtons.vue background()`：3 条 return（`:148` 亮色、`:149` fault、`:150` identity），无尾部 return；唯一调用 `buttonStyle:156`，`mainColor:142-146` 对 normal 返回 null、`:153-154` 早退 → 可达输入恒有返回值。
- `human-actions.decideAction`：disable 分支返回；余下 normal **显式 return :34**；无 `unknown_action`。
- `http-get.sameOrigin`：**无 try/catch**（`:63-65` 直接比较 origin）。
- 四个改动文件未发现新增不可达 return；D 表其余行抽查（config `:10-15/:16-21`、probe-runner `:27/:66/:101/:105/:108-118`、query `:24/:27/:48`、SourceButtons `:113/:186/:188`）行号与内容相符。

### 4.3 tokens 19 叶（C 表）

- 实测 JSON 叶子 **19**：colors 12 + accountButtons 7；`accountButtons.dark.background`、`spacing.unitPx`、`sizes.panelWidthPx` 均不存在。
- 读者：colors 的 primary/background/surface/appBar（8）经 `theme.js:22-23 → themeOptions:9-14`；text/border（4）经 `SourceButtons.vue:98-103` CSS 变量；accountButtons 7 叶经 `BORDER/DOT/FAULT/IDENTITY/background()`。19/19 有读取方。

### 4.4 config 6 字段（B 表）

- 实测返回 6 字段：`host / port / dataDir / dbFile / libraryRoot / staticRoot`；**无 `platformBaseUrl`**。
- 消费方：main.js（host/port/dbFile/staticRoot）、library/routes.js（libraryRoot）、config.test（dataDir 派生与三层优先链 `:26/:29/:32`）。

### 4.5 返回对象属性（F 表，重点四对象）

- `httpGet` 三个 return：均不含 `body`；`http-get.js` 全文 `\bbody\b` 命中 **0**。
- `probe-runner.js:60`：`return { voided: false, record };`，**不含 faults**；局部 `faults`（`:45/:48/:51`）、`:56 putFaultState`、`:59 publish` 保留。
- `query.js:45-48`：health 投影仅 `state` / `faults`；全文无 `lastVerdict`。
- `human-actions.js:19/:34`：`event: { action: 'disable' }` / `{ action: 'normal' }`，无 `at`/`version`。
- 保留键 `selected`/`formerNames`/`platformNames`：`.selected` 全语料仅 `identity/routes.js`（不同对象的请求体）；`.formerNames`/`.platformNames` 仅 `query.js` 定义行与 `names.test.js` 的 `hoverNames()` 返回对象；**无产品读者、未新增假消费者**。
- 四个改动文件未见新增零读者局部变量/参数/导入（`httpGet`、`createProbeRunner`、`listArtistPanel`、`commitAction` 等「仅出现 1 次」者均为导出声明本身）。
- 215 键全表未独立重跑，见 §11。

## 5. B16—B24 与 r13/r13b 删除项逐项实测

| 项 | 实测 | 结论 |
|---|---|---|
| B16 | `config.js` 无 `platformBaseUrl`；`repository.js` 无 `listRecords`/`countEvents`，工厂 8 方法齐 | 未回退 |
| B17 / B20 | `human-actions.js` 无 `unknown_action`；normal 路径显式 `return { next, event, hideButton: false }`（:34） | 未回退 |
| B18 | `account-buttons.spec.js:132-138` 179 用例只断 `borderTopWidth='2px'` / `borderTopStyle='solid'` / 状态色；焦点框 PENDING 不设断言 | 未回退 |
| B19 | `http-get.js` 计时器 `:9` 覆盖到 `res.text()`（`:25`）；fetch catch `:14-23`、text catch `:26-36`、abort→timeout `:33` 均在；删 `let body` 后行号整体 -1（finally `:45-47`） | 未回退 |
| B21 | `sameOrigin`（`:63-65`）无 try/catch，直比 origin | 未回退 |
| B22 | tokens 无 `spacing.unitPx`/`sizes.panelWidthPx`；`profile.js parseHomepageUrl` try/catch→null（`:23-32`）保留 | 未回退 |
| B23 | `m3-env.js` 导出仅 `startM3Env/seedSevenStates` + `export { profileReply, seedAccount }`（无 `call`）；`_fixture.js startServer` 无 `export` | 未回退 |
| B24 | `background()` 3 条 return（`:148/:149/:150`），无暗色尾部；tokens 无 `accountButtons.dark.background` | 未回退 |
| r13 六删 | `fakePlatform` 无 `clear()`；`m3Fixture` 返回 8 字段（无 `dir/stream/clock/publish/routes`） | 未回退 |
| r13b 三删 | `seedAccount` 返回无 `artistId`；`commitAction` 返回无 `event`；`deliverResult` 作废分支返回无 `audit` | 未回退 |

## 6. 越界检查

- PENDING：§2.4-6 保留 150、151 部分、154、155、158、179 焦点、180、183 清单；§5.3 的 150/154/158/179 行明写「PENDING 不填 / 不作验收」，未写成已决。151/155/180/183 行无「已实现/已决」字样（仅用例映射）。
- 移交：§6.4-1（144→B02）与 §6.4-2（184→M4）均明写「不写成已实现」「不宣布闭合」。
- `[选择]`：全文计数 **8**，与「工程选择清单 8 处」一致；本轮无新增标记。
- 首部：第 3 行仍写「**本候选未宣布 PASS**」。

## 7. 行号抽查（本轮专门审核点）

镜像 `http-get.js` 共 65 行内容（split 66，末项空）。逐处用 node 读镜像字节：

| 候选引用 | 候选所述 | 镜像该行原文 | 判定 |
|---|---|---|---|
| `:22/:36/:46`（候选 :6/:120/:5461，均带「原」） | 三个 return 去掉的 `body` 键原位 | 22 `};`；36 `}`；46 `clearTimeout(timer);` | 历史引用（原位置，当前文件已无 body），不指向现存语句；按「原」可接受，**但不满足「读镜像即可定位」** |
| `:26`（候选 :6/:120） | `body = await res.text()` 改为 `await res.text()` | 26 `} catch (err) {`（`await res.text();` 在 **25**） | **错误**：当前行 26 非所述语句 |
| `:43`（候选 :4871） | `sameOrigin` 唯一调用点「仅在 fetch 成功 + res.text() 成功后执行」 | 43 `headers: collectHeaders(res.headers),`（调用在 **41**） | **错误** |
| `:25-37`（候选 :5423） | `res.text()` 的 try/catch | 25 `await res.text();` … 36 `}`，37 `return {`；try/catch 实为 **24-36** | 范围偏移（起止各 +1），含所述 catch 但夹带无关行 |
| `:55-60`（候选 :5424） | `headers.get() ?? ''`（含 `retryAfter ?? ''`） | 55 `requiresLogin…`；57 `retryAfter: headers.get('retry-after') ?? '',`；58-59 为 `};`/`}`；五个 `??` 默认实为 **52-57** | 范围偏移：只覆盖 2/5，起止不符 |
| `:64-69`（候选 :5425） | `sameOrigin` 的 try/catch→false（r8 已删） | 64 `return new URL(a).origin === new URL(b).origin;`；65 `}`；66 空；**67-69 不存在** | **错误**：当前 `sameOrigin` 为 63-65 且无 try/catch；范围越出文件尾 |

补充（同属「所有指向 http-get.js 的行号」）：

| 候选引用 | 候选所述 | 镜像实测 | 判定 |
|---|---|---|---|
| `:48—50`（候选 :120） | finally 清理 | finally **45-47**（48 为函数闭合 `}`，50 为下一函数） | **错误** |
| `:44`（候选 :5425） | `sameOrigin` 唯一调用 | 调用在 **41**；44 为 `};` | **错误** |
| `:39 / :28`（候选 :5461） | 删 body 声明后两个 return 对象位置 | 三个 return 对象起点为 **15 / 27 / 37**；39 为 `status: res.status,`，28 为 `ok: false,` | **错误** |

同一调用点在三处被写成 `:43`、`:44`、实际 `:41`——既是行号错，也是同一事实多处表示互相矛盾。

## 8. 阻断项

### FR-01（阻断，第 1 项；并第 5 项）http-get 行号引用与镜像不符

- 位置：候选 `:120`（§2.1）、`:4871`（§5.4-4）、`:5423`—`:5425`（§5.6-D）、`:5461`（§5.6-F）。
- 现象：`:26`、`:48—50`、`:43`、`:44`、`:64-69`、`:39/:28` 六类引用均不能按镜像定位到所述语句；`:25-37`、`:55-60` 起止偏移。详见 §7。
- 违反：第 1 项「本批规则逐条落地且**可验证**」——行号是方案落点与证据的唯一索引，指向错行使核对不可执行；第 5 项「同一事实不得在多处重复表示」——同一 `sameOrigin` 调用点在 `:43`/`:44`/`:41` 三种表示间矛盾。
- 复现：

```
node -e "const L=require('fs').readFileSync('D:/tmp/b03r17-res-01/src/server/platform/http-get.js','utf8').split('\n');for(const n of [22,25,26,36,41,43,44,45,46,47,55,57,63,64,65,66])console.log(n+'| '+JSON.stringify(L[n-1]))"
```

输出（节选）：

```
22| "      };"
25| "      await res.text();"
26| "    } catch (err) {"
36| "    }"
41| "      redirectedOffDomain: !sameOrigin(url, res.url),"
43| "      headers: collectHeaders(res.headers),"
44| "    };"
45| "  } finally {"
46| "    clearTimeout(timer);"
47| "  }"
55| "    requiresLogin: headers.get('x-requires-login') === '1',"
57| "    retryAfter: headers.get('retry-after') ?? '',"
63| "function sameOrigin(a, b) {"
64| "  return new URL(a).origin === new URL(b).origin;"
65| "}"
66| ""
```

### FR-02（阻断，第 1、5 项）§3 表头与「处置」列仍为 r13b 口径，与实测及 §2.1 矛盾

- 位置：候选 `:290`（表头）、`:292`（r13b 历史数字）、`:299`/`:301`/`:305`/`:312`（处置列）。
- 现象：
  1. `:290` 写「共 35 个文件，合计 **195946** 字节」，同表 35 行实测合计 **195749**；`:292` 又写 human-actions `5768→5746`、probe-runner `6695→6673`，而表内为 **5678 / 6665**（同节自相矛盾）。
  2. `:290` 写「r13b 相对 r13：修改 3 个、沿用 32 个」，而本轮 §2.1 `:118` 与 §4 实为 **4 个改动文件**（http-get.js、probe-runner.js、query.js、human-actions.js）。
  3. 处置列把 `http-get.js`（:305）与 `query.js`（:312）标为「**沿用（r9 未改）**」，与 r17 实际改动矛盾；`probe-runner.js`（:301）与 `human-actions.js`（:299）只记 r13b 删除项，未记 r17 的 `faults`/`event` 收窄。
- 违反：第 1 项（变更清单是集成与验收的索引，错误「沿用」会使集成方跳过两个必须写入的文件）；第 5 项（同一事实在 §2.1、§3 表头、§3 处置列、§4 四处重复且互相矛盾）。
- 复现：

```
node -e "const fs=require('fs');const s=fs.readFileSync('D:/program files/tools/codeg-YDP/artifacts/B03/candidates/m03-plan.c0e7f1d7.md','utf8').split('\n');let sum=0;for(let i=295;i<333;i++){const m=s[i].match(/^\|\s*\d+\s*\|[^|]+\|\s*(\d+)\s*\|/);if(m)sum+=+m[1]}console.log('table sum',sum);console.log(s[289]);console.log(s[291]);console.log(s[304]);console.log(s[311])"
```

输出：

```
table sum 195749
共 35 个文件，合计 195946 字节。SHA256 为镜像文件原始字节。r13b 相对 r13 候选（35 个文件）：修改 3 个、沿用 32 个。
r13 候选 §3 的 35 文件哈希与本镜像开工时逐一机器比对：35/35 一致（即 r13 全量沿用基线）；本轮 3 个修改文件
| 8 | src/server/platform/http-get.js | 2696 | aba85fd709a67fdf0e96d7eec927213949f84ab20322fd973d66b35a6265fd7c | 沿用（r9 未改） |
| 15 | src/server/artist-panel/query.js | 3645 | 4be57b5f52606d5bfe43580e25019dc4a57c8c76a5b4f3ed7d0344ab66d8669b | 沿用（r9 未改） |
```

## 9. 五项逐条结论

1. **功能完整**：**FAIL**。42 条 seq 映射与 277/20/1 实跑成立，但变更清单合计/处置列与行号证据失真（FR-01/FR-02），「逐条落地且可验证」不成立。
2. **模块化**：**PASS**。四个改动文件零 import 边变化；`http-get.js` 仍为唯一出网点；node 277 全绿不依赖 Vue/DOM，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：**PASS**。四处收窄均落在既有 return/函数内，无新建文件、无覆写/旁路/兼容层、无第二实现；未以补消费者保面。（§6.1 未覆盖本轮，见 N-01。）
4. **禁止给不存在的东西加判定、校验**：**PASS**。删除 `body`/`faults`/`lastVerdict`/`event.at,version` 后未新增零读者局部、参数、导入；未新增校验/回退/不可达分支；保留键未造假消费者。
5. **必须留下良好的修改空间**：**FAIL**。同一事实（35 文件合计字节、改动文件集合、sameOrigin 调用行）在 §2.1/§3/§5.4-4/§5.6 多处重复且互相矛盾，正是本项禁止的「同一事实多处表示」漂移。

## 10. 非阻断（只登记）

- N-01 `:5485-5512` §6.1「五项逐条表态」仍以 r13 为「本轮」，未对 r17/r17b 的四处收窄与删行逐条自证；建议随 FR-01/FR-02 一并改为 r17b 口径。
- N-02 `:116` §2.1 标题仍写「r13b 相对 r13 候选的改动」，与 `:118` 的「本轮（r17）改动面」并存。
- N-03 §5.1 表无 r17b 行；`:5347-5351` ㊻ 仅一行摘要，未贴四条命令原文末段（㊺ 有原文），体例不一致。
- N-04 `:5423` `:25-37`、`:5424` `:55-60` 为范围偏移（已并入 FR-01 计数，若 FR-01 修复可单独复核）。
- N-05 `:10` 首部「本轮改动范围」为 r17 口径，未写 r17b 的删行范围（仅 `:4` 一行说明）。
- N-06 `:5461` 「删 body 声明后为 :39 / :28」与 `:5465` 「其余归因 0 键 92」等计数未随删键重算口径说明（属同一 FR-01 簇）。

## 11. 未核验项

- 215 键返回对象属性全表未独立重跑（仅核 4 个改动对象与 3 个保留键；全表依赖候选 `r13-retprops-scan.mjs` 口径）。
- 全 35 文件 CFG 级「不可达 return」未重做（按候选 D 表与四个改动文件抽查）。
- r6/r7/r8 历史判别（§5.4-1—§5.4-3）未复现：历史字节已不可得，本轮不把历史报告当本轮证据。
- 候选声称的 `D:/tmp/b03r7-exec-k1/r17b-*.log` 未核（本轮以独立镜像 `D:/tmp/b03r17-res-01` 重跑替代）。
- seq→规则原件逐条回读未在本轮重做（沿用 B03 对照表两审结论；本轮对象是 r17b 差异与第 4 项面）。

## 12. 收工 `git status --porcelain -- src tests`

```
（空）
```

仓库 `dist/` 未被本轮构建触碰；本报告仅新增于 `artifacts/B03/`，未改 `src/`、`tests/`、候选与既有报告。
