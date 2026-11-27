# B09 施工方案 · 整改 r8（闭合二审增量 r5 两条阻断 R3-B01／R3-B02）

被改对象＝`artifacts/B09/plan.md`（唯一候选）。基线快照 `D:/tmp/b09-r5-before.md` 实测 90449 B、698 LF、SHA-256 `32d07af54ae93bb0609f442199acdf3945cd3ecc5bd13333e3723dc3e3041d7f`，与派单 §0 一致。整改后 `git diff --no-index -U0` 实测 19 hunk、+54/−28 行，全部归属两条阻断与末行指纹，无其他触碰。

## 1 R3-B01 · 末页落点绑定缺「同平台同作品」确认

**改法**：在唯一核验点 `verifyCandidate` 的落点绑定段增「落点确认」——对 `finalUrl` 应用该平台同一 WORK_PAGE_FORMS 形态规则解析平台与作品号，须与 `originalUrl` 解析的平台、作品号双向相等，方可取作者证据；`policy.js` 与 `WORK_PAGE_FORMS` 不加第二判据（`finalUrl` 解析复用同一形态规则）。同源末页作品号不等落 `not_verifiable_*` 族新增具名成员 `not_verifiable_work`（非新理由类别）；平台不等仅随跨域出现（平台按主机单点映射、`sameOrigin` 按 origin 比较，`src/server/platform/http-get.js:92/:117—118`），由既有 `redirect_off_domain` 分支承载，不设同源下不可达的第二平台分支。

| 改行号（整改后） | 改前摘录 | 改后摘录 |
|---|---|---|
| `plan.md:260—266` | 「落点绑定（R3-B01 定稿）：matched 的充分条件＝本次请求的 finalUrl 与解析元数据所在文档同一 URL…且该文档按 originalUrl 作品号锚点…双字段一致」 | 「落点绑定（R3-B01 定稿，r8 增落点确认——唯一核验点内实现，policy.js/WORK_PAGE_FORMS 不加第二判据，finalUrl 解析复用同一形态规则）：…且落点确认成立——对 finalUrl 应用该平台同一 WORK_PAGE_FORMS 形态规则解析平台与作品号，须与 originalUrl 解析的平台、作品号双向相等…」 |
| `plan.md:267—273` | 「redirectedOffDomain === true -> …redirect_off_domain（登记作品 URL → 302 → 未登记域 200 的末页即使含同名同 UID 元数据也不构成登记作品页证据）」 | 同上句保留，续加「平台由主机单点映射、sameOrigin 按 origin 比较（http-get.js :92/:117—118），同源下落点平台恒等于请求平台——平台不等仅随跨域出现，由本分支承载，不设同源下不可达的第二平台分支」 |
| `plan.md:274—277` | （无此分支） | 「落点确认不成立（finalUrl 形态不匹配或作品号不等）-> { checked:true, matched:false, reason:'not_verifiable_work' }（同源末页换作品号：落点不是被核作品页——not_verifiable_* 族新增具名成员，非新理由类别；现有理由无一能承载，依据登记 S-20）」 |
| `plan.md:280` | 「三项绑定全成立 -> …reason:'ok'」 | 「四项绑定全成立 -> …reason:'ok'」 |
| `plan.md:284` | 拒核枚举止于 `redirect_off_domain` | 枚举续加 `not_verifiable_work` |
| `plan.md:620`（原 `:594`） | 归属核对＝双字段一致＋落点绑定（finalUrl＝解析文档且未跨域） | 归属核对增「且落点平台与作品号同请求双向相等——同源末页换作品号 `not_verifiable_work` 拒核」 |
| `plan.md:693`（原 `:667`） | S-20 绑定仅「finalUrl＝被解析文档、未跨域跳转」 | S-20 增「落点平台与作品号同 originalUrl 双向相等——同源末页换作品号 → not_verifiable_work」，理由列登记现有理由无法承载的逐条依据；替代方案列增「只比作者元数据不确认落点作品」反例命中行 |
| `plan.md:724`（原 `:698`） | 旧末行指纹 | 新末行指纹（见 §5） |

**断言名**：`plan.md:607`（§6.2 段5）新增具名反例断言「523 同源末页换作品号不核实」，并增枚举句「同源末页换作品号（`not_verifiable_work`——落点平台与作品号须与请求双向相等方可取作者证据，R3-B01 落点确认）」。

**反例可达性**：请求 pixiv `/artworks/900001`，同源末页 `/artworks/900002`（200、`redirectedOffDomain:false`）。整改前链路：末页预载数据同时含 `illust.900002` 与 `illust.900001`，被核号条目字段 `'123'`/`Alice` 与 identity 一致 → 走到 `author_not_attributed` 之外、`matched:true → verified_original`。整改后：`redirectedOffDomain === false`（不过 `redirect_off_domain`），落点确认对 `finalUrl` 解析出作品号 `900002 ≠ 900001` → `not_verifiable_work`、`matched:false` → runner 写 attempt 留证 → assess 步骤 7 判 `index_only`，不写 `verified`、不提前停止。断言「523 同源末页换作品号不核实」以该输入直达新分支；分支先于作者元数据比较，反例不依赖末页作者字段的具体取值。

## 2 R3-B02 · 回查未用身份参照 `platform` 命名空间约束比较

**改法**：核对端在前置判定（不出网）增身份命名空间分支——主机已登记但 `identity.platform ≠ 该主机平台` → `not_verifiable_platform`，不成立 matched、不归组；身份参照形状保持 `identityOfCandidate` 单点输出的 `{ platform, name, uid }`（未拆成无命名空间双字段），消费点直接读 `identity.platform` 取平台，与 key 平台段同一单点构造、恒一致，不解析 key 字符串、不读候选 author 字段、不新增第二映射表；`view-artist` 绑定查询同按 key 自身命名空间段 `(platform, accountUid)` 双字段匹配。

| 改行号（整改后） | 改前摘录 | 改后摘录 |
|---|---|---|
| `plan.md:136—138`（原 `:135—136`） | 「…身份映射外的索引条目 platform 原样登记、其 UID 不生效）；」 | 续加「核验端按该 platform 命名空间约束比较——作品页证据平台 ≠ 该 platform → not_verifiable_platform 不核实，§2.5 verify.js 前置判定，R3-B02」 |
| `plan.md:191—193`（原 `:189—190`） | 「verify.js 消费 { platform, name, uid } 作核对参照，不另算第二套、不设第二身份映射表」 | 「…作核对参照——platform 即核对命名空间（uid:* 只接受同平台作品页证据，R3-B02），消费点直接读该字段取平台、不从 key 字符串二次解析（与 key 平台段同一单点构造，恒一致），不另算第二套、不设第二身份映射表」 |
| `plan.md:219—222`（原 `:215—217`） | 「归属核对＝作品页作者元数据双字段一致＋落点绑定（R3-B01）」 | 续加「＋身份平台命名空间约束（key 平台只接受同平台作品页证据，R3-B02）」 |
| `plan.md:230—232`（原 `:226—227`） | 「identity 入参＝identityOfCandidate(candidate) 的同一输出（单一身份构造点：…）」 | 续加「identity.platform 即比较命名空间（R3-B02 r8 定稿）：作品页证据只在与 identity.platform 相同平台的页面上取；消费点直接读该字段取平台，不解析 key 字符串、不读候选 author 字段——key 的平台段与该字段由 identityOfCandidate 单点构造，恒一致（§2.5），无第二映射表」 |
| `plan.md:241—242`（原 `:236`） | 「匹配规则＝userId === identity.uid 且 userName === identity.name（同一 JSON 双字段一致）。」 | 续加「链接平台＝identity.platform 已由前置判定的身份命名空间检查保证，此处不重复判平台，R3-B02」 |
| `plan.md:244—254`（原 `:238—245`） | 前置判定顺序＝未登记先于形态，两分支 | 顺序改「未登记先于身份命名空间先于形态」，增分支「主机已登记但 identity.platform ≠ 该主机平台 -> …reason:'not_verifiable_platform'（R3-B02：身份命名空间约束——uid:* key 只接受与其 key 平台相同的作品页证据；跨平台同号同名不成立 matched、不归组（524/525），链接不出网即拒核）」 |
| `plan.md:363—367`（原 `:341—343`） | 分组注释归属核对＝双字段一致（R3-B01） | 增「＋落点绑定（R3-B01）＋身份平台命名空间约束（R3-B02）…跨平台同号同名经命名空间约束不核实、不进组」 |
| `plan.md:440—442`（原 `:414—419`） | 「key 以 'uid:' 开头（platform+uid 可得）→ listEffectiveAccountsByPlatformUid…」 | 续加「platform、accountUid 取自 key 自身命名空间段（uid:<platform>:<uid>，identityOfCandidate 单点输出，不从候选 author 字段二次解析），查询按 (platform, accountUid) 双字段匹配——跨平台同号同名不命中他平台绑定、不产生 artistId（R3-B02）」 |
| `plan.md:513`（原 `:487`） | verify.js 职责行止于「双字段一致（S-20/R3-B01）」 | 续加「＋落点绑定（S-20/R3-B01）＋身份平台命名空间约束（S-21/R3-B02）」 |
| `plan.md:634`（原 `:608`） | 绑定查询未写 platform 来源 | 增「platform、accountUid 取自 key 自身命名空间段…查询按 (platform, accountUid) 双字段——跨平台同号同名不命中他平台绑定、不产生 artistId（R3-B02）」 |
| `plan.md:694`（原 `:668`） | S-21 止于「回查参照消费 identityOfCandidate 同一输出」 | 续加命名空间约束、消费点取平台方式与 view-artist 双字段匹配；理由列增跨平台同号同名反例；替代方案列增「核验端按链接主机平台比较而不约束身份平台」命中行 |

**断言名**：`plan.md:607`（§6.2 段5）新增「523 跨平台身份证据不核实」；`plan.md:620`（§6.3 段5）新增「524 跨平台同号同名不进已核实组」；`plan.md:634`（§6.4 段5）新增「525 跨平台同号绑定不命中」。

**反例可达性**：`header.index_id` 映射 twitter、`data.member_id='123'`、名称 Alice、首个非索引链接 pixiv `/artworks/900001` → `identityOfCandidate` 仍产 `uid:twitter:123`（§2.4 候选生成契约不变）。整改前：核验器按 pixiv URL 选证据表，只比号码与名字，pixiv 真实作者恰为 `'123'`/`Alice` 时 `matched:true`，以 twitter key 归组。整改后：前置判定第三分支检出 `identity.platform('twitter') ≠ 链接主机平台('pixiv')` → `not_verifiable_platform`、不出网即拒核 → `index_only`，524 不进已核实组、525 绑定查询按 key 命名空间段查 twitter 不命中 pixiv 同号绑定。三个断言分别以 verify 单测（假站 pixiv 响应）、grouping 单测、view-artist 集成测试（账号表预置 pixiv 绑定 `(pixiv,'123')`，key=`uid:twitter:123` → 0 有效行）直达。

## 3 未触碰面

19 个 hunk 中除上两表所列与末行指纹外无其他改动；§1 范围、§3 状态持有者、§5 依赖顺序、`[选择]` 标记数（3 处）、seq 断言行数结构不变。`plan.md:716` 的 `PLAN_B09: DONE` 字面量为 §8.2 指纹命令文档内嵌正则（原有内容），非独立标记行。

## 4 五项最高要求逐条表态

1. **功能完整**：两条反例路径在唯一核验点内被具名理由拒核，拒核经 runner 写 attempt、assess 消费、524/525 断言直达，不丢 seq 覆盖；§6 断言名与载体已同步登记。
2. **模块化**：落点确认与命名空间约束都只在 `verify.js` 一处消费 `WORK_PAGE_FORMS`/`identity.platform` 公开输出，不深引用他模块内部；未新增 `extends`、未新增状态持有者；`policy.js`/`WORK_PAGE_FORMS` 无第二判据。
3. **禁止补丁套补丁**：未新建文件、未加旁路或兼容层；`not_verifiable_work` 是既有 `not_verifiable_*` 族的一个具名成员（判据仍落同一核验点），平台不等的承载复用既有 `redirect_off_domain`，同一规则仍只有一个权威实现。
4. **禁止给不存在的东西加判定、校验**：新分支均有可达输入（同源换作品号、跨平台同号同名反例沿实际调用链可达）；同源下平台不等不可达，故不设第二平台分支；未为「以后可能」加回退。
5. **必须留下良好的修改空间**：新增受支持平台仍只动 `WORK_PAGE_FORMS` 一处（落点确认复用同一形态规则，不随平台复制判据）；同一事实单点表示（身份参照 `{platform,name,uid}` 一份、key 一份、无第二映射表）；改拒绝理由只需动核验点与 §6 对应用例名。

## 5 指纹与记录卫生

整改后 `artifacts/B09/plan.md` 实测：

| 口径 | bytes | lines/LF | sha256 |
|---|---|---|---|
| 整文件（含末行） | 97910 | 724 LF | `dd25b094ae9072b56ec59f28ed042140fd968e5d8f974873900edc33282e3a12` |
| 去末行及其前导 LF | 97800 | 723 | `f5d90de5bcf879073ff7ceef8c06eb4a8aadbfb4f0350d14f6528b32c1c36bed` |
| 自指正文（§8.2 命令口径，保留末行前导 LF） | 97801 | 723 | `6a7a064a157a973748e8aac16ccb40e266e573781a66cbbe6dffe0fa742c4b50` |

末行 `PLAN_B09: DONE bytes=97801 lines=723 sha256=6a7a064a…42c4b50` 与自指正文口径逐字段相等；`PLAN_B09: DONE` 行首标记仅在 `plan.md:724` 出现一次。记录卫生实测：U+FFFD＝0、BEL＝0、CR＝0、C0（除 LF/TAB）＝0。

本报告末行三值＝候选 `plan.md` 末行指纹（自指正文口径），与 `PLAN_B09: DONE` 逐字段相等。

REMEDIATION_B09_R8: DONE bytes=97801 lines=723 sha256=6a7a064a157a973748e8aac16ccb40e266e573781a66cbbe6dffe0fa742c4b50
