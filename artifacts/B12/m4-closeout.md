# B12 M4 收口登记

日期：2026-12-01　范围：`SEQ=940,831`（PF-112、PF-003）
主题：Y／D `source` 回链解析、Pixiv 画师 UID 解析

**结论：`M4_CLOSEOUT: PASS`** —— 二审 `B12_M4_R2_SECOND_END: closed=2/3 fail=1`，F-02／F-03 闭合，F-04 按 `REVIEW.md` §4.4 分诊为观察。

## 一、审核链

| 轮次 | 席位 | 结论 |
| --- | --- | --- |
| 施工 | codeg 编码+审核组 | `artifacts/B12/m4-source-backlink.md`，`seq=2/2 gate=PASS` |
| 一审 | codeg 编码+审核组 | `B12_M4_FIRST_END: closed=8/8 fail=0 warn=7` |
| 二审 | codex/gpt-6.2-sol | `B12_M4_SECOND_END: closed=5/9 fail=4` |
| 整改 r1 | 执行席 | `artifacts/B12/m4-r1.md` |
| 一审 r1 | 组席 | `B12_M4_R1_FIRST_END: closed=4/4 fail=0 warn=6` |
| 二审 r1 | gpt-6.2-sol | `B12_M4_R1_SECOND_END: closed=1/4 fail=3` |
| 整改 r2 | 执行席 | `artifacts/B12/m4-r2.md` |
| 一审 r2 | 组席 | `B12_M4_R2_FIRST_END: closed=3/3 fail=0 warn=3` |
| 二审 r2 | gpt-6.2-sol | `B12_M4_R2_SECOND_END: closed=2/3 fail=1` |

## 二、交付内容

- 新增 `src/server/platform/source-url.js`（8742 B）：source URL → 身份事实的唯一解析点。覆盖语言段作品页、`member_illust.php`、`i*/img*` 旧域、带哈希 CDN、`_pN`／`_big_pN`／无页号、ugoira、`_master1200`／`_square1200`／`_custom1200`／`/c/` 前缀、`/i/<PID>`、Y／D 帖子别名、Yande MD5。
- `works/admission.js`：回链与页号统一委托 `sourceWorkOf`；`/i/<PID>` 标记 `lead`，不参与归同。
- `profile.js`：Pixiv 主页 → UID，含本地化、`member.php`、`/u/`、`/illustrations`、`pixiv.me`。
- `identify.js`：先判 HTTP 结果与终点可信，再解析；`member.php` 经跳转后仍完成 P 接口核对；失败与 challenge 保留未知。

## 三、分诊（`REVIEW.md` §4.4／§4.5）

- F-01（短链终点不可信仍产 UID）、F-02（`member.php` 302 后丢核对）、F-03（`originFinalUrl` 无供方）三条成立并闭合。
- **F-04 判观察**：Yande MD5 变体返回 `source`，在该分支无读点，但同一字段在 Y／D 帖子别名变体由 `admission.js:31` 生产读取；MD5 变体在 `lead:true` 处提前返回是正确控制流。按 §1.4 立法目的与最高要求 5（避免同一契约分裂成多套形状）不整改。分诊记录 `artifacts/review-dispatch/B12-m4-r2-second-triage.md`，口径已回填 `REVIEW.md` §5。
- 这是 F-04 的第 3 轮，按 §4.1 熔断后做误报分诊，不再局部微调。

## 四、技术出口

- 定向 46/46、B12 套件 252/252、全量串行 2496 pass / 0 fail / 1 skip（施工 r2 与二审 r2 各自复跑）
- 四校验器 PASS；`CODE_COUNT=0`（最大 19912 B）；归属快照 `modules=446 seq=254/2 missing=0 state=20`
- 需求包 `PASS_PACKAGE_CHECKS_ONLY`

## 五、账目

- **940**（PF-112）：保持 `已实现`，`loc` 补 `source-url.js:108,129,150,212` 与 `admission.js:27,63,186`，`ev` 补 `940-*` 三组用例与二审闭合结论。
- **831**（PF-003）：保持 `已实现`，`loc` 补 `profile.js:14,39` 与 `identify.js:54-68`，`ev` 补 `831-*` 三组用例。
- `fill.json` 与 `rule-table.md` 同步再生，`PASS BATCH-TABLE B12`（153 已实现／3 待依赖／6 未实现）。

## 六、观察挂账（非阻断）

- **W-01**：`source-url.js` MD5 变体返回 `{source, lead}`，`source` 在该分支无读者；若将来接入归同或日志会自然成为活字段。
- 一审 7 条观察（W-01…W-07）：动态聚合措辞、`pixiv.me` 跳转末端路径、重定向失败、`thumbnail` 字段、注释漂移、host 知识分布、`/users/<UID>` 基线说明，均不阻断。
- 二审 r2 无新增 WARNING。

## 七、遗留

- R-10 的「可信最终 URL 归同」路径：工程内无出网解析短链的入口，按 §四不新增出网路径，短链仅作线索（`lead:true`）；若将来出现允许出网并取得最终 URL 的入口，再按 `rulings.md:278` 接入。
- B12 剩余未实现 6 条：960、835、920、857、946、画师存在性（DEBT-06…11），见 `debt.md`。
