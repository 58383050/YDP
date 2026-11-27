# B05 M5 施工整改 r50 · 记录层三处缺陷（二审增量 r22 FAIL/3）

## 结论

B05_M5_FIX_R50: DONE 3 / PARTIAL 0

## §1 开工基线

取数命令：`node D:/tmp/r50b-1.cjs`（字节读 + `crypto.createHash("sha256")`，逐件实测；结果落档 `artifacts/B05/m5/build/r50b-1-baseline.txt`）。

```text
artifacts/B05/m5/build/report-r41.md  | 14546 B | F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2 | BOM=no
artifacts/B05/m5/build/report-r44.md  |  5335 B | 2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E | BOM=yes
artifacts/B05/m5/build/report-r44b.md |  7651 B | 1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080 | BOM=yes
artifacts/B05/m5/build/report-r45.md  | 10492 B | 0B69332CB3D83E9B39C3082E36A97775FA2A8BF0E406A203CEA7271DBD0EF734 | BOM=yes
artifacts/B05/m5/build/report-r49.md  | 10534 B | 72A8181399A3A7ED629A85060E48A62E0B228F124794D24EC374A627CE197A26 | BOM=yes
```

与派单 §开工基线逐字符一致，故开工。

锚值（取自已交付的 `r47-after.txt`，用于 S22-2 终态比对）：

```text
r41 r47 开工锚 [0,12497)                = FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058
r41 r47 交付态 [0,12776)（至 r48 标记前） = 0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7
r44 开工 5038 B / 1F4F0F382BE60833... ; r44b 开工 7383 B / DBA71B8AD56A0B5C... ; r45 开工 10238 B / FCD3A8797D32D25F...
```

改前边界实测（`[D]` 节）：bytes 12494..12504 = `80 82 0a 3e 20 72 34 37 20 e8 bf`，即 `> r47 追加` 标记前只有单个 `0A`，CRLF 的 `0D` 缺失；`> r48` 标记起于 byte 12774。

本报告骨架首轮曾被 ASCII 编码写坏（出现 `?1 ????` 一类乱码），本轮以 UTF-8 重写为现行 §1；此为报告自身修复，不涉及四件记录件。

## §2 缺陷复现与修复

### S22-1 · r41 对现行代码的陈述不实（就地修正 1 句）

改前（修复前 `report-r41.md:171`，r49 追加行，节选该句）：

```text
…现行 `executor.js:23` 的 `reason: 'cover_unavailable'`；`executor.js:33` 不再存在，`reason` 无第二处取值。该指引按 r41 时点读取…
```

改后（同一行，现位于 `report-r41.md:172`）：

```text
…现行 `executor.js:23` 的 `reason: 'cover_unavailable'`；`executor.js:33` 仍在（内容为 `return fact;`，与 `reason` 无关），`reason` 无第二处取值。该指引按 r41 时点读取…
```

依据（`src/server/similarity/executor.js` 实文；`recordPairFailure` 全文仅 1 处）：

```text
executor.js:23 =         repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'cover_unavailable' });
executor.js:33 =       return fact;
recordPairFailure occurrences in executor = 1
```

未新增声明句；行号 `:171` → `:172` 的位移由 S22-2 的 2 字节插入造成（插入点 byte 12497 位于该行之前）。

### S22-2 · r47 追加块起始缺 2 字节 CRLF

改前 `bytes[12494,12505)`：

```text
80 82 0a 3e 20 72 34 37 20 e8 bf
```

（`> r47 追加` 标记前只有单个 `0a`，缺 CRLF 的 `0d`）

改后 `bytes[12494,12507)`：

```text
80 82 0a 0d 0a 3e 20 72 34 37 20 e8 bf
```

（在 byte 12497 插入 `0D 0A`）

### S22-3 · r49 收尾表 r41 行的哈希为「先填表后落盘」旧值（就地勘误 1 行）

改前（`report-r49.md:83`）：

```text
14546 9D859A6FAE88CDB0482D9BE035067F35B8822A6993DB8C4C3B6992EF96A393CC BOM=no  report-r41.md
```

改后（同一行）：

```text
14546 9D859A6FAE88CDB0482D9BE035067F35B8822A6993DB8C4C3B6992EF96A393CC → 14594 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2（成因：先填表后落盘；r50 勘误）  report-r41.md
```

## §3 绿态自证

取数与自证脚本 `node D:/tmp/r50b-3.cjs`，原始输出落档 `artifacts/B05/m5/build/r50b-2-verify.txt`（2,638 B）。

### ① 严格追加：锚定重建 4/4

取法：现件剥 BOM（若现件有）→ 截取「开工长度 − BOM」前缀 → 若开工有 BOM 则前置 BOM → SHA-256 与 `r47-baseline.txt` 开工锚比对；r41 另加「至 r48 标记前（12776 B）」比对。

```text
report-r41.md  | cur=14594 B body=14594 | recon=FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058 | MATCH
report-r44.md  | cur=5335 B body=5332 | recon=1F4F0F382BE60833C5C44C850CBFA8CB9EE3A5A95F807E4AA6D5AFFBBB08F01F | MATCH
report-r44b.md | cur=7651 B body=7648 | recon=DBA71B8AD56A0B5CD2495BFDF17AF1576462D943B9AE705C280F5B8AD5C116E0 | MATCH
report-r45.md  | cur=10492 B body=10489 | recon=FCD3A8797D32D25F89AFEA05B7A32194C8FCA9F6F7E48F6F78F8963436CCCF7B | MATCH
4/4 => 4/4
```

r41 `prefix[0,12776)` = `0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7`，与 `r47-after.txt` r41 行值逐字符相等（exit=0）。

### ② BOM 真值（四件实测）

```text
report-r41.md  BOM=no  (14594 B)
report-r44.md  BOM=yes (5335 B)
report-r44b.md BOM=yes (7651 B)
report-r45.md  BOM=yes (10492 B)
```

### ③ r41 现文与 `executor.js` 实文逐句一致

```text
r41:172  …现行 `executor.js:23` 的 `reason: 'cover_unavailable'`；`executor.js:33` 仍在（内容为 `return fact;`，与 `reason` 无关），`reason` 无第二处取值。…
executor.js:23  repository.recordPairFailure({ artistId, roundId, ...pair, pairOrigin: origin, reason: 'cover_unavailable' });
executor.js:33  return fact;
```

### ④ r49 勘误行与 r41 终值一致

```text
r49:83  → 14594 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2
r41 实测 14594 B / 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2
```

### ⑤ 活跃措辞全章检索（无未被历史声明覆盖的现值）

命令：`rg -n "已落地|仍挂|现行|不再公开|后续改" artifacts/B05/m5/build/report-r41.md`（exit=0，10 行命中）：

- `:8`、`:113—114`：只指向 `receipts.md`，不赋值；
- `:153—154`：由 `:170` 明确标为 r41 时点历史；
- `:156`：由 `:172` 限定为 r41 时点、不得据其定位现行代码；
- `:169—172`：历史声明本身。

## §4 改动对照与哈希

| # | 位置 | 改前 | 改后 | 性质 |
|---|---|---|---|---|
| 1 | `report-r41.md` 边界 byte 12497 | 单 `0a` 分隔 | 插入 `0d 0a` | S22-2 修复 |
| 2 | `report-r41.md` 追加句（原 `:171` / 现 `:172`） | 「`executor.js:33` 不再存在」 | 「`executor.js:33` 仍在（内容为 `return fact;`）」 | S22-1 就地修正 |
| 3 | `report-r49.md:83` | `9D859A6F…` 旧值 | `91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2` 终值 + 成因 | S22-3 勘误 |
| 4 | `report-r41.md` 汇总（由 1＋2 造成） | 14546 B / F2B4C332090A58B5D6F8F8608649E105E255B86E911B1B0B34DF66079F3805D2 | 14594 B / 91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2 | 非独立改动 |

受权改动件终值：

```text
report-r41.md  14594 B  91310A37A5FF7F643563A9FB99B67B9CC6EFF0DD2D3848062003B329DEF1DED2  BOM=no
report-r49.md  10648 B  687668B2D50E91477C89EBC0B4FB2713A1A4F4083DA0B0D44AEC78C16AEE49C9  BOM=yes
```

未改动件复核（与 §1 开工基线逐字符相同）：

```text
report-r44.md   5335 B  2478AA9E0D3463D8F96A160D8259AC86AABF824E54CA0BB3590E4BD17E66355E
report-r44b.md  7651 B  1189D6606EFDD1C19589791EDF4C64DA400F07D59BA98730A8988289DDF69080
report-r45.md   10492 B  0B69332CB3D83E9B39C3082E36A97775FA2A8BF0E406A203CEA7271DBD0EF734
```

`src/` 零改动复核（与 `r47-baseline.txt` 开工值逐字符相同）：

```text
src/server/similarity/comparator.js  6995 B  118B3EA0C60B70BCFDC0CCA6548C8A3F679EB5635BDBD3E7BB7D2C36707AD967
src/server/similarity/executor.js    1881 B  4257E9F16F8389713EC51A9476712463623285A7FAB1496BC9DB96C51562375E
src/server/similarity/pair-store.js  3048 B  CBFBBF7037BE1D604E269395E7FE48F769B2A825FBCC5FC3E2817A31F2348AFC
```

## §5 五项表态

1. **功能完整**：本单为记录层整改，三条缺陷逐条给出 `文件:行`、命令与原始输出（§2、§3），不改代码，不减 seq 覆盖。
2. **模块化**：`src/` 三件哈希与开工一致（§4），未新增依赖或跨层引用；只动 `artifacts/B05/m5/build/` 内的记录件。
3. **禁止补丁套补丁**：只就地修正 1 句、补回 r47 追加块自身缺失的 2 字节分隔、勘误 1 行；无新文件、无旁路、无兼容层。
4. **禁止给不存在的东西加判定**：未新增任何校验、回退或公开面；r41 的陈述改为与 `executor.js:23`／`:33` 实文一致，不引入推断。
5. **留下良好修改空间**：交付状态唯一赋值点仍为 `receipts.md:34,38`；历史声明只标时点、不再赋值；三处修改互不牵连。

B05_M5_FIX_R50: DONE 3 / PARTIAL 0
