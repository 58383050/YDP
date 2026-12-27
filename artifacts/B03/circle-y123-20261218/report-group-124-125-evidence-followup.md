# 124/125 历史原件、RAR、非 V5 字节与移除依赖证据补齐报告

日期：2026-12-20  
范围：`BATCH=B03,B04,B05`；`SEQ=3,131,124,125`（3/131 仅为批次校验锚点，本轮不改变其状态；实质核查为 seq 124/125）。  
模式：只读核查与报告。未改产品、测试、共享矩阵、配置、运行库或构建物，未启动服务、未构建、未提交。唯一写入为本报告。

## 1. 结论摘要

本轮补齐了此前 `report-group-full-grill-acceptance-rebuild.md` 登记的 124/125 历史证据缺口，核心结论如下：

1. **两份 RAR 已定位并校验**：位于获准只读参考目录 `D:\program files\tools\codex-yande-pixiv`，`UnRAR t` 均退出 0。
2. **非 V5 字节完整**：两份 RAR 共 946 个非 V5 文件（874 + 72），与 R274 正式编码交接包 `01_真实项目源码_只读947份/` 中对应文件逐文件 SHA-256 全等，**0 不匹配、0 缺失、0 多出**。
3. **V5 专属文件未交接**：`codex-yande-pixiv.rar` 内 11 个 V5 专属文件（`tools/rollback_v5.py`、`web/v5-dashboard.js`、`web/v5-shell.css`、`web/v5-shell.js` 及 7 个备份）均不在 947 份交接中；`yande-pixiv.rar` 无 V5 文件。
4. **原 Yande.re JS 原件一致**：947 份交接中的 `Yande.re 瀑布流浏览-0.37.5.user.js` 与 R275 输入包、`sources/frozen/` 冻结副本、`sources/SOURCE_RECORD.json` 均为 469175 字节、SHA-256 `C2E1AEE9F250F17069E2DDA5E74B00F4C5DA7D20FB88FAEA0AC4E42EA75696CC`。
5. **947 份交接自洽**：R274 交接包自带 `SHA256SUMS.csv` 的 947 条源码记录与包内 947 个文件逐项一致（0 缺失、0 多出、0 哈希/大小不符）。
6. **新核心已无 V5 依赖**：当前 `src/` 与 `package.json` 无 V5 文件名、无 V5 标识符、无旧工程导入/运行时读取；`vendor/` 不存在；`package.json` 仅含 Node/npm 依赖。唯一旧工程路径字符串是 `src/server/similarity/comparator.js:22` 的 `CONSTANTS.provenance.source` 来源说明，不是文件读取或模块依赖。
7. **旧源码不是 V5-free 可运行基线**：947 份非 V5 旧源码中仍有 13 个文件引用 V5 外壳（如 `app/native.py:153-154,676`、`app/server.py:598,601`、`web/ui.js:22,38`）。这证明“删除 V5 依赖后的运行与功能完整性”应由新工程实施验收承担；不能拿旧工程当无 V5 运行基线，也不能为让它运行而改动非 V5 原字节（seq 125 明确禁止）。
8. **仍未闭合的义务**：`EA-124-02`（保留所有已确认非旧版功能）和 `EA-125-04`（删除 V5 依赖后的运行与功能完整性）需要产品/运行验收，本只读报告不判 PASS。本单未运行测试、构建或服务。

## 2. 原始义务与现行拆分

原始依据：`ledger/rules.jsonl` seq 124/125（`G-CAND-131/132`）；`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` index=124/125；`06_后发工程决定与裁决/R275_后发工程决定.md` 第 1–7 项。

### seq 124 / G-CAND-131

原文：

> choice: DIRECT / EXCLUDE_V5_IMPLEMENTATION_FROM_NEW_CORE__PRESERVE_HISTORY_AND_ALL_LOCKED_FUNCTIONS  
> topic: 后发核心实现范围调整：V5不再属于核心代码，从新核心依赖及主实现基线移除，原始源码仅作只读历史证据  
> rule: 旧版外壳及其专属代码、历史说明不进入当前核心交接；保留所有已确认非旧版功能。原始工程不在需求访谈阶段修改。

### seq 125 / G-CAND-132

原文：

> choice: LOCKED  
> topic: 从新交接中剔除V5专属实现和冗长V5说明；必须继续携带完整的其他真实项目源码  
> rule: 仅V5专属文件不交接，原项目其他真实源码（两份RAR所含非V5文件及原Yande.re JS）完整按原字节交接。简化的是阅读入口，不删真实项目文件；对非V5文件不得擅改其实现代码。删除V5依赖后的运行与功能完整性须另作实施验收。

现行拆分（`artifacts/acceptance/effective-acceptance.csv`，本轮只读未改）：

| 条款 | 独立义务 | 本轮证据结论 |
|---|---|---|
| EA-124-01 | 旧版外壳及其专属代码、历史说明不进入当前核心交接 | V5 代码排除已证：11 个 V5 文件不在 947 交接；当前 `src/` 无 V5。历史说明的编辑质量未在本轮逐句审查。 |
| EA-124-02 | 保留所有已确认非旧版功能 | 947 非 V5 源码字节保全已证；但“功能保留”是产品行为验收，不能由文件字节替代。仍未验收。 |
| EA-124-03 | 原始工程不在需求访谈阶段修改 | 历史流程约束；本轮只读，未修改旧工程；无新反证。保持历史状态。 |
| EA-125-01 | 仅 V5 专属文件不交接 | 已证：RAR 中 11 个 V5 文件全部不在 947 交接。 |
| EA-125-02 | 两份 RAR 非 V5 文件及原 Yande.re JS 完整按原字节交接 | 已证：874+72 个非 V5 文件逐文件 SHA-256 全等；原 Yande.re JS 与冻结副本/SOURCE_RECORD 一致。 |
| EA-125-03 | 简化阅读入口不删真实项目文件；非 V5 文件不得擅改实现代码 | 已证：947/947 与包内清单一致；946 个非 V5 文件与 RAR 字节全等，0 不匹配。 |
| EA-125-04 | 删除 V5 依赖后的运行与功能完整性须另作实施验收 | 静态依赖已核：新核心无 V5 依赖；旧源码仍引用 V5。未运行测试/构建，运行与功能完整性仍未验收。 |

## 3. 历史原件与校验值

### 3.1 原始包

| 对象 | 路径 | 字节 | SHA-256 | 说明 |
|---|---|---:|---|---|
| R274 正式编码交接包 | `C:\Users\24964\Downloads\Grill-me_v6.177_R274_G557_ARB01A_现行规则最终裁决_正式编码交接.zip` | 5499361 | `EFA6A045B10F1CDFC2163B0716472152AC61E2FF4B1880FA0599746A6A62EFCD` | 1016 条目；含 `01_真实项目源码_只读947份/`；与 `来源身份.json` 的 `source_package_sha256` 一致 |
| R275 新工程输入包 | `C:\Users\24964\Downloads\Grill-me_R275_新工程输入包.zip` | 954101 | `16BA4692098C5FDDA420F50427BD9A9F1112F8542E1398236D29DAF911869115` | 与同目录 `.sha256.txt` 一致；含 `01_唯一授权代码基底/Yande.re 瀑布流浏览-0.37.5.user.js` |
| R275 D018 增补包 | `_intake/R275_D018_package.zip` | 1037045 | `7015FAA2E05BCFA9E81D1739EB7E4615B8B870D8B2277DF4334464B04B0558EC` | 102 条目；**不含 RAR**。此前报告只检查该增补包，故得到 `source_archive_compared=false` |

### 3.2 两份 RAR

| 对象 | 路径 | 字节 | SHA-256 | 修改时间（+08:00） | 条目/文件/目录 | V5 文件 | 非 V5 文件 |
|---|---|---:|---|---|---|---:|---:|
| codex 源码 RAR | `D:\program files\tools\codex-yande-pixiv\codex-yande-pixiv.rar` | 4138732 | `FB9FCAEF2AB0812922E9C23C7455D1C769E772DFAB6E6E3853D1BA3D0801219E` | 2026-10-23T23:04:26.1250423 | 905 / 885 / 20 | 11 | 874 |
| yande 源码 RAR | `D:\program files\tools\codex-yande-pixiv\yande-pixiv\yande-pixiv.rar` | 192759 | `10125A5A34213744AE923A7C03C9B2DE3A85BDFA988051EE1BCD6CE55E974450` | 2026-10-23T23:03:24.0676221 | 115 / 72 / 43 | 0 | 72 |

`UnRAR.exe t -idq` 对两包均退出 0；`UnRAR.exe x -o+ -idq` 解到系统临时目录 `D:\tmp\r275-124-125-evidence-bbe0f990dcf64b29beabdf7d3c48e1d8` 后核对，临时目录不在仓库内。

### 3.3 原 Yande.re JS

| 位置 | 字节 | SHA-256 |
|---|---:|---|
| R274 交接 `01_真实项目源码_只读947份/Yande.re 瀑布流浏览-0.37.5.user.js` | 469175 | `C2E1AEE9F250F17069E2DDA5E74B00F4C5DA7D20FB88FAEA0AC4E42EA75696CC` |
| R275 输入包 `01_唯一授权代码基底/Yande.re 瀑布流浏览-0.37.5.user.js` | 469175 | `C2E1AEE9F250F17069E2DDA5E74B00F4C5DA7D20FB88FAEA0AC4E42EA75696CC` |
| `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` | 469175 | `C2E1AEE9F250F17069E2DDA5E74B00F4C5DA7D20FB88FAEA0AC4E42EA75696CC` |
| `sources/SOURCE_RECORD.json` 登记值 | 469175 | `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc` |

另：RAR 内 `vendor/waterfall/Yande.re 瀑布流浏览-0.37.5.8377集成版.user.js`（477194 字节，SHA-256 `18382AD03CD1768FE1A3A0692802F22E6172A53999D1AE8E9FB63822FD719602`）属于 874 个非 V5 文件之一，已随 947 交接按原字节保全；它不是唯一授权代码基底，仅作历史源码证据。

## 4. 非 V5 字节逐文件对照

对照方法：用 .NET `ZipFile` 读取 R274 交接包 947 个源码条目并计算 SHA-256；用 `UnRAR` 解包两 RAR 后用 `Get-FileHash` 计算 SHA-256；按相对路径逐项比较。

| 对照 | RAR 非 V5 文件 | 947 中对应文件 | 共同 | SHA-256 相等 | 不匹配 | RAR 独有 | 947 独有 |
|---|---:|---:|---:|---:|---:|---:|---:|
| `codex-yande-pixiv.rar` ↔ `codex-yande-pixiv/` | 874 | 874 | 874 | 874 | 0 | 0 | 0 |
| `yande-pixiv.rar` ↔ `yande-pixiv/` | 72 | 72 | 72 | 72 | 0 | 0 | 0 |
| 原 Yande.re JS | — | 1 | 1 | 1 | 0 | — | — |
| 合计 | 946 | 947 | 947 | 947 | 0 | 0 | 0 |

字节量：codex 非 V5 共 11887770 字节；yande 共 367428 字节；原 Yande.re JS 469175 字节；947 合计 12724373 字节。RAR 内 V5 共 11 个文件、212563 字节。

947 份清单的汇总指纹（按相对路径排序后，以 `相对路径:sha256` 每行一条、LF 连接、UTF-8 无 BOM 计算）：`00BE225D67F7349AD7E8DD0AE0E38A066331C0933FB90780184ADCB875793CB5`。

交接包自带 `SHA256SUMS.csv` 复核：`source_entries=947`，包内源码文件 947，清单 947，`missing=0`、`extra=0`、`hash_or_size_mismatch=0`。

## 5. V5 专属文件清单（未交接）

以下 11 个文件均在 `codex-yande-pixiv.rar` 内，均不在 947 份交接中：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `tools/rollback_v5.py` | 1979 | `CEA7A8CC83828BE7B00D005332D9EFAAD5E0A70285BF259203D641DE560CA21C` |
| `web/v5-dashboard.js` | 2547 | `8F354E92F4E6EE0784206174F7261C169F8544C391F83A69D44E71BB62DB6120` |
| `web/v5-shell.css` | 10405 | `D1F0A2D7405CB41C19521FB9408B4D2273EEED51BFF7D5DAA368E782392F71EA` |
| `web/v5-shell.js` | 25320 | `0392CBEAC2AC453C8DBF2252CB4F218FD87B927962D4A67FF89B84BF137D5675` |
| `web/v5-shell.js.bak-20261018-003253` | 23587 | `A5DECF2C8A3820C4F99A9D50DD79B9487E58B2B04E0C827E05112512E684DD76` |
| `web/v5-shell.js.bak-20261018-004927` | 24216 | `631DDB67A27C8E879D14BB54B6CDC6C3BA6DB75D8F5D1A889A8F848661E713C1` |
| `web/v5-shell.js.bak-20261018-005345` | 24881 | `07DD6405E470D445BF547B94511AAC3D4A7F13880D849539CB5BF4ECEF76BE04` |
| `web/v5-shell.js.bak-20261018-014950` | 24907 | `4901ABACAEEA43CC4ECB3260EFB9BCC19C6C3575AC66D704A57B567F9A1C63CC` |
| `web/v5-shell.js.bak-20261018-015026` | 24907 | `4901ABACAEEA43CC4ECB3260EFB9BCC19C6C3575AC66D704A57B567F9A1C63CC` |
| `web/v5-shell.js.bak-20261018-015405` | 24907 | `4901ABACAEEA43CC4ECB3260EFB9BCC19C6C3575AC66D704A57B567F9A1C63CC` |
| `web/v5-shell.js.bak-20261018-015501` | 24907 | `4901ABACAEEA43CC4ECB3260EFB9BCC19C6C3575AC66D704A57B567F9A1C63CC` |

`yande-pixiv.rar` 无 V5 文件。

## 6. 移除依赖证据

### 6.1 旧源码仍引用 V5（13 个非 V5 文件）

对解包后的 946 个非 V5 旧源码检索 `DPYV5|enhanceV5Dashboard|v5-shell|v5-dashboard|rollback_v5|v5-nav|ui_v5`，命中 13 个文件：

- 运行/界面耦合：`web/ui.js`（`window.DPYV5`，:22、:38）、`web/artist-list.js`（:21、:165、:169、:172）、`web/supplement-review.js`（:118）、`app/dashboard.py`（`window.enhanceV5Dashboard`，:259-260）、`app/native.py`（:153-154 将 `v5-shell.js/css` 纳入版本并注入 `/unified/v5-shell.css`；:676 读取 `web/v5-dashboard.js`）、`app/native_ui.py`（:17 读取 `v5-dashboard.js`）、`app/server.py`（:598 服务 `/unified/v5-shell.js`；:601 把 `web/v5-shell.js` 追加进 `ui.js`）、`app/y_review.py`（:16 注释说明 `v5-shell.js` 消费 `window.__OpenYReview`）。
- 补丁/探针工具：`tools/patch_artist_list_scroll_jump.py`、`tools/patch_dedupe_a16_shared_export.py`、`tools/patch_nav_autohide.py`、`tools/patch_restart_flow.py`、`tools/probe_nav_autohide.js`。

结论：旧工程本身依赖 V5 外壳，V5 文件被排除后旧工程不是可独立运行的 V5-free 基线；但 seq 125 同时要求非 V5 文件原字节不得擅改，因此不能通过改旧源码来补运行。该义务只能由新工程的实施验收承担。

### 6.2 新核心无 V5 依赖

只读检索当前仓库：

- `rg -n -i "DPYV5|enhanceV5Dashboard|v5-shell|v5-dashboard|rollback_v5|v5-nav|ui_v5" src package.json` → 退出 1，0 命中。
- `rg --files src` 过滤 `(^|[/\\])(v5|rollback_v5)` → `none`。
- `vendor/` 不存在；`package.json` 依赖为 `puppeteer-core`、`sharp`、`undici`、`vue`、`vuetify`，开发依赖为 `@playwright/test`、`@vitejs/plugin-vue2`、`sass`、`vite`，无 V5/旧工程包。
- `rg -n "codex-yande-pixiv|vendor/waterfall|yande-pixiv" src package.json` 仅命中 `src/server/similarity/comparator.js:22` 的 `CONSTANTS.provenance.source` 字符串；该文件实际导入 `sharp`、`../image/content-cache.js`、`../image/format.js`，未读取该路径。该字符串是算法来源说明，不是运行时依赖。

因此，新核心的 V5 依赖移除有静态证据；但“运行与功能完整性”仍需实际测试/构建/实机验收，本单未执行，不能以静态扫描替代。

## 7. 与现有报告的差异

1. `report-group-full-grill-acceptance-rebuild.md` 只检查了 `_intake/R275_D018_package.zip`（102 条目、无 RAR），故登记“两份 RAR 缺失、非 V5 清单与逐字节对照未证”。本轮从 R274 正式交接包和获准只读参考目录补齐了这两份 RAR 及 947 份交接，证据缺口已闭合。
2. `report-astra-phase2-gates-analysis-test-prep.md` 引用的 `source_archive_compared=false` 来自未传 `--r274` 的包检查。本轮带 `--r274` 运行 `核查R275.py` 时，因**无关文件** `03_按模块检索当前规则/M05_S04二级检索索引.csv` 的历史哈希不一致而退出 1：
   - R275 来源记录期望 `original_R274_sha256=57eda0036f4bfa301e9641341090f9abe0b5790e17b255bd2041e9688b3cd3db`、82447 字节；
   - 当前 R274 交接包内该文件为 82707 字节、SHA-256 `C19E0631C5FABE4CF90BFEB97FA82A43698A98A7D2FF6A577F86B9B5D4CDCE3C`。
   该不一致不影响 `01_真实项目源码_只读947份/` 的 947 份源码；124/125 结论以本轮直接逐文件 SHA-256 对照为准，不依赖该检查器的 `source_archive_compared` 标志。

## 8. 复现命令（PowerShell，仓库根）

```powershell
# 1. 包与 RAR 哈希
Get-FileHash -Algorithm SHA256 'C:\Users\24964\Downloads\Grill-me_v6.177_R274_G557_ARB01A_现行规则最终裁决_正式编码交接.zip'
Get-FileHash -Algorithm SHA256 'D:\program files\tools\codex-yande-pixiv\codex-yande-pixiv.rar'
Get-FileHash -Algorithm SHA256 'D:\program files\tools\codex-yande-pixiv\yande-pixiv\yande-pixiv.rar'
Get-FileHash -Algorithm SHA256 'sources\frozen\Yande.re 瀑布流浏览-0.37.5.user.js'

# 2. RAR 完整性
& 'C:\Program Files\WinRAR\UnRAR.exe' t -idq 'D:\program files\tools\codex-yande-pixiv\codex-yande-pixiv.rar'
& 'C:\Program Files\WinRAR\UnRAR.exe' t -idq 'D:\program files\tools\codex-yande-pixiv\yande-pixiv\yande-pixiv.rar'

# 3. 解到仓库外临时目录后，按相对路径计算 SHA-256 并与 947 条目对照
#    （本轮临时目录：D:\tmp\r275-124-125-evidence-bbe0f990dcf64b29beabdf7d3c48e1d8）

# 4. 新核心 V5/旧工程依赖扫描（期望 0 命中；旧工程路径仅 provenance 字符串）
rg -n -i 'DPYV5|enhanceV5Dashboard|v5-shell|v5-dashboard|rollback_v5|v5-nav|ui_v5' src package.json
rg -n 'codex-yande-pixiv|vendor/waterfall|yande-pixiv' src package.json

# 5. 包内核查器（带 --r274 时当前在无关 M05_S04 索引处退出 1；见 §7）
python -B '_intake\extracted\R275_D018\核查R275.py' --zip '_intake\R275_D018_package.zip' --r274 'C:\Users\24964\Downloads\Grill-me_v6.177_R274_G557_ARB01A_现行规则最终裁决_正式编码交接.zip'
```

## 9. 待主控处理/待验收

1. **共享矩阵状态更新（主控决定，本轮未改矩阵）**：`EA-125-01/02/03` 与 `EA-124-01` 的历史交接证据可按本报告更新；`EA-125-02/03` 原“两 RAR 非 V5 清单与逐字节对照缺失”已消除。
2. **仍待产品/运行验收**：`EA-124-02`（保留所有已确认非旧版功能）与 `EA-125-04`（删除 V5 依赖后的运行与功能完整性）。建议明确由新工程阶段门禁/实机验收承担，不以旧工程作为无 V5 运行基线。
3. **无关历史哈希差异**：R274 交接包 `M05_S04二级检索索引.csv` 与 R275 来源记录的 `original_R274_sha256` 不一致，属 124/125 之外的包来源问题，需主控在矩阵/来源账中单独登记；本轮未修改任何来源记录。
4. **临时目录**：`D:\tmp\r275-124-125-evidence-bbe0f990dcf64b29beabdf7d3c48e1d8` 为仓库外临时解包目录；清理命令被策略阻止，未删除，不影响 Git 状态。

本报告不构成产品功能 PASS，不替代 L1/L2/L3 门禁或真实桌面验收。
