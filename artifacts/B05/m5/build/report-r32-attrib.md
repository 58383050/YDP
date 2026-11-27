| 改动点 | 归因（r12 探针 / 具名用例） | 还原后红的命令与输出 | 处置 |
|---|---|---|---|

## 进展落盘

06:54 建报告骨架（表头） 完成
06:54 git diff --no-index --unified=0 导出 hunk 20 处（diff 退出码 1＝有差异）
06:54 读 r23 一审报告（§2/§3/§4 三处不成立） 完成：rows.sort 删除未入矩阵、U8 未删、U2/U6/ALL 还原 pattern count 0
06:54 读 r30 报告 完成：自述 8 单元 U1—U8，称删 U4/U8，但 U8 字节仍为 r29 形式
06:55 读 r31 报告 + build 目录 + 当前字节 完成：当前 15028 B；U8 已回 fixed 语义、rows.sort 已恢复（r31 已做）
06:55 读 m5-plan :683—692 与 :928 完成：689 含 rows.sort/升序重排要求，692③ 游标推进唯一函数
06:55 读当前 similarity-session.js（305 行） 完成
06:56 导出 r32-diff-u0.txt（22 hunk） 完成
06:57 读 r31 探针/绿态基线 完成
06:58 读 fixed.js 60—199 行 完成
06:59 核对三条用例清单 完成：20 tests（1041×12、684×8）
07:01 建 r32-base.js 字节副本（15028 B）并起草测量脚本 完成
07:01 R32_UNIT=CHECK 20 个 before 模式各命中 1 次 CHECK_OK
07:01 NONE 基线探针 11 行绿态（EXIT=0），与 r31-green-probe 逐字一致
07:02 逐单元探针 9 份 r32-probe-U*.txt 全部 EXIT=0；U8/U9 与绿态逐字一致
07:02 基线用例 20/20 pass EXIT=0（r32-tests-NONE.txt）
07:03 用例层：U1 fail1 / U2 fail6 / U3 fail2 / U4 fail2 / U6 fail3 / U7 fail7；U5/U8/U9/U10 绿
07:04 加细粒度子单元 V1/V2/V3a-c/V4 并 CHECK_OK
07:05 子单元探针/用例：V1 fail4、V2 fail5、V3c fail3；V3a/V3b/V4 全绿
07:10 子单元 S1..S5 实测：S1 fail1、S2 fail1、S3 全绿、S4 fail19、S5 fail3
07:12 收集各单元失败用例名 完成
07:17 按归因结果删改 similarity-session.js（U8/V3a/V3b/H15/H20b） 完成
07:20 重导出 --unified=0 差异（当前 14988 B，sha dc7fc91e） 完成：19 hunk，写入 r32-diff-after2.txt
07:22 读 m5-plan :683—692 与当前文件 305 行 完成：确认 689/692①③④ 条文锚点
