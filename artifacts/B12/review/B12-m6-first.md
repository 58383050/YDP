B12_M6_FIRST_R1: FAIL/4

# B12 M6 一审 r1

范围为 seq 835（R-02）、920（R-04）和 B12-DEBT-11 ⑤（R-07）。946 作品级沿用 M5 收口结论。所有接口反例均在本地运行或离线回放。

## 阻断问题

### F-01 · 835 · 真实形态的主页输入走人工队列

- 类别为需求义务失真（`REVIEW.md` §1.1）。`artifacts/B12/rulings.md:26`、`:32`–`:35` 要求八类输入等效，解析出唯一画师即直接关联。
- `src/server/identity/input-resolve.js:61`–`:98` 识别出 Pixiv 主页 UID 后，仍只以 `x-account-uid` 匹配生成强证据。`src/server/platform/http-get.js:211` 从响应头原样读取该值，缺省为空。经 `src/server/identity/identify.js:24`–`:36` 进入 `src/server/identity/binding.js:159` 的人工候选写入。
- 独立回放采用本地真实 `POST /api/identify`、已建立的目标画师和真实库。仅把访问 `https://www.pixiv.net/en/users/18026` 的响应替换为该最终 URL、HTTP 200、`content-type: text/html`，没有人为添加账号响应头。实得 `status=200, outcome=ok, accountUid=18026, strength=weak, evidence=[], queued=true, candidateId=1, accounts=[]`。现有正例 `tests/unit/b12/835-input-kinds.test.mjs:20` 使用通用 `/profile/P/9001`，由 `tests/unit/b12/_835-platform.js:34`–`:41` 主动注入账号头，因而能过。验收应覆盖可信真实主页身份的证据来源及最终写入，同时保留失败与歧义的判定边界。

### F-02 · 946⑤ · 默认生产探活仍发往测试路由

- 类别为需求义务缺失（`REVIEW.md` §1.1）。`artifacts/B12/debt.md:19` 的 ⑤ 要求真实平台探活及 `/users/<uid>` 主页形态，`artifacts/B12/rulings.md:134`–`:138` 给出真实画师查询端点和站点证据。`src/server/main.js:82`–`:88` 的配置注入已接通。
- 生产调用链是 `src/server/account-health/probe-runner.js:114` → `src/server/platform/profile.js:8`–`:10`。`src/server/config.js:34` 默认提供 Pixiv origin，URL 构造仍对所有平台拼 `/profile/<platform>/<uid>`。独立执行 `loadConfig({}, {configFile: './src/server/no-such-config.json'})`，把 `platformBaseUrl` 传给 `homepageUrl(platform, '18026', platformBaseUrl)`，P/Y/D 分别生成 `https://www.pixiv.net/profile/P/18026`、`https://www.pixiv.net/profile/Y/18026`、`https://www.pixiv.net/profile/D/18026`。此取证在 URL 构造处终止。
- `tests/unit/b12/946-debt11-production-baseurl.test.mjs:131`–`:140` 实际证明子进程能到达覆盖配置的本地 `/profile/p/18026` 并复原，`:120`–`:129` 分开证明 `/users/<uid>` 纯解析。验收缺的是默认生产配置经过组合根发出真实平台端点请求的证据。修正应覆盖真实目标地址和响应身份判定的连通性。

### F-03 · 835/920 · 批次账保留失效或缺席锚点

- 类别为无效证据锚点（`REVIEW.md` §1.1，`AGENTS.md` §5「两个账目载体必须同步」）。`artifacts/B12/fill.json:52`、`:54` 和 `artifacts/B12/rule-table.md:18` 仍引用已重写的 `identify.js:118` 和已删的反向守卫。`Test-Path tests/unit/b12/835-deny-work-pid-as-p-homepage.test.mjs` 输出 `False`。`artifacts/B12/fill.json:654`–`:658` 及 `artifacts/B12/rule-table.md:103` 仍称 920 缺席，当前挂载及用例分别见 `src/web/App.vue:22` 和 `tests/unit/web/920-operation-notice.test.mjs:20`。
- `verify-batch-table B12` 的 PASS 证明两账现有字段对齐。需随施工修正当前候选的实际证据与状态，再生规则表。勾选表终态仍依最高要求分两段执行。

### F-04 · 920 · 提示条公开面泄露内部状态并含死出口

- 类别为模块接口边界和死公开面（`REVIEW.md` §1.3、§1.4，项目最高要求 2、4）。`src/web/shell/operation-notice.js:7`–`:18` 的 `getOperationNotice()` 返回整个可变 `Vue.observable`，`src/web/shell/OperationNotice.vue:22` 直接读持有者内部 `message`；`seq` 在写入路径递增，仓内没有读取其结果的消费方。快照登记的唯一写入口为 `showOperationNotice`，实际导出同时交出原始状态的引用。
- `src/web/shell/operation-labels.js:3` 导出的 `OPERATION_MESSAGES` 只有 `tests/unit/web/920-operation-notice.test.mjs:7`、`:62` 跨模块引用。运行 `rg -n 'getOperationNotice|state\.seq|OPERATION_MESSAGES' src tests/unit/web/920-operation-notice.test.mjs` 即可核对。生产写入者是右键菜单和 DPY 组件，分别只调用 `showOperationNotice`；唯一生产读取者只消费当前提示。公共接口只需承载这两个实际用途。

## 已核实与观察

- 835 的 P 作品链接与 PID 共用作品反查，P UID 走 `fetchUser`，Y/D 作品号由标签取画师，Y/D 作者标签走精确名匹配；作品 URL 由 `source-url.js:229` 识别。多候选带目标画师时进入候选表。查无、非 2xx、挑战和断线用例均保持绑定表为空。产出候选与写入分别由 `input-resolve.js` 和 `identify.js` 承担，移走输入识别或关联提交时，对应模块输出分别随职责消失。平台 URL 解析的导出同属平台 URL 解释，`workLinkOf` 有实际生产调用。
- 920 由 `App.vue:22` 挂在主内容容器后，固定视口底部；右键清封面及 DPY 成败调用同一提示状态和 2000ms 定时器，文案由 `operation-labels.js` 单点维护，`NewArtistToasts` 使用独立组件与状态。移走全局操作反馈时，文案、展示状态和呈现各模块的输出一起失效。快照确有提示状态登记，全部读写方已核；接口问题见 F-04。候选无新增 `extends`。
- WARNING W-01。`src/web/shell/OperationNotice.vue:28`–`:52` 的配色、间距、圆角、内边距和最小宽度可追溯至冻结原件 `:10037`–`:10053` 的 Vuetify snackbar 及本仓 Vuetify 样式。当前自绘组件省略原件的成败图标，并取 `z-index:1100`，本仓 Vuetify `_variables.scss:31` 为 1000。现有证据未发现日常触发或读提示受阻。
- WARNING W-02。`artifacts/B12/m6-r1.md:126`–`:127` 仍将 946 作品级写为未结项。`artifacts/B12/m5-closeout.md:46` 和当前 B12 账均已登记作品级闭合。本次只审 DEBT-11 ⑤。

## 独立复跑

Node `v24.21.0`。指纹计算按正斜杠相对路径排序，路径后接 NUL、单文件 SHA-256 原始 32 字节和 LF。指纹一致。

```powershell
@'
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const files=['src','tests','tools'].flatMap(dir=>fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>(e.parentPath+'/'+e.name).replaceAll('\\','/'))).sort();
const sum=createHash('sha256');
let totalBytes=0;
for(const file of files){
  const bytes=fs.readFileSync(file);
  totalBytes+=bytes.length;
  sum.update(file+'\0').update(createHash('sha256').update(bytes).digest()).update('\n');
}
console.log({files:files.length,totalBytes,fingerprint:sum.digest('hex')});
'@ | node --input-type=module
```

```text
files=1382 totalBytes=6840954
fingerprint=dd86e88ce787f431f1aa7527e8154a660138f53f817742c4e714df2f561632f7
```

| 命令 | 实际输出 |
| --- | --- |
| `node --test tests/unit/b12/835-input-kinds.test.mjs tests/unit/b12/835-multi-candidate.test.mjs tests/unit/b12/835-unresolved.test.mjs tests/unit/web/920-operation-notice.test.mjs tests/unit/b12/946-debt11-production-baseurl.test.mjs` | `tests 17 / pass 17 / fail 0`，exit 0 |
| 同一命令在临时副本运行。通过 `git diff --name-only -- src` 枚举改动，用 `git show HEAD:<path>` 的字节覆入副本的 11 个既有源码文件，保留新增模块和新用例 | `reverted=11`，`tests 17 / pass 5 / fail 12`，exit 1。红态包含 835 八条、920 三条、946⑤ 注入一条 |
| `node --test --test-concurrency=1 "tests/unit/b12/*.test.mjs" "tests/integration/identity/*.test.js" "tests/integration/cover/*.test.js"` | `tests 316 / pass 316 / fail 0 / skipped 0`，exit 0 |
| 在临时候选副本执行 `npm.cmd run build` | `747 modules transformed`、`built in 17.05s`、`EXIT=0`，另有 Sass 弃用和 chunk 体积提示 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102, G=536, nonG=572` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，`已实现 156 / 待依赖 3 / 未实现 3` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1838` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | `SNAPSHOT modules=451 seq=256/3 missing=0 state=21` |

```powershell
$ext = '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'
"CODE_COUNT=$(@(Get-ChildItem src,tests,tools -Recurse -File | Where-Object { $ext -contains $_.Extension -and $_.Length -gt 20000 }).Count)"
"main.js=$((Get-Item src/server/main.js).Length)"
```

实际输出 `CODE_COUNT=0`、`main.js=19763`。构建、红态和快照取证使用临时目录。全仓测试计数沿用施工报告，仅上表列出的测试范围为本席独立复跑。

B12_M6_FIRST_R1_END: fail=4 warn=2
