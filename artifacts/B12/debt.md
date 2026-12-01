# B12 欠账清单（批次第一段收口用）

账目载体：`artifacts/B12/fill.json`（与 `rule-table.md` 同步再生）。本文件只登记**去向**，不改判状态；`fill.json` 中对应行的 `owed` 字段指向本文件条目。

## 一、产品缺口（已判 `未实现`，本批自身缺交付）

**已闭合（2026-11-30，二审 `M2_R22_SECOND: PASS` closed=4/4）**：DEBT-01（833 证据闸）、DEBT-02（832 自动改名与批事务原子性）、DEBT-03（945 归档复查与确认归档不复活）、DEBT-04（884 封面损坏重建与等待期缓存）、DEBT-05（907 人工重下与持久 force）。832 的重设计矩阵见 `artifacts/B12/m2-832-matrix.md`（27 格逐格对应用例）。

**部分闭合（2026-12-01，二审 `M3_SECOND_R8_END: PASS` closed=6/6 fail=0）**：DEBT-11 的 ①②③④（R-07 画师存在性的传输层身份、端点专属信号、对照遍历、登录受限优先）由 M3 落地并独立回放验证；⑤（生产探活 baseUrl 注入与 `/users/<uid>` 主页形态）本轮无证据，待 M4 或专项单核实后再判闭合。DEBT-10 未结项，剩余作品级状态机（R-06）。收口登记 `artifacts/B12/m3-closeout.md`。

| 编号 | seq | 缺口 | 去向 |
|---|---|---|---|
| B12-DEBT-06 | 960 | 「历史来源 G 的缺席」无可运行证据：原 `ev` 只引 `artifacts/B12/plan.md:243`，方案不能证明实现缺席 | 另立施工单补守卫；验收＝真实来源清单／路由／适配器面上断言 G 无实现体 |
| B12-DEBT-07 | 835 | **添加画师的输入方式被限制成 UID／主页**：用户 R-02 要求主页、作品链接、图片 PID、作者 UID、yid、Y 站作者标签、D 站作者标签、did 全部接受。现实现拒绝作品 PID，且有守卫钉住该错误行为 | 另立施工单；验收＝八种输入都能识别到同一画师，多候选进人工确认；删除「拒绝作品 PID」守卫 |
| B12-DEBT-08 | 920 | **操作提示条缺失**：用户 R-04 定位置＝底部；`src/web` 现无右键／操作类通用提示条（`NewArtistToasts` 属 388—410 结果页轻提示，不得复用为本条） | 另立施工单；验收＝右键等操作后提示条在视口底部出现并自动消失，样式取原件构件，文案走 `labels.js` |
| B12-DEBT-09 | 857 | **暂缓不影响抓取缺可运行守卫**：行为已符合（抓取域零读 `source_reminder_snooze`），现有用例只覆盖提醒端点与 UI | 另立施工单补守卫；验收＝暂缓后同一画师仍在抓取面（真实队列或真实读面断言），非仅断言文件存在 |
| B12-DEBT-10 | 946 | **永久/暂时失败状态机未接线**：`source_confirmed_deleted` 无生产方，`confirmSourceDeletion`／`markTemporaryFailure`／`markRecovered` 无生产调用方，`failed_temporary` 从未写入；`classifyOutcome('http_404')` 抛 `unknown_outcome`；Y 的 `200+[]` 被当成 `ok` | 按 R-05／R-06 施工：① 站点层把「正确端点 + 专属信号」识别为 `source_not_found`（P 404+`error:true`、Y 200+`[]`、D 404+`RecordNotFound`）；② 先判 `errorKind` 再判信号，正文必须读完；③ 多口一致 + 池健康才算确认缺失；④ 确认缺失即置 `unavailable_confirmed`（用户 2026-11-30 裁定：不存在即按删除处理，不再要求历史记录）；⑤ 恢复成功回 `available`。验收＝两轮实测报告里的六对样本全过，且错路由 404／半读超时／裸 404 三类反例不置失效 |

| B12-DEBT-11 | 画师存在性 | **画师「不存在」识别不出来**：`account-health/probe-verdict.js:8-22` 的设计是对的（errorKind／403／429／非主页 404 → uncertain，只有主页 404/410 才判仍未恢复），但生产未接线：main.js:83 未注入 baseUrl，homepageUrl() 产出相对路径 /profile/<平台>/<uid>，请求必失败；/api/identify 对 404 页面仍走 parseHomepageUrl（只认 /profile/<platform>/<uid> 通用形态），真实 /users/<uid> 一律落到 uncertain | 按 **R-07** 施工（依据 `artifacts/B12/artist-existence-probe-2026-11-30/report.md`）：① 先查 `ok`／`outcome`，连接失败、超时、403／429、`cf-mitigated: challenge` → 保留原状态；② P 只认 `/ajax/user/<uid>?full=1`（存在＝200＋`userId` 精确匹配；缺失＝404＋`User has left pixiv or the user ID does not exist.`），通用 404 与 `/profile/all` 的 `body.illustIds` 空数组均不作判据；③ Y／D 按名字精确匹配，缺失＝完整 `200 []`，Y 的近似名不得取首条；④ 判「不存在」须三条全中：多口一致＋对照查询正常（同批再查一个已知存在的名字，对照也查不到即判站点降级、保留原状态）＋站点专属缺失信号；⑤ 生产探活须注入真实平台 baseUrl 并补 `/users/<uid>` 主页形态解析 |

## 二、待用户裁决（原件 `NO_GRILL`，不是缺陷）

**已裁决（2026-11-29，见 `rulings.md` R-03／R-04／R-05）**：857→DEBT-09、865／870／894／906／948→`已实现`、920→DEBT-08、835→DEBT-07、946→DEBT-10（多口一致性确认口径）。

**仍未决**：896（同名来源已解释，待确认是否记 `不涉及`）。

其中 **920**（PF-092 提示位置 UI-01—UI-08）另有取证说明：B12 的 `920-source-platform-filter` 守卫实测对象是 917／PF-089 的来源筛选，不作本行证据。

## 三、口径已澄清、不阻断

- **918**（PF-090 画师列表按键勾选与快速定位）：义务已由 `src/web/artist-panel/PanelList.vue:122,131` 等实现，现有 `tests/e2e/artist-panel/selection.spec.js`、`fast-scroll.spec.js` 覆盖；B12 的 `918-no-auto-stream-switch` 守卫实测对象是 915／PF-087，不作本行证据。账目 `ev` 已按真实覆盖改写。
- **971**（FS023×GM_F09 冲突）：用户 2026-11-29 裁定按 B 取 GM 侧，见 `rulings.md` R-01。

## 四、待依赖（非欠账）

- 830 → `@B02`（画师来源主页直达的标签写入链）
- 842 → `@B02`（K 站准入的标签写入链）
