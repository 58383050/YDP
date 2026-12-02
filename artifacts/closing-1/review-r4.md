# CLOSING-1 r4 增量复核

基线为 `artifacts/closing-1/review-r3.md`，候选工作树的 HEAD 为 `764d28003993ad89378434962b83891b2ab23121`。范围为 B04（seq 199、629、1033）派单留存的 F-01、F-07、直接消费方与门禁。

## F-01 仍未闭合

原改名探针 `Get-Content -Raw -Encoding utf8 D:/tmp/closing1-audit-r3-rename.mjs | node --input-type=module` 退出 0。Y、D 的 PATCH 均为 200。UID 41 的显示名改成 `artist_b` 后，两站仍请求 `tags=artist_a`，只向画师 1 写入 PID 141。

**阻断类别为显示字段被当作来源目录身份（REVIEW.md §1.2、§1.5）。** 本轮 `src/server/identity/repository.js:158` 将 Y/D 的任意非空显示名保存为 `catalog_tag`。来源管理将「稳定账号 UID」和「显示名（可选）」作为两个输入（`src/web/artist-panel/SourceManagerModal.vue:67`），人工 `POST /api/accounts` 原样将这两项交给绑定域（`src/server/identity/routes.js:50`、`src/server/identity/binding.js:140`）。之后账户读面（`repository.js:16`）、正常抓取（`src/server/crawl/engine.js:40`）到 `src/server/platform/works/record-fetcher.js:83` 选择了未经站点识别的本地显示名。绑定补捞也消费本次写入产生的同一 `catalogTag`（`repository.js:173`、`src/server/platform/authorization.js:45`）。

独立复现保留原探针的本地 Y/D 服务与真实抓取，仅将已识别绑定及 PATCH 换为来源管理的 POST。两站均响应 200，持久账户 UID 均为 41，`catalogTag` 均为 `artist_b`。Y 请求 `/post.json?tags=artist_b`，D 请求 `/posts.json?tags=artist_b`，两站的 SQLite 结果均为 `[{"artistId":1,"pid":"152"}]`。夹具的 PID 152 属 UID 52，UID 41 应取到 PID 141。该次错归由 r3 新增的显示名持久化路径触发。

```powershell
$source = Get-Content -Raw -Encoding utf8 D:/tmp/closing1-audit-r3-rename.mjs
$start = $source.IndexOf('  for(const [artistId,tag]')
$end = $source.IndexOf('  const fetcher=', $start)
$manual = @'
  const rename = await fetch(base+'/api/accounts',{method:'POST',
    headers:{'content-type':'application/json'},
    body:JSON.stringify({artistId:1,platform,accountUid:'41',displayName:'artist_b'})});
  if (!rename.ok) throw new Error('POST '+rename.status+' '+await rename.text());
  await rename.json();

'@
($source.Substring(0,$start) + $manual + $source.Substring($end)).Replace('patch:rename.status','post:rename.status,catalogTag:account.catalogTag') | node --input-type=module
```

## F-07 已闭合

`Get-Content -Raw -Encoding utf8 D:/tmp/closing1-audit-r3-pending-page.mjs | node --input-type=module` 退出 0。Pixiv 取页失败使新作品处于 `gate_pending`。进页前后准入页集均为 `null`，已发布作品均为 `[1]`，SQLite 仅有已完成的相似轮 1，`events=[]`、`coverCalls=0`。`src/server/similarity/runner.js:164` 将页集传入 `src/server/similarity/round-store.js:81`，由建轮事务复用已完成轮。已知页集仍走同一事务比较页身份。SUP-02 用例在新增准入页时断言 `similarity-started` 与新轮，并覆盖进页后才到达新页、关轮时启动的入口（`tests/integration/similarity/sup-02-reselection-completed.test.mjs:142`、`:183`）。

## 结构与门禁

| 检查 | 实测 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=spec tests/integration/crawl/611-normal-visit-tags.test.mjs tests/integration/similarity/sup-02-reselection-completed.test.mjs` | 6 通过、0 失败 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1856` |
| `node tools/export-contract.mjs --seqs 74,199,611,629,1033,1053-1054`（快照在内存接收） | `modules=454 seq=261/7 missing=0 state=21`。SHA-256 `c5211346f959df1cd1160b2eaec77aaa9b54e1e5254c64b16bb9ab2fc89cfc03`，与 r3 整改快照一致。与 r3 审核快照对照，import 及状态持有者登记一致。 |
| `src/`、`tests/` 按 pre-commit 扩展名统计 | `CODE_FILES=1345 CODE_COUNT=0 MAIN_BYTES=19869` |

全仓测试沿用派单指定的 `D:/tmp/r275-closing1-rem-r3-full.log`，日志末尾为 2619 项、2618 通过、0 失败、1 跳过。

CLOSING1_AUDIT_R4: FAIL
