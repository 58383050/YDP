# 三源图片字典核查与验证

## 2026-12-14 本轮施工结果（B04 派单 221）

**已落盘，专项 12/12，四校验器 PASS，CODE_COUNT=0。** 本轮明确授权覆盖派单末尾遗漏的 `src/server/`。仅沿用 221 作为任务和用例前缀，原 G-CAND-229 仍为端口事件筛选，未动原始规则账及终局勾选表。文末保留前次核查记录，以下结果以本轮测试为准。

### 实现与可运行证据

`node --test tests/integration/b04/221-ypd-dictionary.test.mjs`。首次 7 项全红，Y 先到时一个 PID 得到 4 个 work_id。准入完成后 4 绿 3 红，接入目录后 5 绿 2 红，接入身份发现后 7 绿。增补配对、无页号多图与异常隔离时 3 项全红，补测再访强化时 1 项红。最终 12 pass / 0 fail / 0 skipped。

|本单义务|生产路径|专项文件起始行和实测|
|---|---|---|
|Y 或 P 提供 PID 后反查 D|`src/server/platform/works/record-fetcher.js:89`、`src/server/platform/works/pixiv-backlink.js:8`、`src/server/platform/works/metadata.js:33`|63、82、121。两条 Y 同一 PID 发一次 `pixiv:61`，目录仍计两条，入库 Y11/Y12/D21/D22。P 侧使用 D 出口。拒绝 PID 610 和未核短链，D 抛错时保留 Y 目录。|
|多页、乱序、再访|`src/server/platform/works/admission.js:27`、`:46`、`:79`、`:89`|72、96、111。Y/D/P 各自先到均为一件作品六条版本，p0 为 Y12/D22/P61，p1 为 Y11/D21/P61。P 待取页不另建作品，再访补强已知页和同内容行。|
|配对、瀑布流和来源选择|`src/server/crawl/record-pairs.js:52`、`src/server/platform/works/versions.js:61`、`src/server/waterfall/repository.js:90`|40、55。封面回执顺序 p1/p0/p1/p0，卡片只列本页来源。仅有作品链接时，两份不同内容分卡，同内容的 Y11/D21 共卡。|
|D 身份候选|`src/server/main.js:384`、`:435`、`src/server/wiring/startup-identity.js:84`、`src/server/identity/startup-discovery.js:309`、`src/server/identity/cross-source-evidence.js:138`、`:177`、`src/server/identity/startup-arbitration.js:114`|139。以一条已有候选证据起步，本地 HTTP 夹具核验 DID 详情与署名。两个独立 PID 令 D 142920 从 pending 变为 confirmed，同一 PID 两页仍为 pending。|

### 选择与边界

- [选择] 沿用 `work_source.origin_url` 和 `work_version` 持久化真实来源与版本。每个 SQLite 连接首次装配准入时从已有 Y/D 原始地址构建临时 PID 索引，后续随准入事务写入。无需持久表迁移或每次逐行扫库，代价是首次构建需要读取已有回链。仅凭 PID 不伪造 P 来源或页号，真实 P 到达后复用作品。未迁移或批量合并历史分裂记录。
- [选择] 反查使用 D 目录现有完整分页与出口，按返回的可信 Pixiv 地址精确复核。没有可验证地址的搜索结果不入字典。反查结果随主记录入库，避免额外推进原站游标。身份发现独立核对 D 帖详情、署名、已有候选和账号归属。
- 未写生产库，未部署、未向外站发起实机补抓。D 142920 的自动确认是夹具结果，不能据此宣布真实目录已自动建联。前次核查记录显示该账号已经手工绑定。候选逻辑不会替换已有手工绑定。

### 门禁

`python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` 返回 `PASS_PACKAGE_CHECKS_ONLY`（102 files）。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B04` → `PASS BATCH-TABLE B04`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2231`。`git diff --check -- src/server` 无输出。按钩子扩展名扫描 src、tests 大于 20000 B 的代码文件，`CODE_COUNT=0`，main.js 19934 B。

`node tools/export-contract.mjs --seqs 221 --out <临时目录>/ypd-a8c04fca-1cf3-4674-9e6b-0f38d1d0e9e2.json` 输出 `SNAPSHOT modules=542 seq=408/1 missing=0 state=33`。seqTests[221] 包含本单专项和原有两条端口测试。新增 pixiv-backlink.js 导出 pixivBacklinkOf、danbooruByPixiv，依赖 source-url.js，无模块级状态。

### 全仓回归与未关闭项

`node --test --test-concurrency=8 --test-timeout=90000 --test-reporter=spec` 实测 `tests 3554 / pass 3548 / fail 5 / cancelled 0 / skipped 1`。**本轮全仓未绿，未判收口。** 未改授权范围外的测试、未提交或推送。

|失败用例|复核结果|
|---|---|
|`tests/integration/platform/row13-cross-source.test.js:323`、`tests/unit/platform/works-admission.test.js:43`|两条旧断言固定了 U-B02-1 残余，要求 Y 在 P 前到达时各自独立。前者实际为 independent / work_linked_page_pending / independent，后者实际 P 返回 merged_page。本单明确要求乱序同归，未为保留分裂而改回实现。|
|`tests/integration/identity/25-real-startup.test.mjs:53` 的 normal、busy、cross|单独复跑 normal 在第 158 行得到 5 而非 0。用 `tests/integration/identity/_startup-source-discovery-fixture.mjs` 隔离六个空目录 a0…a5，复用该测试 Y 画师响应的 `20000 + Number(name.slice(5))`。有、无注入 records 均留下 artist 2…6 的 Y 20000 共五项 pending，D 的 pixiv 查询均为 0。该冲突可独立于字典触发，未修改空目录仲裁。|

测试环境说明：试验阶段曾在全测中将 861 固定测试库升级到临时方案版本 40。确认 `D:/tmp/r275-b12-861.db` 的 work_source 为空，撤销本轮新增的列和索引并恢复版本 39，`integrity_check=ok`，861 单独复跑和末轮全测均通过。最终改动无持久迁移。Windows 的 80 号 npm 恢复测试清理阶段等待子进程，核对父链属于本轮 `80-desktop-entry-jxl.test.mjs` 后结束其临时恢复服务，末轮未取消用例。该结果包含人工清理，不能证明测试可无人干预退出。

## 前次核查原文（施工授权前的历史记录）

**未交付，红态已复现。** 2026-12-14，HEAD `c1341c741e1e1b4e60044d18db515f8850722b38`。派单 `dispatch-astra-ypd-dictionary.md` 的 `MUTATE` 仅列本报告。未写源码、测试目录、账目或生产数据库。`node tools/check-dispatch.mjs artifacts/closing-final/dispatch-astra-ypd-dictionary.md` 输出 `OK`（11 lines）。`artifacts/B04/rule-table.md:48` 中 221 / G-CAND-229 的原义是端口 HTTP 事件筛选，不能据此登记图片字典已实现。

## 实机证据

使用 Node SQLite `readOnly:true` 和 `PRAGMA query_only=on` 查询 `.data/r275.db`，未启动抓取、访问外站或写入生产数据。

`artist_folder` 的 niliu_chahui 为 #582。`binding_candidate` #455 已 confirmed，`account` 中 D 142920 为 active、manual。两处证据均含目录名、标签及一条 local_work_candidate，指向 P 147990420 和 DID 11917185。当前状态不能证明自动建联成功。

从 `work_source` 取 `work_id IN (SELECT work_id FROM crawl_work WHERE artist_id=582)` 的行，得到 405 行，全部来自 Y。用 `src/server/platform/source-url.js:220` 的 `sourceWorkOf` 解析原始地址，只计 P 且 `lead=false`，得到 161 个不同 PID。用同一口径扫描全库 D 来源，交集为 0。DID 11917185 在 `work_source` 也无行。161 是可反查的 PID 数，无法由此推定 D 实际命中数或独立署名数。

## 抓取与发现

- `src/server/crawl/record-pairs.js:11` 先准入，`:70`、`:73` 再取封面并执行相似度处理。`src/server/platform/works/admission.js:73`、`:167` 按跨源内容键或已经存在的 P 来源查找作品。Y 先到、内容键为空时，后到的 P 不会反查已有 Y。只补网络请求仍会留下多个 work_id。
- `src/server/identity/startup-discovery.js:179` 只在 P 未绑定时收集 Y/D 回链。`:201` 调用 `src/server/identity/cross-source-evidence.js:17` 只查 P。`:223` 的反向补查面向 Y。`src/server/identity/discovery-requests.js:65` 和 `src/server/wiring/startup-identity.js:72` 只装配了 findYande。D 适配器 `src/server/platform/adapters/danbooru.js:51` 已支持 tags，`:89` 返回 DID 与原始来源，但这条发现链未用 PID 查询 D。
- `src/server/identity/cross-source-evidence.js:138` 按来源作品、内容键和目标去重。引入第三站时需保留中间 PID，防止同一 PID 的不同 YID、DID 或多页重复计票。作品归同与页归同应分别验证，不能仅凭同 PID 折叠不同页。尚未验证瀑布流实际显示。

## 可复现测试与基线

在仓库根目录把以下代码送入 `node --input-type=module` 的标准输入。仅使用内存 SQLite，测试编号沿用本单标识。

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from './src/server/db.js';
import { createAdmission } from './src/server/platform/works/admission.js';

for (const order of ['PYD', 'YPD', 'DYP']) test('221 ' + order, context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const admission = createAdmission(db);
  const ids = { P: '777', Y: '9001', D: '501' };
  for (const source of order) admission.admitSourceRecord({
    source, sourcePid: ids[source], originUrl: 'https://www.pixiv.net/artworks/777',
    contentKey: null,
    ...(source === 'P' ? { pages: [{ contentKey: null, resolution: '800x600' }] } : {}),
  }, { now: 1 });
  const rows = db.prepare('select source,work_id from work_source order by source').all();
  console.log(order, JSON.stringify(rows));
  assert.equal(new Set(rows.map(row => row.work_id)).size, 1);
});
```

|入库顺序|实际 work_id（按 D、P、Y 排列）|预期不同作品数|实测|
|---|---|---|---|
|PYD|1、1、1|1|通过|
|YPD|2、2、1|1|失败，2 !== 1|
|DYP|1、3、2|1|失败，3 !== 1|

Node v24.21.0，3 tests / 1 pass / 2 fail。现有 `node --test tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs` 为 8 pass / 0 fail。未跑全仓测试，未生成施工快照。

|基线检查|输出|
|---|---|
|需求包核查，带 `--zip`|PASS_PACKAGE_CHECKS_ONLY，102 files|
|`node tools/verify-batch-plan.mjs`|PASS V1–V7|
|`node tools/verify-schedule.mjs`|PASS SCHEDULE（55 项 / 1120 条 / 后发 19）|
|`node tools/verify-batch-table.mjs B04`|PASS BATCH-TABLE B04|
|`node tools/verify-readers.mjs`|PASS ZERO-READER keys=2228|
|src、tests 按钩子代码后缀筛选大于 20000 B 的文件|CODE_COUNT=0|

## 第 2—5 项自证

以下仅覆盖本次核查，功能仍未通过。

2. 测试从公开准入函数进入，数据库按用例隔离并关闭。未增加模块依赖、继承或全局状态。
3. 复用现有准入事务和 URL 解析器，未增加旁路、覆写或数据修补。
4. 断言仅核对真实写入的 work_id 数量，没有增加产品校验或公开接口。
5. 三种顺序共享同一份输入和断言。未改写原规则账或重复定义 PID 解析规则。

## 本轮施工第 2—5 项自证

2. **模块化。** 回链模块负责可信 PID 与 D 搜索命中。记录抓取器负责站点请求，准入事务负责作品页关系，身份仲裁负责账号，卡片读面负责页来源。生产启动和单画师发现均注入同一个抓取器，调用既有队列、适配器和仲裁导出面。无新增 extends 或模块级可变状态，临时索引归 SQLite 连接，代码体积超限为零。
3. **禁止补丁套补丁。** D 命中同主记录共用 visit 和 admitSourceRecord，内容补证在同一事务处理。未新增后台修库任务、迁移或第二套绑定写者。
4. **只判真实事实。** 新导出均有生产调用方。搜索结果须核对可信 PID，发现再核 DID 与署名。未知页不推定 p0，独立性核算覆盖中间 PID，不用多个 DID 冒充多件独立作品。
5. **修改空间。** URL 语法仍由 source-url.js 解释。D 检索表达式仅在 pixiv-backlink.js，目录与身份共用。页级内容分组由 versions.js 统一投影，封面和卡片消费已解析页身份，未复制优先级表。
