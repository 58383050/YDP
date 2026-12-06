**`CLOSING25_AUDIT_R1: FAIL`**。独立二审报告已写入 [review.md](<D:/program files/tools/codeg-YDP/artifacts/closing-25/review.md>)。

复现了四项阻断：

1. D 站回链查询首次返回 503 时，Pixiv 账号被提前自动绑定。D 站恢复后，冲突账号未进入核验。
2. 重复转载使两件独立作品的一致证据被降为待确认。
3. IQDB 候选与本地图像像素完全一致时，仍会因无损重编码造成的文件 MD5 差异被丢弃。
4. 已识别的 Pixiv `/i/<PID>` 短链未进入跳转和作者核验。

全仓串行测试退出码为 0，定向复跑 29 项全部通过。`CODE_COUNT=0`，四支校验器和需求包核查均通过，归属快照逐字节一致。IQDB 的功能核验使用回环服务。