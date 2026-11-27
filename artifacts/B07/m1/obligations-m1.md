# B07 M1 义务原文表（22 条 seq，逐字导出自 ledger/rules.jsonl）

## seq 27 | G-CAND-32 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: B
topic: 
rule: 不新增跨电脑自动同步管理数据；本地备份/导入/迁移安全规则不变。

## seq 29 | G-CAND-34 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: B
topic: 
rule: 不新增单独的管理数据备份密码/口令加密功能；GM-150～154及FS026现行完整备份、导入预览、失败回滚和凭据防护不变。

## seq 35 | G-CAND-40 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: B
topic: 
rule: 不新增Grill-me内置的原图第二份本地副本备份；GM-150～161现有管理资料备份、正式原图保存和1an位置规则继续有效；不禁止用户自行用Windows复制文件。

## seq 46 | G-CAND-51 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: A
topic: 
rule: 新增用户主动发起的管理数据备份文件独立只读完整性、结构与读取兼容性检查；绝不写入或覆盖当前数据库，仍保留GM-150～161/169导入前保护、选择恢复和回滚；检查通过不保证未来任意环境恢复成功。

## seq 50 | G-CAND-55 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: A
topic: 
rule: 新增由用户主动选择两份兼容管理数据备份的只读差异比较，展示画师、来源关联、DPY历史标记和作品管理记录等管理数据的新增、删除及变化摘要；不得写入/覆盖正式DB，不得自动合并或恢复，不比较原图文件，不恢复已拒绝独立图库统计；G-CAND-51=A独立单备份只读校验继续有效。

## seq 53 | G-CAND-58 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: A
topic: 
rule: 增加用户可配置的普通日常管理数据自动备份历史保留份数；当前默认保持GM-157已Locked的最近7份（每日有数据变化至多一次成功备份），可由用户更改。GM-154已Locked的导入前安全快照独立保留最近5份，绝不把两类备份混为同一五份或自动清理恢复所需快照。清理规则仅针对超额普通日常备份、先验证保留最新可用版本，禁止删除正在使用、未完成、恢复保护中或导入前安全快照；不含原图。用户本轮提到「之前好像说过保留5份」，严格核实对应GM-154，而非擅改GM-157默认七份。

## seq 62 | G-CAND-67 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: B
topic: 
rule: 不新增单画师完整管理资料的独立可恢复导出及导入；保留完整管理数据备份与正式安全恢复。

## seq 64 | G-CAND-70 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: B
topic: 
rule: 不额外对已经保存的日常自动备份文件定期自动进行后台只读健康复核，沿用每日管理备份、异常重试，以及用户主动单备份只读校验G51和双备份只读比较G55。

## seq 68 | G-CAND-74 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: B
topic: 
rule: 不新增两份备份G-CAND-55只读差异比较结果的独立文件导出；只保留软件内查看差异；G-CAND-51=A只读单份校验、G-CAND-55=A双份比较继续有效，仍不得改数据库、恢复其他已否决导出。

## seq 70 | G-CAND-76 | G_CURRENT_EFFECTIVE_CLEAN.json

choice: B
topic: 
rule: 不增加针对单份备份的个人辨识备注。继续仅凭已有日期、备份文件信息、G51单份只读校验和G55双份只读比较进行辨认；不改变GM150～161和G58。

## seq 762 | GM-150 | GM_F11.json

choice: A
rule: 手动导出管理资料不包含高清图片文件、可重建缓存和凭据，但保留管理记录。

## seq 766 | GM-154 | GM_F11.json

choice: A
rule: 导入前安全快照保留最近5份，与日常备份保留策略分开。

## seq 767 | GM-156 | GM_F11.json

choice: A
rule: 管理数据导出不包括尚未完成的抓取、下载等临时后台任务。

## seq 768 | GM-157 | GM_F11.json

choice: A
rule: 数据变化时每日自动执行管理数据完整备份至多一次，保留最近7份。

## seq 769 | GM-158 | GM_F11.json

choice: A
rule: 默认管理数据备份目录位于1an图库同级，可设置自定义位置。

## seq 771 | GM-160 | GM_F11.json

choice: C
rule: 日常自动备份失败仅记日志、不反复打扰；导入前强制备份失败必须阻止导入。

## seq 772 | GM-161 | GM_F11.json

choice: A
rule: 当天自动备份失败可后台继续尝试直到成功，仍保持每日成功备份不超过一次。

## seq 773 | GM-169 | GM_F11.json

choice: B（A→B）
rule: 检测到数据库损坏时提供可用备份供用户选择恢复，不能自动替用户选备份；最后从A改B。

## seq 774 | GM-176 | GM_F11.json

choice: A
rule: 管理数据迁移前进行安全快照，迁移失败整体回滚。

## seq 780 | GM-247 | GM_F11.json

choice: A
rule: 手动导出管理资料不打断后台任务，但读取数据库一致性快照，导出时新变化待下次备份。

## seq 781 | GM-248 | GM_F11.json

choice: A
rule: 自动每日管理数据备份与手动完整备份覆盖相同的所有元数据/关系，可单独完整恢复。

## seq 782 | GM-249 | GM_F11.json

choice: A
rule: 当日管理数据变化且无成功当日备份时，在后端较空闲的适当时机完成一次，不为备份强行停止后台下载。
