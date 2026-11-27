# B05 M5 施工整改 r47 · 二审增量 r19 FAIL/2（S19-1 交付现值复本、S19-2 比较器重复判定）

## 结论
（填写中）
## §1 开工基线（指纹＋范围树快照，含哈希勘误）

```text
$ node D:/tmp/b05-fp.cjs
FILE=659 BYTES=44632
SHA=19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe
```

范围树逐件快照（26 件）落档 `artifacts/B05/m5/build/r47-baseline.txt`。取数命令＝本轮逐件 `Get-Item`（字节）＋`Get-FileHash -Algorithm SHA256`；五个报告件另经 `node -e "fs.readFileSync+crypto"` 字节读复核，两法一致：

| 文件 | 字节 | SHA-256（字节读） |
|---|---:|---|
| `artifacts/B05/m5/build/report-r41.md` | 12497 | `FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058` |
| `artifacts/B05/m5/build/report-r44.md` | 5038 | `1F4F0F382BE60833C5C44C850CBFA8CB9EE3A5A95F807E4AA6D5AFFBBB08F01F` |
| `artifacts/B05/m5/build/report-r44b.md` | 7383 | `DBA71B8AD56A0B5CD2495BFDF17AF1576462D943B9AE705C280F5B8AD5C116E0` |
| `artifacts/B05/m5/build/report-r45.md` | 10238 | `FCD3A8797D32D25F89AFEA05B7A32194C8FCA9F6F7E48F6F78F8963436CCCF7B` |
| `artifacts/B05/m5/build/report-r46.md` | 15906 | `742E56243267CBB7265B2755D513B347E166F224FC753213C1B686EF8093D1E5` |
| `src/server/similarity/comparator.js` | 7140 | `3C758E7EBE340D7E1EB1A1CCDD386E8841D62605D3495A1F7922EABCD31397AA` |
| `src/server/similarity/executor.js` | 1881 | `4257E9F16F8389713EC51A9476712463623285A7FAB1496BC9DB96C51562375E` |

勘误：本轮首写 §1 时把 r41／r44／r44b 误写成 r44c 轮之前的旧值（`939D1DB6…`／`8FDC74CF…`／`4B234325…`），r45／r46 两个值是从上轮报告抄来的记忆值。原因＝当时未重新实测，沿用了前几轮报告里的行内哈希，而不是取数命令输出。`r47-baseline.txt`（开工实测落档）里的五件值一直正确；首轮未先读该文件再写报告，属登记错误。修正后基线以实测字节为准，`comparator.js`／`executor.js` 两行原值恰与实测一致，是因为这两个值来自 r46 的收尾实测，当时复制无误——其余四件是跨轮陈旧值，故只有这两件对上。

r46 收尾实测补记（供 r47 范围自证比对）：`r46` 交付时 `comparator.js=7140/3C758E7E…`、`executor.js=1881/4257E9F1…`、`683-pair-failure.test.js=4711/32F66E8A…`、`683-list-pair-failures.test.js=3205/28A69C69…`，与本轮开工值一致；r41—r46 五份报告本轮开工值如上表。
