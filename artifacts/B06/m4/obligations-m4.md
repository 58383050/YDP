# B06 M4 义务原文表（16 条 seq，逐字导出自 ledger/rules.jsonl）

## seq 795 | GM-263 | undefined

choice: A
rule: 仍恢复全部管理记录，保留编号/链接，并按实际情况标记无本地文件

## seq 796 | GM-264 | undefined

choice: A
rule: 仅标记并提供手动补回；不擅自启动新下载

## seq 797 | GM-265 | undefined

choice: A
rule: 一次补回任务的成功文件保留，失败文件保留失败原因与状态；失败正式下载按后发规则自动持续重试，不采用旧“失败不再重试”选项。

## seq 798 | GM-266 | undefined

choice: C
rule: 展示疑似异常下载结果，由用户手动决定是否保存；确认前不算成功

## seq 799 | GM-267 | undefined

choice: B
rule: 不打断正常下载，任务完成后集中展示待人工判断图片

## seq 800 | GM-268 | undefined

choice: A
rule: 保留下载内容与待确认状态，下次打开可继续处理

## seq 801 | GM-269 | undefined

choice: A
rule: 跳过待确认的图片，其余允许按当前规则处理

## seq 802 | GM-270 | undefined

choice: A
rule: 删除临时错误图，原作品不算补回成功，保留可后续处理状态

## seq 803 | GM-271 | undefined

choice: B
rule: 默认跳过；仍允许用户对该图片单独主动重试

## seq 804 | GM-273 | undefined

choice: B
rule: 展示无本地文件作品及可确定的历史；只有用户勾选后下载，支持全选

## seq 805 | GM-274 | undefined

choice: A
rule: 默认全部不勾选，交由用户主动选择

## seq 806 | GM-275 | undefined

choice: A
rule: 只选当前筛选可见的图片；隐藏项不受影响

## seq 807 | GM-276 | undefined

choice: A
rule: 保留已选项，显示跨筛选条件累计已选数量

## seq 808 | GM-277 | undefined

choice: A
rule: 只取消当前筛选可见已选项；提供独立‘清空所有选择’功能

## seq 809 | GM-278 | undefined

choice: A
rule: 直接下载全部已勾选图片，不额外二次确认

## seq 1035 | G07 | undefined

rule: 无本地图片可能是从未下载、主动删除或意外丢失，不能自行统一判定缺失并强制补回。
