# 二审（增量）：B12 M4 r2

**FAIL。关闭 2/3，阻断 1 条，观察 0 条。** F-04 剩余阻断是 Yande MD5 返回变体的 `source` 字段无生产读点。

## 候选与范围

复核 seq 940、831。增量基线为 `artifacts/B12/review/B12-m4-r1-second.md:199` 的 `closed=1/4 fail=3`。按分诊复核 F-02（REVIEW §1.1）、F-03 和 F-04（§1.4），并检查整改 Diff 的直接消费方。F-01 沿用上轮关闭结果。依据为 R-10 与补充裁定 `artifacts/B12/rulings.md:201`、`:238`。一审报告留到独立判定后对照漏项。

Node `v24.21.0`，`HEAD=797ed3bc5ea5181bf97aa646772b1262f803bd04`。`node D:/tmp/b05-fp.cjs` 实测 `FILE=1344 BYTES=96594 SHA=77d50b37670e111615400417de4fcb1aad92fc87fc876aa4cea8bc69e810d5f5`。六个整改文件的字节数和 SHA-256 均与 `artifacts/B12/m4-r2.md:13` 至 `:18` 的候选表一致。

## 三条阻断复核

### F-02 · 关闭，seq 831，REVIEW §1.1

`src/server/http/routes.js:148` 装配 `POST /api/identify`。`src/server/identity/identify.js:59` 解析终点，`:70` 至 `:74` 从提交地址保留旧式主页的核对义务，`:75` 至 `:80` 用终点 UID 调现有 `createArtistExistenceProbe`。入口与终点 UID 不同则返回未知。

对回环 HTTP 上的生产路由提交 `member.php?id=18026`，由 MockAgent 给出 302 → `/en/users/18026`，再分别给 P 接口三种响应。三次均消耗了 `/ajax/user/18026?full=1` 拦截器。对应的仓库用例在 `tests/integration/b12/831-member-php-p-api-verification.test.mjs:88`、`:110`、`:123`，不同 UID 的对照用例在 `:142`，定向复跑全过。

| P 接口响应 | 入站 HTTP | outcome | UID 候选 | API 拦截器待调用 | 账号行数 |
| --- | ---: | --- | --- | --- | ---: |
| 200，UID 18026 | 200 | `ok` | `["18026"]` | `false` | 0 |
| 500 | 200 | `uncertain` | `[]` | `false` | 0 |
| 403，`cf-mitigated: challenge` | 200 | `uncertain` | `[]` | `false` | 0 |

### F-03 · 关闭，seq 940，REVIEW §1.4

`rg -n 'originFinalUrl' src tests` 实测零命中，exit 1，与施工报告 `artifacts/B12/m4-r2.md:80` 至 `:85` 一致。`src/server/platform/works/admission.js:28` 至 `:31` 只解析 `record.originUrl`，短链的 `lead: true` 在 work 归同前被拦下，符合 R-10 的可信终点条件（`artifacts/B12/rulings.md:278`）。

独立运行 Y 适配器 → 回捞取数 → 准入 → SQLite（`src/server/platform/adapters/yandere.js:54`、`src/server/platform/works/backfill.js:18`、`:117` 至 `:125`）。P work 为 1，仅带 `/i/1107960` 的 Y 记录返回 `workId=2, result=independent`，同批直接带 `/en/artworks/1107960` 的 Y 记录返回 `workId=1, result=work_linked_page_pending`。两条记录保留各自 `origin_url` 原串，预置的短链 302 拦截器仍待调用。回归用例 `tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs:147` 还验证同一来源记录再准入仍留在原独立 work。

### F-04 · 未关闭，seq 940，REVIEW §1.4

**问题类别为公开返回变体仍携带生产不可读字段。** 原有 Y/D `sourcePid` 与 Yande `md5` 已从公开返回面移除。Y/D 帖子别名返回 `{ source, lead: false }`，生产读到两键。可信 P 回链的 `sourcePid` 与 `page` 分别用于查 work 和归页，见 `src/server/platform/works/admission.js:65`、`:189` 至 `:192`。

整改后的 Yande MD5 变体在 `src/server/platform/source-url.js:217` 至 `:218` 仍返回 `{ source: 'Y', lead: true }`。唯一生产消费者 `admission.js:30` 读到 `lead: true` 即返回，`:31` 的 `source` 读取对该变体不可达。附录经真实准入和内存 SQLite 得到 `emitted=["source","lead"], reads=["lead"]`。同一个字段在 Y/D 帖子别名变体有读点，MD5 变体的该字段仍无读点。单测 `tests/unit/b12/940-y-d-source-alias.test.mjs:41` 至 `:43` 锁定了这个字段。按派单逐变体核对返回面，F-04 仍有 §1.4 阻断。

Y/D 站点别名与 MD5 的形态识别、非法 ID 和 MD5 保留未知，已实跑 `tests/unit/b12/940-y-d-source-alias.test.mjs:8`、`:21`、`:33`、`:47`。这些用例证实合法形态被识别、非法形态返回 `null`。准入集成用例 `tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs:179` 证实两个站点的帖子别名仍各建独立 work，附录另证 MD5 形态也建独立 work。对照一审 `artifacts/B12/review/B12-m4-r2-first.md:92` 至 `:96`，差异在于一审把 `admission.js:31` 的 `source` 读点算给了 MD5 变体。

## 直接消费方与验证

识别路由经导出工厂装配，旧主页核对复用现有探针。准入是 `sourceWorkOf` 的唯一生产调用方，回捞和抓取装配共用同一准入模块。主页解析共用函数仍有 `profile.js` 的生产调用。三个整改源文件的输出分别服务于画师识别、作品准入和来源 URL 解析，核对导出与调用点，依赖经导出函数，未发现新增继承、全局可变状态或第二套业务规则。F-04 的返回面问题计一次。

| 命令 | 独立实测 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/940-*.test.*" "tests/unit/b12/831-*.test.*" "tests/integration/b12/940-*.test.*" "tests/integration/b12/831-*.test.*"` | `tests 46 / pass 46 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-reporter=tap --test-concurrency=1 "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` | `tests 252 / pass 252 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-reporter=tap tests/unit/platform/works-admission.test.js tests/unit/platform/works-metadata.test.js tests/integration/platform/works.test.js tests/unit/account-health/probe-verdict.test.js` | `tests 50 / pass 50 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-reporter=tap tests/integration/identity/b03-r1-seq88.test.js tests/integration/platform/row13-cross-source.test.js tests/unit/web/525-search-session.test.js tests/unit/web/525-artist-submit-form.test.js` | `tests 16 / pass 16 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-concurrency=1` | 独立串行运行完成，exit 0，门禁通过。输出过滤遗漏默认 reporter 的汇总计数。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，162 行，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1826`，exit 0 |
| `node tools/export-contract.mjs --seqs 940,831 --out D:/tmp/b12-m4-r2-second-contract.json` | `SNAPSHOT modules=446 seq=254/2 missing=0 state=20`，exit 0 |
| `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0`，最大 `19912 B`，`tests/integration/misc-search/526-batch-persist.test.js` |

全量运行后复核候选指纹、上轮二审、本轮一审及施工报告的 SHA-256，与开跑时一致。

## 附录 · 复现 F-04 的生产字段读点

在仓库根目录以 PowerShell 运行。模块加载钩子仅记录公开返回值的属性读取，实际准入逻辑和 SQLite 照常执行。

```powershell
@'
import { registerHooks } from 'node:module';
import { openDatabase, migrate } from './src/server/db.js';

const expected = new URL('./src/server/platform/source-url.js', import.meta.url).href;
registerHooks({
  load(url, context, nextLoad) {
    const loaded = nextLoad(url, context);
    if (url !== expected) return loaded;
    const source = loaded.source.toString();
    const original = 'export function sourceWorkOf(input) {';
    if (!source.includes(original)) throw new Error('sourceWorkOf anchor missing');
    return { ...loaded, source: source.replace(original, 'function originalSourceWorkOf(input) {') +
      '\nexport function sourceWorkOf(input) {' +
      ' const result = originalSourceWorkOf(input); if (result === null) return result;' +
      ' globalThis.trace.push({ emitted: Object.keys(result), reads: [] });' +
      ' const reads = globalThis.trace.at(-1).reads;' +
      ' return new Proxy(result, { get(target, key, receiver) {' +
      ' reads.push(key); return Reflect.get(target, key, receiver); } }); }' };
  },
});
const { createAdmission } = await import('./src/server/platform/works/admission.js');
const db = openDatabase(':memory:');
migrate(db);
try {
  const admission = createAdmission(db);
  const base = admission.admitSourceRecord({ source: 'P', sourcePid: '1107960', pages: [{}, {}, {}] }, { now: 1 });
  for (const [label, source, sourcePid, originUrl] of [
    ['Y alias','Y','9100','https://yande.re/post/view/1273359'],
    ['D alias','D','9101','https://danbooru.donmai.us/post/show/998/title'],
    ['Y MD5','Y','9102','https://yande.re/post/show?md5=0123456789abcdef0123456789abcdef'],
    ['P page','Y','9103','https://i.pximg.net/img-original/img/sample/1107960_p2.jpg'],
  ]) {
    globalThis.trace = [];
    const { workId, result } = admission.admitSourceRecord({ source, sourcePid, originUrl }, { now: 2 });
    console.log(JSON.stringify({ label, baseWork: base.workId, workId, result, trace: globalThis.trace }));
  }
} finally {
  db.close();
}
'@ | node --input-type=module -
```

```text
Y alias  emitted=["source","lead"] reads=["lead","source"] result=independent
D alias  emitted=["source","lead"] reads=["lead","source"] result=independent
Y MD5    emitted=["source","lead"] reads=["lead"]          result=independent
P page   emitted=["source","sourcePid","page","lead"] reads(work)=["lead","source","sourcePid"] reads(page)=["lead","source","page","page"] result=merged_page
```

B12_M4_R2_SECOND_END: closed=2/3 fail=1 warn=0
