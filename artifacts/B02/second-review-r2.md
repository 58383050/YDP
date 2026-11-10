> 主控落盘：codex 新会话（pid 24428），2026-11-09 18:37 输出正文，原文未改（仅去首部过程语）。

# B02 代码二审 r2

结论：**FAIL / 5**。独立读取规则原件、核对生产调用链，并执行内存探针；未采用一审 PASS 作为证据。

## §0 候选哈希复算

| 文件 | 字节数 | SHA-256 |
|---|---:|---|
| code-fix-report-r4.md | 32283 | `93659f5cf89c87aba7c6b4ad79a371efc080a3747ddc1d01305508c0b174c28a` |
| code-first-review-r5.md | 13493 | `bd80d53f7bc63756d21c9bec523455ddc4dfa666bbeae8de93d765a12ab0d4f7` |
| fill.json | 141477 | `6841a4bb5a5f3f59583f11d4bbd1f64e4e1aa6ec11618ca18dd88cc17226cc5e` |
| rule-table.md | 179434 | `15fe035230a43ec56e33e65ff92d5a9847445f39465842defe77ad8e56e2e922` |
| second-review.md | 32890 | `d94c9ec2d155d7c4b77671ffce6519ea76a945101e14305beacf1b5762b9d1c0` |

整改报告 §0 所列源码、测试共 **21 个文件**，逐个复算均匹配报告中的 SHA-256 前缀；加两份账目共 23 个文件。派单“22 个文件”计数有误，未发现清单内候选字节不一致。

冻结方案三卷拼接：

```text
b5069e952714cb6573411a0450f6acabb37f46c231cb975efc746f389182c815
```

一审文件的“8034”是字符数，实际为 **13493 字节**。本轮结束复算时，上表前四份文件哈希未变化。

## §1 前次九项闭合判定

D 编号采用本轮派单编号；括号注明前次阻断编号。

| 项 | 判定 | 独立证据 |
|---|---|---|
| D1（原 B02）六项端口资格 | **未闭** | `port-qualification.js:35–52`：凭据可得性冒充有效性；无 Cookie 的 robots 请求冒充资源授权；`:38` 仍按端口号生成出口标识。另实测连接失败 `status:0` 被判合格。详见 §2。 |
| D2（原 B03）连续不同备用口 | **闭合** | `port-pool.js:284–286,309–313` 将 `sw.next` 传给下一轮申请；独立内存运行得到 `[7911,7912,7913,7914,7915]`，最多四备用、无重复。 |
| D3（原 B04）稳定标识停用 | **服务端及源码链闭合；UI 运行证据未闭** | `routes.js:18,31–44` 按平台＋UID 定位；`login.js:341–342` 仅失效所属会话；`api.js:28–32`、`AccountPanel.vue:123` 传入稳定标识。内存中分别停用 777、778，另一账号均保持 active、凭据保留、会话保留。 |
| D4（原 B05）启动目标枚举 | **闭合** | `refresh.js:44–50` 从 `account` 表枚举；`:65–66` 将授权 UID 用于池任务，将目标 UID 用于 profile 请求。backfill 双身份同样分开，详见 §2。 |
| D5（原 B06）未完成事实载体 | **未闭** | 写入已真实存在；`fact-journal.read` 生产读点为 **0**。唯一实例仅向 refresh 传递及执行 append，不能证明恢复或展示系统读取。 |
| D6（原 B07）分辨率被空 contentKey 吞掉 | **原短路闭合；发现同职责新阻断** | `admission.js:106–115` 已比较实际 resolution；100→200 确实 versioned。但再次提交相同 200 时仍 versioned，重复入库，详见 §3 B5。 |
| D7（原 B01）撤回整块完成声明 | **部分完成，未闭** | 报告已撤回 40/47 条整体声明并列清单；但报告 `:181,183,212,214` 仍把 90/92/1081/1083 整行写成“甲／已实现”，实际含未交付正向义务及本轮已复现缺陷。 |
| D8（原 B08）1095 不涉及效力依据 | **闭合** | 原件 `S_CURRENT.json[5]` 的 S08 仍有效；fill 1095 已改为“未实现”，不再以“无独立接口”豁免。1096—1099 的互指主要界定范围，未发现相互结论替代证明。 |
| D9（原 B09）原始 grill 工作副本 | **未闭** | 按 B02 fill 中 G ID 对 CSV 精确匹配，共 22 行，状态全部为“未设计/未实现/未验收”。延期声明不构成闭合。 |

本轮实际执行：

```text
node --test tests/unit/platform/port-pool.test.js
27 pass / 0 fail

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B02
未实现 71 / 不涉及 4
PASS BATCH-TABLE B02

node tools/verify-readers.mjs
PASS ZERO-READER keys=542

需求包核查：
PASS_PACKAGE_CHECKS_ONLY
files=102 / zip_compared=true / functional_tests_executed=false
```

D3、D4、D6 使用 `node --input-type=module` 从标准输入执行隔离探针：SQLite 为 `:memory:`，加载现有迁移；请求采用合成客户端，未连接生产服务、未读取真实凭据。

既有用例复跑入口：

```powershell
node --test tests/integration/platform/accounts.test.js
node --test tests/integration/platform/refresh.test.js
node --test tests/unit/platform/works-admission.test.js
```

以上三组既有磁盘夹具测试本轮未重跑，不能将其历史通过数算作本轮运行结果。

## §2 三条专核实证

### 2.1 `fact-journal.read` 没有生产读点

执行：

```powershell
rg -n '\.read\(' src
rg -n 'createFactJournal|factJournal|journal\.read|platform-facts' src tests
```

生产代码 `.read(` 命中的是：

```text
src/server/library/routes.js:75
repairApproval.read(decisionId)
```

事实日志链为：

- `main.js:43`：创建唯一 `factJournal`。
- `main.js:123,161,163,214,219`：追加事实。
- `main.js:178`：将 journal 注入 refresh。
- `refresh.js:117–122`：只执行 `journal.append`。
- `fact-journal.js:15–24`：定义并返回 `read`，没有生产消费者。
- `tests/integration/platform/refresh.test.js:385`：测试调用 `journal.read()`。

因此，**文件可被测试读取成立，产品子系统实际读取不成立**。按本轮明确判据，D5 未闭。

`verify-readers` 自述“按属性名全局计数，不归因对象”，确实无法用 `repairApproval.read` 的命中证明 `factJournal.read` 有生产消费者。

### 2.2 六项资格逐项核对

依据原件 G-CAND-98／R09-PORT-01，六项均要求实际核验。

| 项目 | 源码 | 实际交付 |
|---|---|---|
| 实际监听 | `port-qualification.js:20–31,34` | 有 TCP 探测，能证明本地监听可连接。 |
| 有效 Cookie | `:35,48`；`main.js` 的 `qualifyPixivPorts` | 仅检查可解密凭据是否存在。`login.js:314–327` 没有证明当前有效。 |
| 目标资源访问授权 | `:40,49` | 请求 `/robots.txt`，未传 Cookie、未验证目标资源权限；不足以履行该义务。 |
| 出口健康 | `:41,50` | 仅以 status 非 null 判断；真实通道连接失败返回 `status:0`，仍被认定健康。 |
| 独立 IP／账号隔离 | `:38,51` | 将 `exit:${port}` 登记为出口标识，未取得实际 IP；还会覆盖已有共享出口映射。 |
| 当前冷却 | `:52`；`port-pool.js:108–118` | 未探测为 null；其余仅以本次是否 429 判断，池另外排除已登记冷却。不能据此证明六项完整真实核验。 |

关于 null，不能笼统说“六项全用 null 替代”：

- `status` 初始或异常时为 null。
- `cookieAccountUid` 在凭据不可得时为 null。
- `resourceAccess`、`exitHealth` 在 status 为 null 时为 false。
- `cooldownClear` 在 status 为 null 时为 null。
- `isolation` 不为 null，而是依据未经实测的出口标识计算。

**null 分支没有完成缺失能力。** 未探测时因资源、健康项为 false 而整体不合格，属于正确拒绝；它不能证明有效 Cookie、资源授权和真实出口核验已经交付。

另实测如下反例：

```text
输入：httpGet → {ok:false,status:0,errorKind:"connection"}
结果：qualified=true，failedItems=[]，probedStatus=0

输入：httpGet → {ok:true,status:200,headers:{requiresLogin:true}}
结果：qualified=true，failedItems=[]
请求：仅有 egress，没有 Cookie headers

已有同出口映射：
shared_before=true
qualifyPort 后：
qualified=true
shared_after=false
```

探针仅将 TCP 监听事件替换为合成成功事件，HTTP 结果采用现有 `http-get.js` 的返回形状，没有真实出网。这验证的是资格判定逻辑，不宣称完成真实网络正链。

核心复跑命令：

```powershell
@'
import net from 'node:net';
import {EventEmitter} from 'node:events';
import {createPortPool} from './src/server/platform/port-pool.js';
import {createPortQualifier} from './src/server/platform/port-qualification.js';
const old = net.connect;
net.connect = () => {
  const s = new EventEmitter();
  s.destroy = () => {};
  queueMicrotask(() => s.emit('connect'));
  return s;
};
try {
  const pool = createPortPool();
  const q = createPortQualifier({
    pool,
    httpGet: async () => ({ok:false,status:0,errorKind:'connection'})
  });
  console.log(await q.qualifyPort({
    port:7911, accountUid:'fixture',
    origin:'https://fixture.invalid', hasCredential:true
  }));
} finally {
  net.connect = old;
}
'@ | node --input-type=module
```

### 2.3 D4 已从管理账号取目标，双身份没有混回

独立内存探针设置：

```text
画师管理账号：target-a、target-b
授权身份：auth-only
凭据：合成 Cookie
```

启动核验实际调用：

```text
task.accountUid = auth-only
fetchProfileAll(target-a, synthetic-cookie)

task.accountUid = auth-only
fetchProfileAll(target-b, synthetic-cookie)
```

backfill 实际调用：

```text
cookiesFor(P, auth-only)
task.accountUid = auth-only
fetchProfileAll(target-b, ...)

cookiesFor(P, auth-only)
task.accountUid = auth-only
fetchIllustPages(99, ...)
```

源码对应：

- `refresh.js:47–48`：目标来自 `account` 表。
- `refresh.js:62–66`：授权身份只供应 Cookie、池账号隔离。
- `backfill.js:73–82`：profile 目标使用 `targetUid`。
- `backfill.js:55,60–61`：凭据和池身份使用 `authUid`；页请求使用目录返回的作品 ID。
- `main.js` 的 `onArtistAccountBound`：传入绑定账号作为目标、解析出的授权账号作为认证身份。

D4 原根因已修复。

## §3 阻断及最小改法

### B1：六项资格仍非真实完整核验，并会放行连接失败

影响 seq 92／1083。

证据见 §2.2。去掉常量 true 没有消除冒充：端口号仍冒充实际出口，凭据存在仍冒充有效，robots 成功仍冒充资源授权；`status:0` 更直接造成错误合格。

最小改法：在既有资格职责中取得对应真实证据，复用现有登录和出网权威实现；失败结果不得转为合格；不得用端口号覆盖实际出口映射。测试应覆盖真实通道的失败返回结构及共享出口。

### B2：事实日志只有生产写入，没有生产读取

影响 D5，涉及 90／1081、812／813。

最小改法：让已有责任方实际读取并处理未完成事实，完成恢复／展示所需链路；若消费方尚未交付，准确保留未实现及承接登记，不能将测试读取称为生产交付。不得为了通过读者扫描添加无业务作用的读取。

### B3：逐条报告仍将含缺口的正向义务判为已实现

整改报告：

```text
:181 seq 90   甲／已实现
:183 seq 92   甲／已实现
:212 seq 1081 甲／已实现
:214 seq 1083 甲／已实现
```

原文要求启动展示、在线核验、恢复交接、六项资格及真实流量行为，属于含正向行为的义务。`ledger/BATCH_PLAN.md:214–218,245` 不允许凭部分规格或测试判整条完成。

最小改法：新增后续证据报告，按原文义务段列实际交付、缺口和承接，不再沿用上述整行完成声明。保持证据只增不改。

### B4：原始 grill 工作副本 22 行仍未勾满

按 B02 G ID 精确匹配：

```text
匹配：22 行
状态“未设计/未实现/未验收”：22 行
```

例如 CSV 第 91、93 行的 G-CAND-96、98，仍为“待新E1设计／未执行”。

最小改法：实现缺口修复后逐行登记可回查的位置、实际证据及状态；不能照抄施工报告完成声明。按最高要求，本项仍阻断验收；“另派回填”仅是安排。

### B5：分辨率变更后，相同版本再次抓取会重复入库

位置：`admission.js:111–115`。

多页记录把**所有历史版本总行数**与本次页数比较。一旦已有两个历史版本，一页记录永远不能满足长度相等。

独立内存实测：

```text
输入分辨率：100x100 → 200x200 → 200x200
实际结果：independent → versioned → versioned
版本行：100x100、200x200、200x200
```

原件 GM-086 指不同分辨率／不同内容版本；GM-087 指后来新出现的有效内容。第三次输入没有新版本事实。

最小改法：在既有版本比较职责中比较对应页的版本事实，保留历史版本且识别重复抓取；不另建去重旁路。

复跑：

```powershell
@'
import {DatabaseSync} from 'node:sqlite';
import {migrate} from './src/server/db.js';
import {createAdmission} from './src/server/platform/works/admission.js';
const db = new DatabaseSync(':memory:');
try {
  migrate(db);
  const a = createAdmission(db);
  for (const resolution of ['100x100','200x200','200x200']) {
    console.log(a.admitSourceRecord({
      source:'P',sourcePid:'1',pages:[{resolution}]
    },{now:1}).result);
  }
  console.log(db.prepare(
    'SELECT resolution FROM work_version ORDER BY id'
  ).all());
} finally {
  db.close();
}
'@ | node --input-type=module
```

## §4 非阻断观察

1. **D3 UI 运行证据仍待补。** 本轮确认源码参数链及服务端两账号正反行为，未重新构建、未复跑浏览器用例；不将一审的跨批构建归因当作本轮实测。
2. **资格正链降级不能证明全链通过。** 集成测试 `port-qualification.test.js:116–120` 无自持端口时只验无凭据拒绝；即使正链执行，`:123–132` 也只断言 robots 转发，未证明有效 Cookie、资源权限、实际出口 IP。
3. **读者扫描存在对象归属盲区。** 本轮复现工具 PASS 与 `factJournal.read` 生产读点为零并存；功能缺口已计 B2，不重复计数。
4. **候选计数、字节单位需修正。** 21 个源码／测试文件加两份账目为 23；一审 8034 为字符数。
5. **D8“互不引用”措辞过强。** 四行存在范围互指；本轮未发现以互指代替独立证明，故不阻断。

## §5 五项表态

| 最高要求 | 本轮判断 |
|---|---|
| 功能完整 | **不满足**：资格核验、事实消费、版本识别有实证缺口；22 行 grill 未勾满。 |
| 模块化 | 已核链路基本保持注入和单向依赖；D4 目标／认证职责分离成立，不能据此判整体 PASS。 |
| 禁止补丁套补丁 | 未发现本轮以覆写链修补原缺陷；整改仍应落回资格、事实消费和版本比较既有职责。 |
| 禁止给不存在的东西加判定、校验 | **不满足**：`fact-journal.read` 仅测试调用、无生产消费者，不能以工具同名命中豁免。 |
| 必须留下良好的修改空间 | **不满足**：端口号伪装出口事实、历史版本集合与当前页集合混用，已导致错误行为。 |

阻断按独立整改对象计数：B1—B5，共 **5 项**；B1 内的资格子缺陷不重复计数。

FINAL: FAIL / 5