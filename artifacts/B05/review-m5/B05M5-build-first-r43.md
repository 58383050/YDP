# B05 M5 施工一审 · 增量 r43

## §1 结论

Y1 CLOSED、Y2 CLOSED、Y3 CLOSED、Y4 PASS、Y5 PASS、Y6 PASS、Y7 PASS、Y8 PASS、Y9 PASS。
S22-1／S22-2／S22-3 判定为已消除；本轮缺陷条数＝0。

## Y1 · S22-1 消缺（:171 与实文一致）

**判定：CLOSED。** r41 现 172 行，r49 追加行因 S22-2 插入 2 字节而由 `:171` 位移至 `:172`，
现文（`report-r41.md:172`）：

```text
…现行 `executor.js:23` 的 `reason: 'cover_unavailable'`；`executor.js:33` 仍在
（内容为 `return fact;`，与 `reason` 无关），`reason` 无第二处取值。该指引按 r41 时点读取，
不得据其定位现行代码。
```

实文对照（`src/server/similarity/executor.js` 全文 40 行实读）：

```text
executor.js:23  repository.recordPairFailure({ …, reason: 'cover_unavailable' });
executor.js:33  return fact;
$ rg -c "recordPairFailure" src/server/similarity/executor.js → 1
$ rg -n "reason: '" src/server/similarity → 仅 executor.js:23
```

:172 三句与实文逐句一致：`:23` 是唯一 `reason` 写点；`:33` 存在且内容为 `return fact;`；
`reason` 无第二处取值。r22 判的「称 `:33` 不再存在而实存在」的陈述已不存在。

就地范围：r41 的重建核（现件去 byte 12497 的 `0D 0A`、:172 短语换回旧句）＝
14,546 B／`F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2`
（r22 所审终值），**未新增声明句**，仅同一行内短语替换。

## Y2 · S22-2 消缺（12497 边界 0D 0A 与 r47-after 前缀）

**判定：CLOSED。** 边界字节实测（`report-r41.md`）：

```text
bytes[12493..12502] = E3 80 82 0A 0D 0A 3E 20 72 34
AT_12497_12498      = 0D 0A
```

即 `> r47 追加` 标记前现为「`。`＋LF＋CRLF」，r22 B3 判的缺失 `0D 0A` 已补回。

前缀重建（至 r48 标记前，`[0,12776)`）：

```text
PREFIX_0_12776_SHA=0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7
r47-after.txt r41 行：12776 0F9C47A75FC2FB1F…（逐字符相等）
```

开工锚 4/4（前 N 字节 SHA）：

| 文件 | 首 N 字节 | SHA 前 16 | 锚 |
|---|---:|---|---|
| report-r41.md | 12,497 | `FA3F683B49134C2F` | ✓ |
| report-r44.md | 5,038 | `1F4F0F382BE60833` | ✓ |
| report-r44b.md | 7,383 | `DBA71B8AD56A0B5C` | ✓ |
| report-r45.md | 10,238 | `FCD3A8797D32D25F` | ✓ |

**S22-2 消缺成立（4/4＋边界 2 字节归位）。**

## Y3 · S22-3 消缺（r49 收尾表勘误）

**判定：CLOSED。** `report-r49.md:83` 现文（实读）：

```text
14546 9D859A6FAE88CDB0482D9BE035067F35B8822A6993DB8C4C3B6992EF96A393CC → 14594 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2（成因：先填表后落盘；r50 勘误）  report-r41.md
```

1. 记录的 r41 终值 14,594 B／`91310A37…` 与现件（本轮实测 14,594 B／完整 SHA
   `91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2`）**逐字符一致**。
2. 原值 `14546 9D859A6F…` 与成因「先填表后落盘」均已写明。
3. 其余内容未动（字节级重建）：把现文件的插入段 `" → 14594 91310A37…（成因：先填表后落盘；r50 勘误）"`
   换回旧字段 `" BOM=no"` → 重建 10,534 B／
   `72A8181399A3A7ED629A85060E48A62E0B228F124794D24EC374A627CE197A26`
   ＝ r49 开工值（逐字符相等）→ 除该单行替换外零改动。

（观察：该行旧字段 `BOM=no` 被插入段占用；r41 的 BOM 事实仍由 r49 §3 收尾表承载，无事实丢失。）

## Y4 · I1 差异完备性

659 文件面指纹复跑（`b05-fp.cjs`，exit 0）：

```text
FILE=659 BYTES=44632
SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4
```

与 r22 所审树逐字符一致 → `src/`／`tests/` 零改动。
记录层差异（独立 Get-FileHash／字节读／重建）：

| 文件 | r22 候选字节 | 现值字节 | 现值 SHA 前 16 | 差异面 | 与 r50 自报 |
|---|---:|---:|---|---|---|
| report-r41.md | 14,546 | 14,594 | `91310A37A5FF7F64` | +2 B（12497 补 `0D 0A`）＋:172 一行短语替换 | ✓ |
| report-r49.md | 10,534 | 10,648 | `687668B2D50E9147` | :83 单行替换（+114 B） | ✓ |
| report-r44.md | 5,335 | 5,335 | `2478AA9E0D3463D8` | 未动 | ✓ |
| report-r44b.md | 7,651 | 7,651 | `1189D6606EFDD1C1` | 未动 | ✓ |
| report-r45.md | 10,492 | 10,492 | `0B69332CB3D83E9B` | 未动 | ✓ |
| report-r50.md | — | 8,697 | `DE695D699D53F91F` | 新增整改报告 | ✓ |

代码三件未动：comparator 6,995 `118B3EA0…`、executor 1,881 `4257E9F1…`、
pair-store 3,048 `CBFBBF70…`（与 r47 收尾同值）。
**无漏报、无夹带、无未申报改动。**

## Y5 · I2 红→绿复现

1. S22-1 红态＝:171（旧行号）称「`executor.js:33` 不再存在」，实文 `executor.js:33 = return fact;`；
   绿态＝现 `:172`「`:33` 仍在（`return fact;`，与 `reason` 无关）」，逐句对实文成立（§Y1）。
   红态文件可重建：现件去 2 字节＋短语换旧 ⇒ 14,546 B／`F2B4C332…`（含旧句），
   红态事实可独立核对，不依赖自述。
2. S22-2 红态＝边界缺 `0D`（r22 B3：`bytes 12494..12504 = 80 82 0a 3e 20 72 34 37 20 e8 bf`）；
   绿态＝`80 82 0a 0d 0a 3e …` 且 `[0,12776)` SHA＝`0F9C47A7…`（§Y2）。
3. S22-3 红态＝r49:83 记 `9D859A6F…` 与终值不符；绿态＝同行为
   `14546 9D859A6F… → 14594 91310A37…（成因…）`，与现件一致（§Y3）。
4. 三条绿态均本轮实跑/实读，未沿用旧 PASS；红态均可用重建/实测独立核对。

## Y6 · I3 消费端反证

1. `tools/verify-*.mjs` 四支不读这些报告
   （`rg -n "report-r41|report-r49|report-r50" tools -g "*.mjs"`＝0 命中 exit 1）。
2. 编码反证：verify 工具以 `utf8` 读文件并显式剥 `\uFEFF`
   （`verify-schedule.mjs:108`、`verify-batch-plan.mjs:25`）；BOM 与字节边界变化不改变解析。
3. 审核链读者（后续一审/二审）：本轮逐行重读 r41/r49 现值（§Y1／§Y2／§Y3），语义可辨。
4. 导出工具只扫 `src`／`tests`，本轮 659 文件面零变化（§Y4 指纹），机器可读口径零变化。

## Y7 · I4 增量资格

```text
候选指纹＝ FILE=659 BYTES=44632 SHA=59fcd1ac…   EXIT=0
文件数 659（与 r20/r21/r22 相同）→ 无新增文件
comparator/executor/pair-store 等源码零变化（指纹一致）
导出面／数据结构零变化（§Y4）；判据未变更（本单仍以五项原文为判据）
```

**结论：无新增文件／公开接口／数据结构／判据变更，增量资格成立。**

## Y8 · 五项结构判据与体积

改动面＝r41（2 字节补回＋一行短语替换）＋r49（:83 单行勘误）＋r50 整改报告。

**① 功能完整（PASS）**：本轮不涉新 seq；S22-1／S22-2／S22-3 均以实读／字节重建闭合（§Y1—§Y3）。

**② 模块化四子条（PASS）**：无 import 面／继承／状态变化（§Y4 指纹 659/659 同树）；
记录层改动不影响模块边界。

**③ 无补丁套补丁（PASS）**：r41 的修正为同一行内短语替换（旧句 → 实文一致句），
未追加第四层声明；r49 为既有行勘误，不是新报告叠旧报告；
`receipts.md`（3,806 B `7400447A…`）仍是唯一现值赋值点。

**④ 无给不存在之物加判定（PASS）**：修正后 :172 不再声称不存在的行「不存在」，
改为对 `executor.js:33 = return fact;` 的如实陈述；未新增公开面或消费方。

**⑤ 修改空间（PASS）**：同一事实（:`reason` 写点、`executor.js:33` 实文）单点陈述；
r49 收尾表与 r41 现件哈希一致，后续核对不必再跨文件考古。

**体积（PASS）**：

```text
src   代码后缀 >20000 B：0（§Y4 指纹同 r22，r22 时 CODE_COUNT=0）
tests 代码后缀 >20000 B：0
（本轮零 src/tests 改动，体积结论沿用同指纹成立）
```

## Y9 · r22 三条与 r42 旧 PASS 的裁定链

1. **S22-1＝成立，采信。** r42 §Y1 读了 :171 文本，但未核对 `executor.js:33` 实文，
   把「`:33` 不再存在」当作自洽陈述；实文 `:33 = return fact;` 存在，r22 否决正确。
   本轮 §Y1 以实读＋`rg -c recordPairFailure`＝1 复核。
2. **S22-2＝成立，采信。** r42 §Y2 只核了开工锚前缀（`FA3F683B…`）与全文差异面，
   未核 `[12497,12776)` 的边界字节；r22 B3 指出的缺 `0D` 属实。本轮以
   `bytes[12497..12499)=0D0A` ＋ `[0,12776)` SHA＝`0F9C47A7…` 复核。
3. **S22-3＝成立，采信。** r42 §Y3／§Y4 未把 r49 收尾表哈希与 r41 现件复算比对，
   只采集了表内值；r22 指出的 `9D859A6F…` 与终值不符属实。本轮 §Y3 以重建证明勘误成立。
4. **终判**：r22 三条新阻断均成立；r42 的 Y1/Y2 CLOSED 判断在这三点上取数不足，
   本轮不沿用旧 PASS，全部以新证据重判（均 CLOSED）。

## 观察（不阻断）

1. r49 :83 的勘误行替换了原 `BOM=no` 字段；r41 的 BOM 事实仍由 r49 §3 收尾表承载，
   无事实丢失，后续引用请以 §3 为准。
2. r50 §1 记录了报告骨架首轮被 ASCII 编码写坏的自身修复；不影响四件记录件与代码面。
3. r41 :172 现文同时限定「该指引按 r41 时点读取，不得据其定位现行代码」，
   与 r46 后 `executor.js:23` 唯一写点一致（`rg "reason: '" src/server/similarity` 仅 :23）。

---

## 结论（终值）

Y1 CLOSED、Y2 CLOSED、Y3 CLOSED、Y4 PASS、Y5 PASS、Y6 PASS、Y7 PASS、Y8 PASS、Y9 PASS（r22 三条采信）。
本轮缺陷条数＝0，按派单尾行格式输出：

```text
FIRST_REVIEW_INCREMENTAL: PASS/0
```
