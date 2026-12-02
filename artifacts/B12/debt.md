# B12 欠账清单（批次第一段收口用）

账目载体：`artifacts/B12/fill.json`（与 `rule-table.md` 同步再生）。本文件只登记**去向**，不改判状态；`fill.json` 中对应行的 `owed` 字段指向本文件条目。

## 一、产品缺口（DEBT-01 至 DEBT-11 已全部清零）

- **已闭合（2026-11-30，二审 `M2_R22_SECOND: PASS` closed=4/4）**：DEBT-01（833 证据闸）、DEBT-02（832 自动改名与批事务原子性）、DEBT-03（945 归档复查与确认归档不复活）、DEBT-04（884 封面损坏重建与等待期缓存）、DEBT-05（907 人工重下与持久 force）。832 的重设计矩阵见 `artifacts/B12/m2-832-matrix.md`（27 格逐格对应用例）。
- **已闭合（2026-12-01，M3—M5 收口）**：DEBT-06（960 G 缺席守卫）、DEBT-09（857 暂缓照抓守卫）、DEBT-10（946 作品级三态状态机）及 DEBT-11 ①②③④；收口登记 `artifacts/B12/m3-closeout.md`、`m4-closeout.md`、`m5-closeout.md`。
- **已闭合（2026-12-02，M6 一审 r11 `PASS` / 二审 r5 `B12_M6_SECOND_R5: PASS` closed=1/1）**：DEBT-07（835 八种等价添加画师输入、唯一画师直接关联、多候选入人工队列）、DEBT-08（920 视口底部全局操作提示条、与 `NewArtistToasts` 隔离、DPY 真实结算提示）、DEBT-11 ⑤（946⑤ 生产探活 `baseUrl: config.platformBaseUrl` 注入与真实 Pixiv `/users/<uid>` WHATWG 词法 + `pixivUserVerdict` 双重核验）。收口登记 `artifacts/B12/m6-closeout.md`、`stage1-closeout.md`。

| 编号 | seq | 缺口 | 去向 |
|---|---|---|---|
| （清零） | — | DEBT-01 至 DEBT-11 全部闭合 | `m2…m6-closeout.md`、`stage1-closeout.md` |

## 二、待用户裁决（原件 `NO_GRILL`，不是缺陷）

**已裁决（2026-11-29，见 `rulings.md` R-03／R-04／R-05）**：857→DEBT-09、865／870／894／906／948→`已实现`、920→DEBT-08、835→DEBT-07、946→DEBT-10（多口一致性确认口径）。

**仍未决**：896（PF-068 同名来源/D 详情去重作者标签已查清，待确认去重口径或记 `不涉及`）。

## 三、口径已澄清、不阻断

- **918**（PF-090 画师列表按键勾选与快速定位）：义务已由 `src/web/artist-panel/PanelList.vue:122,131` 等实现，现有 `tests/e2e/artist-panel/selection.spec.js`、`fast-scroll.spec.js` 覆盖；B12 的 `918-no-auto-stream-switch` 守卫实测对象是 915／PF-087，不作本行证据。账目 `ev` 已按真实覆盖改写。
- **971**（FS023×GM_F09 冲突）：用户 2026-11-29 裁定按 B 取 GM 侧，见 `rulings.md` R-01。

## 四、待依赖（非欠账）

- 830 → `@B02`（画师来源主页直达的标签写入链）
- 842 → `@B02`（K 站准入与 403 可用性验收）
- 958 → `@B02`（Konachan `K` 正式启用 403 可用性验收）
