# B45 · B1–B31 反例与边界加固

2026-12-28，基线 b42d18a9，含并行未提交改动。按[审计表](audit-b1-b31-weak-assertions.md)中 N 的出现顺序编号 1–35。新增 35 个独立测试，下面记录测试的预期行为。**只完成编译与 L0 检查，行为未实测，未验收、未发布。**

[增量清单](scope-b45.txt)列出 7 个 Rust 文件及字节数。入口为 [b45.rs](../../../native/tests/b45.rs)，下表其余模块在 [b45/](../../../native/tests/b45/) 下。每项通过公开命令、授权接口、回放帧、临时库或本地 HTTP 输入输出检查。复用 desktop_fixture 与 loopback。未改产品、原测试、B37–B41 文件、B42-fix2 或 B43 清单。

|N|原审计位置|模块|新增断言|
|---|---|---|---|
|1|backup:138|storage|损坏库、未来版本库放首位均拒绝，输入字节不变。相同有效副本差异为空|
|2|reviews:121|storage|缺证据、未知主画师或参与者均不写入，保留待审项、旧归属和参与者|
|3|reverse_search/mod:81|network|相似域、HTTP、用户页均不跟随，只出现三次指定检索，原文件不动|
|4|reader:247|reader|逐页核五页全部 ID，提前移入第二页的 80、100 不再出现|
|5|diagnostics:75|panel|99、1000 解析为空，100、599 保留，核事件顺序和身份|
|6|links:120|panel|站点域名缺失时标签不跳转，点击原站仍打开指定作品地址|
|7|watermark:138|panel|确认时同刻到达的作品归入原批次，下一刻仅作品 47 可见|
|8|page_input:68|reader|先写草稿 3，再粘贴非法输入，保留并提交到第三页|
|9|paging:129|reader|同时间跨页逐位核对 1–40 和 41–43|
|10|composition:111|reader|长按后重复输入及释放停在第三页，新按键进入第四页|
|11|panel_reset:59|monitor|在两个回放检查点之间锁住临时库读取，重置并输入别名后释放。对照组保留 UID 命中|
|12|grant_scope:61|b45.rs|相同绑定写入两库，重开后各自接受本库值、拒绝另一库值|
|13|route_limits:226|network|区分秒转毫秒溢出、时间加法饱和与整数解析超界，核一分钟回退前后|
|14|stale_grants:76|storage|刷新 72 期间撤销 73，重开核新值、旧凭据不匹配及重复撤销失败|
|15|switch_wal:113|network|仅 WAL 中的更新可恢复，候选主库和 WAL 均逐字节不变|
|16|range_selection:126|storage|从 006 滚动至 083 后 Shift 连选，核原选中 1 与闭区间，排除 005、084|
|17|archive/site_names:97|panel|零序号、非数字尾缀、空尾缀保留原标识并使用 p0|
|18|archive/tag_names:82|archive|中间标签超过文件名上限一字节时保留有序前缀，短尾标签不补位，另核全可容纳对照|
|19|issue_counts:63|panel|同一画师的两个待审项精确对应 D/921、P/7301|
|20|interrupted/recovery:107|archive|等长可解码错误 PNG 仍需完整 GET，无 Range，核尝试次数、文件字节和暂存清理|
|21|hotkeys/preview:39|reader|冲突中途放弃，原会话左右键仍按原方向移动|
|22|dimensions/reflow:52|reader|备用版本接管后也失效，尾页由 41、42、43 变为 42、43|
|23|inventory/authorization:21|network|17 站 × 7 类凭据，102 组错误类型不进入验证，17 组正例核绑定|
|24|inventory/browsing:129|reader|仅高度不足的 1700×769 排除，修到 770 后按原位置恢复|
|25|inventory/controls:32|monitor|启动、设置、翻页期间配置的代理端口无连接，外链为空|
|26|inventory/login_switch:30|network|身份失败票据立即重放及新会话中重放均拒绝，旧凭据不变，新票据可用|
|27|inventory/task_history:94|monitor|最新事件先插入且任务号更小，核汇总和导航均指向 10|
|28|catalog/observation:137|monitor|无扩展名、无格式的原图仍完成两页抓取，原图端口无连接，下载队列及历史为空|
|29|inventory/inspection:80|monitor|展开 51 轮历史，核中途位移、底部轮次、回顶任务 73 及通知快照|
|30|portability/mod:189|storage|仅改目标社团关联即使预览令牌失效，旧令牌不能创建备份或导入账号|
|31|reconciliation/mod:154|storage|伴随文件冲突后重启并同步，核路径、归属、角度、原图及伴随文件|
|32|issue_boundaries:56|panel|最后一次勾选后连续两次 idle，保留待审快照、顺序和选中集合|
|33|authorization:38|network|只换 UID 或只换端口均拒绝交叉回调，原两张票据仍可用|
|34|gallery:361|panel|加入同平台正常邻居，核停用对象、邻居状态及账号面板返回路径|
|35|platform_boundaries:102|network|双站双端口交错退避，逐事件核准入、截止值和精确到期|

## 静态检查与交接

- [首次编译](astra-b45/check.txt)及[最终编译](astra-b45/check-final.txt)通过。使用 cargo check --tests --manifest-path native/Cargo.toml --locked --offline -j 5，隔离构建目录 D:/tmp/r275-astra-b45/target。
- [native-l0](astra-b45/native-l0.txt) 306/306 OK。检查器要求[全包快照](astra-b45/native-snapshot.txt)，与增量交付清单分开。使用现有 B31 检查器，核过检查器源码自 B31 无差异。新增文件最大 13,041 字节。
- [仓库 L0](astra-b45/l0/validation.json)通过，限定 7 个新增测试文件、报告、增量清单和维护台账。通用尺寸检查 checked=0，Rust 大小依据 native-l0。更新报告后另存[最终 L0](astra-b45/l0-final/validation.json)。
- **WARNING**　N11 使用 Windows 文件锁，N16、N29 依赖实际回放滚动。N25 仅观察配置代理及遵循代理环境的客户端，不能排除绕过代理的直连。N34 的通知入口按平台定位，账号粒度通过界面顺序及停用后数据库记录核验。
- 未运行任何行为、全量或 release 测试，未操作生产库或服务。后续获准后隔离执行 B45，优先复核上述时序、滚动和网络观察边界。未改变其他批次的验收状态。
