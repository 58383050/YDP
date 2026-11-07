结论：FAIL（FIRST_REVIEW_FAIL）——「HEAD query.js:17—19 含 selected / formerNames / platformNames」不成立；实测三字段位于 HEAD query.js:19—21（selected=19，formerNames=20，platformNames=21）。

## 1. 本轮绑定

- 任务：定点复核 FR-M3-01 证据层断言（r15），只读。
- 工程：`D:\program files\tools\codeg-YDP`
- 候选：`artifacts\B03\candidates\m03-plan.8674b24f.md`
- 候选 SHA256（实测 `Get-FileHash -Algorithm SHA256`）：`8674B24F096EF72D446B1CCD88C7175438B90B0145782A70CC06FADCE1F48C17`，与任务给定一致。
- 候选字节（实测 `Get-Item .Length`）：332650，与任务给定一致；`split('\n')` 计 5548 行。
- 被测对象：`HEAD` = `a74f6b3`（`git rev-parse --short HEAD`）；文件 `src/server/artist-panel/query.js`，blob 实测 1542 字节。
- 镜像对象：`D:\tmp\b03r7-exec-k1\src\server\artist-panel\query.js`，实测 2962 字符。
- 审核角色：WB国际4 DS 0.11 一审审核（来源执行助手 ID 14，账号 `custom:workbuddy-intl4` / `deepseek-v4.1-flash-sg`），独立只读会话；会话 ID 未由主控提供，本报告不臆造编号。
- 范围：仅本断言——HEAD 行号、镜像行号、候选 5 处引用、工作树洁净。不评审候选其余内容。

## 2. 测量命令与输出（PowerShell 5.1 调 node，未使用 `git show | ForEach-Object`）

命令原文：

```powershell
$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; node -e "const{execSync}=require('child_process');const b=execSync('git cat-file blob HEAD:src/server/artist-panel/query.js',{maxBuffer:1e8});const s=b.toString('utf8');console.log('bytes='+b.length);s.split('\n').slice(0,30).forEach((l,i)=>console.log((i+1)+' | '+l));"
```

输出（前 30 行，带行号，逐字）：

```
bytes=1542
1 | // 画师侧栏读模型：跨域只读组装，不写表（方案 §3.3）。
2 | // 本批只提供身份域可读的部分：画师行、名称、账号、勾选与待确认状态。
3 | import { hoverNames, searchArtists } from '../identity/names.js';
4 | 
5 | export function listArtistPanel(repo, { q = '' } = {}) {
6 |   const rows = repo.listArtists().map((artist) => {
7 |     const names = hoverNames(repo, artist.id);
8 |     const accounts = repo.listAccounts(artist.id).map((account) => ({
9 |       id: account.id,
10 |       platform: account.platform,
11 |       accountUid: account.account_uid,
12 |       displayName: account.display_name,
13 |       status: account.status,
14 |     }));
15 |     return {
16 |       artistId: artist.id,
17 |       name: repo.currentName(artist.id),
18 |       status: artist.status,
19 |       selected: repo.isSelected(artist.id),
20 |       formerNames: names.formerNames,
21 |       platformNames: names.platformNames,
22 |       accounts,
23 |       // 558：账号待确认状态随画师行显示，不落独立页面。
24 |       pendingArchive: accounts.some((account) => account.status === 'pending_archive'),
25 |     };
26 |   });
27 |   const needle = q.trim();
28 |   // R17：匹配语义只有一份（names.js → repository.searchArtists 的单条 SQL）；
29 |   // 侧栏只消费命中 id 集合，不再自行按名称字段过滤。
30 |   let artists = rows;
```

HEAD 实测：`17` = `name: repo.currentName(artist.id),`；`18` = `status: artist.status,`；`19` = `selected: repo.isSelected(artist.id),`；`20` = `formerNames: names.formerNames,`；`21` = `platformNames: names.platformNames,`。
即 17—19 只含 `selected` 一个目标字段，`formerNames` / `platformNames` 在 20、21 行。

## 3. 镜像 M3 版 55—62 行

命令原文：

```powershell
$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; node -e "const fs=require('fs');const p='D:/tmp/b03r7-exec-k1/src/server/artist-panel/query.js';const s=fs.readFileSync(p,'utf8');console.log('mirror exists, chars='+s.length);s.split('\n').slice(48,66).forEach((l,i)=>console.log((49+i)+' | '+l));"
```

输出（49—66 行，含要求的 55—62）：

```
mirror exists, chars=2962
49 |           },
50 |         };
51 |       });
52 |     }
53 |     return {
54 |       artistId: artist.id,
55 |       name: repo.currentName(artist.id),
56 |       status: artist.status,
57 |       selected: repo.isSelected(artist.id),
58 |       formerNames: names.formerNames,
59 |       platformNames: names.platformNames,
60 |       accounts,
61 |       // 558：账号待确认状态随画师行显示，不落独立页面。
62 |       pendingArchive: accounts.some((account) => account.status === 'pending_archive'),
63 |     };
64 |   });
65 |   const needle = q.trim();
66 |   // R17：匹配语义只有一份（names.js → repository.searchArtists 的单条 SQL）；
```

镜像 55—62 实测：55=`name`，56=`status`，57=`selected`，58=`formerNames`，59=`platformNames`，60=`accounts`，61=注释，62=`pendingArchive`。三字段在镜像为 57—59。

## 4. 行号差

| 字段 | HEAD | 镜像 | 差 |
|---|---|---|---|
| name | 17 | 55 | +38 |
| status | 18 | 56 | +38 |
| selected | 19 | 57 | +38 |
| formerNames | 20 | 58 | +38 |
| platformNames | 21 | 59 | +38 |

差值恒为 +38，映射一致、无局部错位。交叉验证：若把候选的「17—19」按 +38 换算到镜像即 55—57，仍只覆盖 name/status/selected，不含 58/59，与 HEAD 结论同向。

## 5. 候选 5 处引用逐条判定

引用原文经 node 按行号取出（`L[n-1]`），判定如下：

| 位置 | 原文要点 | 判定 |
|---|---|---|
| 第 6 行（首部摘要 FR-M3-01） | 「M2 基线既有字段（HEAD query.js:17—19 与 formerNames/platformNames 同批已在）」 | **错**。该句式把 17—19 当作同时承载三字段的区间；实测 17—19 无 formerNames/platformNames（在 20、21）。 |
| 第 11 行（摘要「3 留」） | 「M2 基线既有字段（HEAD query.js:17—19 与 formerNames/platformNames 同批已在）」 | **错**。同上，逐字相同的错误区间表述。 |
| 第 112 行（§5.6 段） | 仅以「M2 基线既有字段（HEAD query.js:17—19）」指 `selected`，未把 formerNames/platformNames 并入该区间 | **字面成立、表述偏宽**。`selected` 在第 19 行，落在 17—19 内；但 17、18 为 name/status，作为 `selected` 的引用应收窄为 `:19`。 |
| 第 5382 行（对照表行） | 「selected（:57）… M2 基线既有字段（HEAD query.js:17—19）」 | **字面成立、表述偏宽**。`:57` 与镜像 57 行一致（正确）；17—19 含第 19 行，故不假，但区间偏宽，建议 `:19`。 |
| 第 5394 行（段末括注） | 「selected——M2 基线既有字段（HEAD query.js:17—19）」 | **字面成立、表述偏宽**。同第 112 行。 |

计数：2 处为错（6、11），3 处为宽引用（112、5382、5394，事实不被推翻但不精确）。

补充：若把第 6、11 行的「同批已在」单独理解为「同一提交引入」，该子句为真——`git log --format=%H -- src/server/artist-panel/query.js` 在该文件上只有一条提交 `a74f6b3`，其版本中 sel=19、fn=20、pn=21 同批出现。但作为行号引用，「17—19」仍指向不含 formerNames/platformNames 的区间；本轮判据为「17—19 含三字段」，故判 FAIL。

## 6. 结论与闭合要求

**FAIL**。实测行号：`selected`=HEAD:19 / 镜像:57；`formerNames`=HEAD:20 / 镜像:58；`platformNames`=HEAD:21 / 镜像:59。正确区间：三字段为 **HEAD 19—21**（镜像 57—59）；若指整个行对象段落则为 HEAD 17—21。

闭合要求（只改证据、不动代码，与候选自述的「不删字段、不改一行代码」一致）：

1. 第 6、11 行把「HEAD query.js:17—19 与 formerNames/platformNames 同批已在」改为「HEAD query.js:19—21（selected:19 / formerNames:20 / platformNames:21）已在」或逐字段标注行号。
2. 第 112、5382、5394 行把 `selected` 的引用由 `17—19` 收窄为 `:19`（第 5382 行已有的 `:57` 为镜像行号，可保留并注明镜像）。
3. 上述属候选判定字段/正文证据改动，按重审触发线为内容层，修正后须重新一审。

该错属证据层行号错配：字段确为 M2 基线既有（HEAD 存在、单提交引入），实质判断不被推翻；但按本轮判据（「17—19 含三字段」成立与否）为不成立。

## 7. 是否读过历史报告

未读。本轮未打开 `artifacts/B03/` 下任何既有 `review-*` 报告，未读 `artifacts/B03/fill.json`、`rule-table.md` 或此前轮次结论；本报告所有行号、差值、判定均出自本轮实测命令输出，未引用任何历史行号结论。

## 8. 只读与工作树

- 收工时 `git status --porcelain -- src tests` 输出为空（EXIT=0），HEAD `a74f6b3`。
- 本席未修改 `src/`、`tests/`、候选文件或既有报告，未跑测试、未构建。
- 除本报告外未写任何文件。

## 9. 未核验项

- 候选其余 5542 行内容（定点范围外）。
- 候选引用的 seq 编号与 `ledger/rules.jsonl` 的对应（510 / 531 / 119 / 543 / 568 / 571 / 564 / 26 / 507）未核。
- 「M2 基线已收口」在 M2 阶段验收报告中的闭合记录未核（历史报告未读）。
- 镜像目录 `D:\tmp\b03r7-exec-k1` 是否为候选所述执行产物，仅读取该文件行号，未核其与候选/HEAD 的完整 diff。

## 10. 方向意见

局部调整即可：字段集合与「B03 不改其形状」的结论与 HEAD 一致，缺陷只在行号引用精度；无架构或路线问题。修正行号后按内容层重走一审。
