# B07 施工方案 · 整改 r2

## 0 结论

判据＝项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」，以派单头为准）。整改对象＝`artifacts/B07/plan.md`（唯一候选交付物），闭合一审全量 r2（`plan-first-review-r2.md` §4）两条阻断 FR2-B01、FR2-B02。候选改后整文件 56927 B / 354 LF / SHA-256 `156ec360f7e8056319550e58ae2820ff7a2d9f50d0f3eec9e5249e308944282d`；末行指纹自指正文口径 56818 B / 353 LF / `eca57f1dd26f15bec0c5da8ee2545bf8933af1502d0668800a3684734f31aff7`，两口径实测与复核口径见 §3。本报告只判本轮整改交付，不构成方案 PASS。

## 1 FR2-B01 — G540/G541 package 联动义务被收缩为「无对应域」→ 已闭合

### 1.1 改动行

- `plan.md:32`（§1 seq 519 行）：原位改写，删除「含不涉及段：旧 mpkg 命名/注册联动属旧工程代码，新工程无对应域」表述。
- `plan.md:107`（§2.4 package-root 契约行）：原位改写，增「联动保全语义唯一说明＝§7-14」指针。
- `plan.md:329`→`plan.md:333`（§7-14）：重写为唯一权威映射（①—⑥ 逐项承载）；行号 +4 源于 §6 本轮新增 4 行。
- §6 新增断言行：`plan.md:280`（`B07-519 包联动保全`）、`plan.md:282`（`B07-520 续传联动保全`）。

### 1.2 改前/改后摘录

`plan.md:32` 改前：

> | 519 | G-CAND-540 | 本批实现（含不涉及段：旧 mpkg 命名/注册联动属旧工程代码，新工程无对应域；本批只做字节保全复制与可选 `package_root` 独立根） | `migration/preflight.js`、`migration/copy.js`、`migration/switch.js`、`migration/routes.js`；`library/path-config.js`（`package_root`）；断言面＝§6-519 |

`plan.md:32` 改后：

> | 519 | G-CAND-540 | 本批实现（package 联动保全段不缺席：字节保全复制逐项承载，权威说明＝§7-14 ①—⑥；可选 `package_root` 独立根） | `migration/preflight.js`、`migration/copy.js`、`migration/switch.js`、`migration/routes.js`；`library/path-config.js`（`package_root`）；断言面＝§6-519 |

`plan.md:107` 改前：

> - `POST /api/library/package-root` `{dir}`：可选第二根；空串＝未配置；只存路径，不建包命名/注册域（519）。

`plan.md:107` 改后：

> - `POST /api/library/package-root` `{dir}`：可选第二根；空串＝未配置；只存路径，不建包命名/注册域；联动保全语义唯一说明＝§7-14（519）。

`plan.md:329` 改前：

> 14. **package 根＝`library_config.package_root` 可选第二根，只做字节保全复制与路径切换，不做旧 mpkg 的 `.mpkg/.bin` 命名/注册联动**。理由：旧联动只存在于旧工程代码，新工程规则账无对应域；519/520 的「保留文件名/不改二进制」由逐字节复制满足。替代＝把 mpkg 建成完整包管理域（无规则依据，违反第 4 项）。

`plan.md:333` 改后：

> 14. **package 根＝`library_config.package_root` 可选第二根；迁移对该根只做字节保全复制与路径切换，不新建包命名/注册管理域；G540/G541 的联动保全义务段（`rule-table.md:28—:29`）由字节保全复制逐项承载**：①保留旧画师目录名——`migration/copy.js` 按 rel_path 原名逐字节复制、不重命名（断言 `B07-519 包联动保全`：文件名字面集合迁移前后不变）；②匹配的 `.mpkg/.bin` 文件名——同一复制路径原名保留、字节不动；③pid/yid 归属或登记路径索引——G540 原文为「pid/yid 或登记路径索引」二选一，新工程取路径索引分支，载体＝管理库既有路径事实（画师目录＋`local_file.rel_path`，`library/presence.js` 既有核验），相对布局不变使该索引在新根下仍指同一文件、包内归属事实不变（断言 `B07-519 包联动保全`：迁移后逐条解析命中、行集不变）；④数据库真实路径索引与合法画师改名联动——迁移只切根指针（`library_config` 路径列），画师/文件路径事实行集不变，真实根切换即重映射；合法改名仍走既有改名链，迁移不触发改名数据（断言 `B07-520 续传联动保全`：迁移后既有改名链在新根行为不变）；⑤路径迁移重映射真实根目录——`migration/switch.js` 经既有 `path-config` 根切换（stageRoot/commitRoot），路径事实按新根解析（断言 `B07-519 包联动保全`）；⑥不改写 package 二进制——逐文件字节复制＋sha256 核验，续传前后每文件 sha256 相等（断言 `B07-520 续传联动保全`；§6-520 既有「不改 package 二进制」不变）。替代＝把 mpkg 建成完整包管理域（无规则依据，违反第 4 项）。

### 1.3 新增断言名与义务承载对照

权威说明唯一在 `plan.md:333`（§7-14），逐项落点：

- ① 保留旧画师目录名 → `migration/copy.js` 按 rel_path 原名逐字节复制、不重命名；断言 `B07-519 包联动保全`（`plan.md:280`）。
- ② 匹配的 `.mpkg/.bin` 文件名 → 同一复制路径原名保留、字节不动；同一断言（`plan.md:280`）。
- ③ pid/yid 归属或登记路径索引 → 依据 `rule-table.md:28` G540 原文「pid/yid 或登记路径索引」的「或」，新工程取路径索引分支；承载＝管理库既有路径事实（画师目录＋`local_file.rel_path`，`library/presence.js` 既有核验）＋`migration/copy.js` 相对布局不变；断言 `B07-519 包联动保全`（迁移后逐条解析命中、行集不变）。
- ④ 数据库真实路径索引与合法画师改名联动 → 迁移只切根指针（`library_config` 路径列），画师/文件路径事实行集不变；合法改名仍走既有改名链，迁移不触发改名数据；断言 `B07-520 续传联动保全`（`plan.md:282`）。
- ⑤ 路径迁移重映射真实根目录 → `migration/switch.js` 经既有 `path-config` 根切换（stageRoot/commitRoot）；断言 `B07-519 包联动保全`（路径事实按新根解析）。
- ⑥ 不改写 package 二进制 → 逐文件字节复制＋sha256 核验；断言 `B07-520 续传联动保全`（每文件 sha256 续传前后相等），并保留 §6-520 既有「不改 package 二进制」（`plan.md:281`）。

无载体字段处理：pid/yid 归属记录本身在新工程无 mpkg 注册域，依据＝`rule-table.md:28`「pid/yid 或登记路径索引」的「或」；替代承载点＝上述路径索引（`migration/copy.js` 相对布局不变＋既有 `local_file` 路径事实与 `library/presence.js` 核验）；等价性＝字节不动使同名相对路径仍指同一包内容，包内归属事实不因迁移改变。

### 1.4 红例可达性

- 文件名字面集合断言：迁移实现若重命名/规范化任一画师目录或 `.mpkg/.bin` 文件名，迁移前后集合 diff 非空 → 红。
- 新根解析断言：复制若改写相对布局，或根切换未重映射，任一路径事实在新根解析落空或行集变化 → 红。
- 非本根不启动、不改另一根：fixture 预置 gallery 与 package 两根，仅启动 gallery 根迁移 → package 根文件字面集合与逐文件 sha256 不变且无 package 迁移 job 启动；反向（仅迁移 package 根）同理。实现若顺带启动或改动另一根即红。

## 2 FR2-B02 — seq 53「先验证保留最新可用版本」缺专属可运行断言 → 已闭合

### 2.1 改动行

- §6-53 新增 `plan.md:268`、`plan.md:269` 两行；`:267` 主行、`:80` pruneBackups 契约行、`:325`（§7-6 实现口径）均未动。

### 2.2 改前/改后摘录

`plan.md:267`（改前既有，改后原样保留）：

> | 53 | `B07-53 可配置日常保留数`：PUT=3→5 份日常只留 3 份最新；import 快照 5 份不被清；EBUSY/未完成/pending-restore 指向文件保留；非法值 400 |

`plan.md:268` 新增：

> | 53 | `B07-53 校验通过才删超额`：最新 daily integrity_check 通过→才执行超额删除并产生 removed；反例（跳过 integrity_check 直接删超额）→必须红 |

`plan.md:269` 新增：

> | 53 | `B07-53 校验失败中止清理`：最新 daily integrity_check 失败→中止清理，removed 为空、全部现有 daily 保留；反例（校验失败仍删）→必须红 |

### 2.3 口径一致

两条新增断言均为 `plan.md:325`（§7-6）「打开最新一份 daily 做 integrity_check，通过才按超额删除」的唯一实现说法的验证面，未出现第二种实现说法；`plan.md:80`「删除前验证最新可用版本（53/766）」与之一致。

### 2.4 红例可达性

- 负例 1（不校验直接删 ⇒ 红）：fixture 置超额 daily，最新 daily 内容完好；实现若跳过 integrity_check 直接删，同 fixture 下 removed 非空且保留数低于配置值 → 与断言「通过→才执行超额删除」冲突即红。
- 负例 2（校验失败仍删 ⇒ 红）：fixture 将最新 daily 构造为损坏库（integrity_check 失败）；实现若仍删，removed 非空/该文件缺失且其余 daily 减少 → 与断言「中止清理、removed 为空、全部现有 daily 保留」冲突即红。

两条反例均以「使断言失败的最小实现偏差」构造，证明断言非恒真。

## 3 指纹重算与两口径实测

- 末行指纹口径（`plan.md:352` 指纹口径注）：对「整文件去除末行指纹行及其行尾 LF」的正文实测；指纹行自引用哈希不可自证，复核时按同口径去除末行后重算三值即应一致。
- 正文（上述口径）实测：56818 B / 353 LF / SHA-256 `eca57f1dd26f15bec0c5da8ee2545bf8933af1502d0668800a3684734f31aff7`，与末行自指三值一致（已复核）。
- 整文件实测：56927 B / 354 LF / SHA-256 `156ec360f7e8056319550e58ae2820ff7a2d9f50d0f3eec9e5249e308944282d`。
- 偏差说明：一审 r2 §1「正文 54286 B / 0d22be58」比本口径少计正文末行行尾的 1 个 LF，属字节计数边界差（r1 O-1 同一事实，r2 §1 已注明不改判）；本报告两口径均实测列出，不另造第三口径。末行指纹已于本轮落定，此后候选不再改动。

## 4 五项要求逐条表态（第 2—5 项）

2. **模块化**：本项整改只改 `plan.md` 文档表述与断言行，不新增代码路径；「不新建包命名/注册管理域」的选择与唯一映射收敛在 §7-14（`plan.md:333`），`:32`/`:107` 为指针，未新增模块、持有者或 `extends`。
3. **禁止补丁套补丁**：删除「无对应域」旁路表述，把义务承载归位到既有选择项 §7-14 与既有载体（`copy.js`/`switch.js`/`path-config.js`/`presence.js`/既有改名链），不新建第二实现、兼容层或后置迁移修缮。
4. **禁止给不存在的东西加判定**：新增断言全部挂在本批已声明契约（`migration/copy.js`、`migration/switch.js`、`library/path-config.js`、`backup/retention.js`）与既有面（`local_file` 路径事实、`library/presence.js`、既有改名链）上；未新建包管理域、未新增端点/字段/表。
5. **必须留下良好的修改空间**：联动保全的唯一权威说明只在 §7-14 一处；§6 只增断言行、不改既有行；后续实现若调整承载文件，只需同步 §7-14 对应项与 §6 对应断言行，单点改动。

## 5 记录卫生

- 本报告：U+FFFD=0；BEL=0；除 LF 外 C0=0；CR=0（行结束统一 LF，与同仓 `plan.md`、一审报告口径一致）；末行 `B07_PLAN_REMEDIATION_R2: DONE` 唯一。
- 候选 `plan.md`：U+FFFD=0；BEL=0；除 LF 外 C0=0；CR=0；末行唯一（重复计数=1 实测）。

PLAN_B07 整文件实测：bytes=56927 lf=354 sha256=156ec360f7e8056319550e58ae2820ff7a2d9f50d0f3eec9e5249e308944282d
PLAN_B07 正文实测（整文件去除末行指纹行及其行尾 LF）：bytes=56818 lf=353 sha256=eca57f1dd26f15bec0c5da8ee2545bf8933af1502d0668800a3684734f31aff7
B07_PLAN_REMEDIATION_R2: DONE
