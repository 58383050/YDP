M4_BUILD_SECOND_REVIEW_INC: PASS/1

# B05 M4 施工二审第 7 轮：整改 r5／S-07 增量审

日期：2026-11-17。对象：当前工作区整改 r5 的新增字节。本轮独立读源码、读新增及原有测试、运行探针与 gate；整改方、一审的 PASS／CLOSED 只作定位，不充当本轮证据。

## §0 结论与改前／改后指纹

**S-07 六条解除判据成立；I1—I4 均通过，阻断 0，非阻断观察 1（O-R7-01）。本轮只对增量 PASS，不是终局闸，不构成 M4 收口。按本单链型，之后仍须一次二审全量作为终局闸。** S-01—S-06／F-1／F-2 不重开；本轮确认相关实现与既有断言没有夹带改动。

原始字节计算 SHA-256，不归一换行。改前值为二审 r6 审时基线；本轮对 Image／spec 在内存实际反向还原并精确命中该指纹。改后值为本轮实算：

| 文件 | 改前 B | 改前 SHA-256 | 改后 B | 改后 SHA-256 |
|---|---:|---|---:|---|
| src/web/waterfall/PreviewImage.vue | 6487 | 6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df | 7812 | e0162db6347909498c6d4e6af95c01f9e4174d79a2c950cc4720865030085c51 |
| tests/e2e/waterfall/preview.spec.js | 13201 | 50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7 | 18040 | 6688687c9c8ae1412a4cc23fa0af34a128326e629af8ecb5c50daff5c22894b9 |
| artifacts/B05/m4-build-report.md | 27555 | 1012c6989ce2880cd801fd817a48b570458b13325c70c1e3c15f2dd98f330d50 | 28975 | 8ae981fe841af5a7c467fec36bdd777d702bc9b36033e5d3f1f6345a39f50d76 |

本轮输入报告的实算值：整改 r5＝15051 B／186e8a9756a9d082042f168fa8b5ca041b63a6903cce8e6347839dea2cbd1b26；一审 r6＝19192 B／c7972671b15f6bbf9b370e488a7502df616f44512f7ada9871e3d83e8dcd8060。仅识别输入候选，不将报告中的测试输出转抄为本席实跑。

方案 v3.2 实算：63664 B／ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29，与指定基线一致。

路径简称：Image＝src/web/waterfall/PreviewImage.vue；Dialog＝同目录 PreviewDialog.vue；spec＝tests/e2e/waterfall/preview.spec.js。下文行号均为本轮当前文件。

## §1 I1—I4 结论

### I1 改动完备性：通过

自开 Image:13—26、:62—129 与 spec:67—161：修法落回 Image 的图像显示职责，先临时 URL 解码、后发布；失败走同一事件出口，未发布的 URL 在 finally 回收。六项解除判据逐条见 §2。

本席同输入红→绿、有效对照、A→B→A、关闭后迟到、发布后 release、解码阶段迟到，实输出均见 §3。施工总报告:27 的 691 行及 :152—159 的 r5 记录与实际代码相符；“失败代不挂 img”由真实浏览器结果支持，非只据声明判定。

### I2 红→绿复现：通过

没有借用一审的红产物，也没有仅重述二审 r6 的旧输出。本席在内存撤掉本轮 Image 修法，得到 **6487 B／6dda9b15…7827df 的原始组件**，再用 Vite 的 pre-transform 将这一份旧字节代入，write:false 构建红树；另以当前原样源码构建绿树。两棵树从同一内存 HTTP 服务提供给真实 Chrome，HD／cache／HTTP 仍使用当前产品模块；只有底层 readBytes 提供规定的 24／75 B 输入。两棵树均未落盘。

本轮实际旧→新：

| 同一输入／业务验收谓词 | 撤掉修法的红树 | 恢复修法的绿树 |
|---|---|---|
| 200、image/png、24 B 坏 PNG | imageCount=1、naturalWidth=0、placeholder=0、notice=null | imageCount=0、naturalWidth=null（节点不存在）、placeholder=1、notice=既有失败文案 |
| 坏图 URL | created=1、revoked=0，URL 已被发布；原 release 可在关闭时回收，并非永久泄漏 | created=1、revoked=1，live=0，没有发布 |
| 同一完整 75 B PNG | naturalWidth=2，无提示 | naturalWidth=2，无提示，占位消失 |

两段原始输出与完整无落盘脚本见 §3.1、§3.6。探针退出 0 表示旧错误现象被成功复现并断言；红树对“坏图应保占位＋提示”的业务谓词确为红。恢复后谓词为绿。

### I3 消费端反证：通过

- Dialog:14 仍只接 Image 的 error(reason)；**691／695 错误提示的文案写点仍为 Dialog:157—160 的 onImageError**，未向父组件移入解码、代次或 URL 过滤。Dialog:154 另有原有下载未接入回执，与图像失败通道无关。
- Dialog.step():142—149 仍在实际换图后以 :146 清提示；本席 URL_AFTER_BAD→URL_AFTER_VALID 显示失败后切有效图 noticeCount 从 1 变 0、naturalWidth=2；spec:95—108 同样实际通过。
- Image 模板 :13—26 没有新增 error／onerror；失败代未发布 objectUrl，真实 Chrome 中 imageCount=0、placeholder=1。Image:92 是唯一 error 事件发送位置；:115（HTTP 非成功）及 :126（fetch／blob／decode 异常）都调用 fail(token,reason)，没有第二失败提交链。
- 代次事实仍只有 reqSeq／isCurrent(token):71—73。probeUrl:110 是单次 load 的未发布资源句柄，不是另一份“代→URL”映射。解码通过且当前代才 :123 交给 objectUrl，:124 立即清空局部所有权，期间没有 await；finally 只回收尚未移交的句柄。不存在 Map、额外 token 表或父侧第二套资格状态。
- fail 的各实际异常入口及三处转移守卫，已分别运行 §3.4 的定向脚本；每种当前失败仅 failCalls=1，错误 reason 仍只有既有两种。关闭后解码失败虽调用 fail，但错误事件数为 0，临时 URL 得到回收。

### I4 增量资格：通过

不是用当前 git diff 相对 HEAD 误判本轮范围：B05 有许多既有未提交／未跟踪文件。对 src/tests 全部 442 文件按 PowerShell FullName 排序，以“规范化相对路径＋空格＋文件 SHA-256”拼接（LF、无尾 LF）计算内存清单。仅把 Image／spec 的摘要反向换回**本席已精确还原的旧字节摘要**，所得整树清单命中二审 r6 起止基线：

~~~text
CURRENT FILES=442 MANIFEST_BYTES=45879 SHA=b45f0791877bf27a532e3225d0bb01607254cd67d9c0738942685a923e44356d
R6_RECON FILES=442 MANIFEST_BYTES=45879 SHA=76e36081982259e415bed4921e2cd1a44f2c2c1e03fefa683df95002fa5e19e7
~~~

因此相对 r6 审时，src/tests 只有这两文件改变，没有第三产品文件、没有新产品文件或其他测试改字节。既有 S-01—S-06／F-1／F-2 的其他实现和断言均不变；Image 内移除修法后的整文件也精确命中旧指纹，故没有在该文件夹带其他改动。以下为本轮实算的关键未变对象：

| 对象 | B | SHA-256 |
|---|---:|---|
| src/web/waterfall/PreviewDialog.vue | 10322 | 5d4743e070c35829266b728789dc1cb1164e0b558359c714ca4a10931b1a015e |
| src/web/waterfall/preview-model.js | 5058 | 94bbde49f9e125dc5f6fa66ea8d321ede77399ae9bcdd6384f0d80a011d47faf |
| src/server/preview/hd.js | 8860 | af8d33d19b835edd1ed667cdf073c0b1e9895d56c6ea282188a8545f3397898a |
| src/server/preview/cache.js | 2670 | 613bcbad4534c596e45ef8fddee88361d330ad15dd2e25cca147c0a246869813 |
| tests/e2e/waterfall/preview-keys.spec.js | 11969 | 025304b2f6cfd00902f5f8c2a8c3aca782b7f451dd36150647999e93987c205e |
| tests/e2e/waterfall/waterfall.spec.js | 19939 | 94ec932f0a34978268c1b36204157c4f4503797aa67d61c95dc8323cc0c7586a |
| tests/e2e/waterfall/tag-display.spec.js | 9667 | 798772db5d9ed2fef1773e31c139f9068d68bd9d738f71555697e406ccf78a9c |
| src/web/main.js | 4717 | 528d79b685f870a2eed3321862a1190fefc06c6507fecddce029fb768b26e116 |
| src/web/shell/SettingsDialog.vue | 9438 | 6dce6faaaf5c448c6846b926790998ad6cdbb613a0c94c6105fa8307e65ec20d |

文档改变限于授权的施工总报告和本轮新报告；方案指纹见 §0，未变。施工总报告的 691 新行与 r5 新段已实读。没有将其补记为完整正式下载／封面管线交付；本单不改 19 seq 的既有归属。

## §2 S-07 六条解除判据逐条判

将二审 r6 §5.7 解除段按以下六项核验，没有增加新的产品要求：

| # | 解除判据 | 本轮实现／实际证据 | 判定 |
|---:|---|---|---|
| 1 | 仅当前有效代可提交失败 | Image:90—93 fail 唯一事件出口，:91 复用 isCurrent；:63 关闭失效。§3.2 的请求阶段 ABA／关闭，§3.3 的真实浏览器解码阶段 ABA／关闭，及 §3.4 的 DESTROY_DECODE_REJECT，均无迟到错误事件。 | 成立 |
| 2 | 当前坏图回占位并给既有如实提示 | :96—99 浏览器解码，:121 await；失败 :126→fail→Dialog:157—160。§3.1 GREEN DECODE_BAD：imageCount=0、placeholder=1、既有完整文案。spec:69，断言依赖 :89—92。无新 reason。 | 成立 |
| 3 | 相关 URL 回收 | :75—77 唯一 revokeObjectURL 实现；:79 release、:128 finally 共用。§3.1 URL_AFTER_BAD＝1/1，URL_AFTER_RELEASE＝2/2；§3.3 ABA 最终3/3，关闭重开最终2/2，duplicateRevoke=0、live=0。 | 成立 |
| 4 | 随后有效新代仍能正常显示 | §3.1 GREEN DECODE_VALID 的同一75 B PNG naturalWidth=2；URL_AFTER_VALID 中失败后换有效图，noticeCount=0、placeholder=0。spec:95，断言 :106—108。排除“一概不显示／永久拒绝”。 | 成立 |
| 5 | 切卡／关闭的迟到图像失败不污染新图或提示 | spec:111、:138 均跑过；本席另造 §3.2 两种请求挂起输入，并在 §3.3 挂起浏览器真实 decode 的失败提交。旧代迟到后当前 src 相同、noticeCount=0，新代宽度2，旧 URL 回收。 | 成立 |
| 6 | 同输入反例／对照；既有断言不放宽；不移父侧、不造第二判定器／词典／猜页／超时／清洗链；不新建产品文件 | §3.1 本席独立红→绿；§3.5 删新增 :67—161 后13201 B与完整旧 SHA精确相等；17 passed。Dialog、model、keys、hd、main等全树未改。Image:96—100 仅 Image().decode()，无嗅格式、统一超时、重试、回退、abort或后置清洗。 | 成立 |

三处 isCurrent 分别守不同异步转移：:113 在 fetch 返回后，决定是否继续处理响应／读取 body；:119 在 blob 返回后，决定是否新建临时 URL；:122 在 decode 返回后，决定是否发布。不能因 :113 已检查过而删掉其后的异步边界检查。fail:91 是各失败入口共用的提交资格检查，避免各异常点复制提交逻辑；没有第二份资格算法。定向输出分别证明“0次读 body”“已读 body但0次建 URL”“建过URL但不发布且回收”。

## §3 自造反例、原始输出与复跑入口

以下为本席实际工具输出；EXIT 是工具返回的进程退出码。所有自写脚本从标准输入执行，没有保存探针文件。Chrome headless；端口均是本机临时监听；HTTP之外无生产访问。

### 3.1 独立红→绿、有效对照与 URL 生命周期

输入：下方脚本中的75 B 2×2 PNG，坏输入严格取前24 B。HTTP 200、image/png、Content-Length24，Node另实际读 body 验24 B；有效输入同一完整75 B，非换成另一格式。

内存原始组件／测试逆变换输出：

~~~text
RECON_IMAGE 6487 6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df
RECON_SPEC 13201 50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7
~~~

下列完整输出同时含 §3.2 的请求挂起反例：

~~~text
MEMORY_BUILD {"mode":"RED","write":false,"substituted":1,"js":"/assets/index-CMp_GXkN.js","bytes":406061,"sha256":"e30c98c9bbd731e0e870871b126940a6e21609cb74fe536b4e21d735c0413c45"}
MEMORY_BUILD {"mode":"GREEN","write":false,"substituted":0,"js":"/assets/index-Dw9bOO9A.js","bytes":406237,"sha256":"eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8"}
RED DECODE_BAD {"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":1,"complete":true,"naturalWidth":0,"src":"blob:http://127.0.0.1:10495/61a744b1-c31c-4200-bd11-36745da534f9","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}}
RED DECODE_VALID {"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:10495/f86f9800-c342-43e4-94ad-7f777640eda5","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}}
GREEN DECODE_BAD {"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":1,"notice":"高清原图获取失败，已保留占位","urls":{"created":1,"revoked":1,"live":0,"duplicateRevoke":0}}
GREEN DECODE_VALID {"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:10495/60ed30e8-7965-4964-9c2f-09ed6a7bcd08","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}}
URL_AFTER_BAD {"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":1,"notice":"高清原图获取失败，已保留占位","urls":{"created":1,"revoked":1,"live":0,"duplicateRevoke":0}}
URL_AFTER_VALID {"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:10495/55f50a42-a53d-42b7-ad74-4cf5b24fba5f","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}}
URL_AFTER_RELEASE {"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":2,"live":0,"duplicateRevoke":0}}
URL_EVENTS [{"action":"create","url":"blob:http://127.0.0.1:10495/36ae3c2f-25f3-484c-b536-9950712e6187","published":null},{"action":"revoke","url":"blob:http://127.0.0.1:10495/36ae3c2f-25f3-484c-b536-9950712e6187"},{"action":"create","url":"blob:http://127.0.0.1:10495/55f50a42-a53d-42b7-ad74-4cf5b24fba5f","published":null},{"action":"revoke","url":"blob:http://127.0.0.1:10495/55f50a42-a53d-42b7-ad74-4cf5b24fba5f"}]
ABA_LATE_BAD {"before":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:10495/b2c383fe-16ca-4d61-89da-642bd225def4","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}},"after":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:10495/b2c383fe-16ca-4d61-89da-642bd225def4","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}},"srcSame":true,"requests":3}
CLOSE_LATE_BAD {"closed":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":0,"revoked":0,"live":0,"duplicateRevoke":0}},"reopened":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:10495/89e740a6-ead1-4676-96fc-0a6b6b6c8271","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}},"requests":2}
PROBE_ASSERTIONS PASS
EXIT=0
~~~

坏图在 decode 拒绝后没有发布；有效图发布时只保留一个存活 URL，之后由原 release 回收。URL_EVENTS 逐条可见两次 create 各对应一次 revoke，且 create 时 DOM 尚未发布该图；没有重复 revoke。新旧树的有效对照均宽2，证明差异来自修法。

### 3.2 A→B→A／关闭后迟到坏字节

原始输出在上一代码块的 ABA_LATE_BAD、CLOSE_LATE_BAD。两种场景由本席另外拦截第一次 HD 请求挂起，不使用施工方测试 helper：

1. A1 挂起→B有效→回A、A2有效→A1才以24 B返回；requests=3，前后 src 完全一致，noticeCount=0，created/revoked不增加。最终关闭后全部回收。
2. A1 挂起→关闭→A1返回24 B→重开A2；关闭态 created=0、revoked=0，重开 naturalWidth=2、noticeCount=0，最终关闭回收有效图。

这两条请求在 Image:113 已被旧代资格丢弃，不将它们夸称成“已进入 canDecode 后的迟到解码异常”。后一个阶段另由下项独立实跑。

### 3.3 已建 URL、正在解码时切卡／关闭

额外输入仍是24 B坏图和75 B有效图。浏览器调用真实 HTMLImageElement.decode()，仅在探针里延迟交付**真实拒绝结果**；没有伪造解码成功或产品 fail。等待第一张坏图的 decode 已拒绝但 await 尚未收到结果，再切B→回A，或关闭；最后释放旧拒绝。页面来自现有dist，其JS实算与本席原样源码内存绿构建逐字匹配。

~~~text
DIST_EQUALS_MEMORY_GREEN {"bytes":406237,"sha256":"eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8"}
DECODE_PHASE_ABA {"pending":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}},"before":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:11245/cdce8668-cac7-48fd-9230-d2fc88102f54","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":3,"revoked":1,"live":2,"duplicateRevoke":0}},"after":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:11245/cdce8668-cac7-48fd-9230-d2fc88102f54","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":3,"revoked":2,"live":1,"duplicateRevoke":0}},"srcSame":true}
DECODE_PHASE_RELEASE {"scenario":"ABA","urls":{"created":3,"revoked":3,"live":0,"duplicateRevoke":0}}
DECODE_PHASE_CLOSE {"pending":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":0,"live":1,"duplicateRevoke":0}},"closed":{"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":1,"revoked":1,"live":0,"duplicateRevoke":0}},"reopened":{"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:11245/884935b9-bfb0-4ef7-b91b-f08541f22211","placeholder":0,"noticeCount":0,"notice":null,"urls":{"created":2,"revoked":1,"live":1,"duplicateRevoke":0}}}
DECODE_PHASE_RELEASE {"scenario":"CLOSE","urls":{"created":2,"revoked":2,"live":0,"duplicateRevoke":0}}
DECODE_PHASE_BROWSER PASS
EXIT=0
~~~

pending 的 live=1 是探针有意挂起的未发布解码句柄；释放真实拒绝后 finally 回收。ABA 释放前 live=2 是当前有效图＋旧解码句柄，释放后只留当前图，最终关闭 live=0。没有把暂时仍在解码的资源误报成永久泄漏，也没有遗漏最终回收。

### 3.4 单一失败出口与三处异步守卫

从当前 Image 原样提取 script，绑定真实 preview-model 导出；只注入 fetch／Image.decode／URL 边界。分别造 HTTP404、HTTP415、取响应异常、读取 Blob 异常、解码异常；再分别挂起 headers／body／decode，令代次过期或调用实际 beforeDestroy。故此段是确定性组件方法探针，区别于 §3.1、§3.3 的真实浏览器解码证据。

~~~text
FAIL_EXIT {"kind":"HTTP404","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
FAIL_EXIT {"kind":"HTTP415","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["animatable_excluded"],"url":null}
FAIL_EXIT {"kind":"FETCH_THROW","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
FAIL_EXIT {"kind":"BLOB_THROW","bodyReads":1,"created":0,"revoked":0,"decodeCalls":0,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
FAIL_EXIT {"kind":"DECODE_THROW","bodyReads":1,"created":1,"revoked":1,"decodeCalls":1,"failCalls":1,"errors":["preview_fetch_failed"],"url":null}
TRANSITION_GUARD {"kind":"STALE_HEADERS","bodyReads":0,"created":0,"revoked":0,"decodeCalls":0,"failCalls":0,"errors":[],"url":null}
TRANSITION_GUARD {"kind":"STALE_BODY","bodyReads":1,"created":0,"revoked":0,"decodeCalls":0,"failCalls":0,"errors":[],"url":null}
TRANSITION_GUARD {"kind":"STALE_DECODE","bodyReads":1,"created":1,"revoked":1,"decodeCalls":1,"failCalls":0,"errors":[],"url":null}
TRANSITION_GUARD {"kind":"DESTROY_DECODE_REJECT","bodyReads":1,"created":1,"revoked":1,"decodeCalls":1,"failCalls":1,"errors":[],"url":null}
FAIL_AND_TRANSITIONS PASS
EXIT=0
~~~

每种当前失败都只经过一次 fail；415 保持 animatable_excluded，其他失败保持 preview_fetch_failed。三个成功通道过期位置分别没有读 body／没有建 URL／没有发布且已回收。销毁中途 decode 拒绝虽到 fail，却未发 error，未向父侧过滤求补偿。

### 3.5 定向 e2e、既有断言与 gate

命令（工作目录 D:/tmp，清空本进程 HTTP_PROXY／HTTPS_PROXY／ALL_PROXY；只跑这一个spec）：

~~~text
node "D:/program files/tools/codeg-YDP/node_modules/@playwright/test/cli.js" test waterfall/preview.spec.js --config "%TEMP%/b05-m4-r4-pw.config.mjs" --reporter=line --output D:/tmp/b05-m4-second-review-r7-e2e
~~~

复用本机已有临时配置，未写配置。其 testDir、Chrome 项目相同，仅省略这些 spec 不消费的全局 webServer；spec 仍经原 startWaterfallEnv／seedWaterfall 起真实临时服务并读 dist。proof 夹具机械截图在 D:/tmp 下，避免改写仓内既有截图。

本席实际输出摘录（名称均已打开spec回读）：

~~~text
Running 17 tests using 1 worker
[4/17] preview.spec.js:69:1 › 691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）
[5/17] preview.spec.js:95:1 › 691 解码失败后切到有效图：恢复显示并清空提示
[6/17] preview.spec.js:111:1 › 691 A→B→A 之后迟到的解码失败不提交（不写提示、不换图）
[7/17] preview.spec.js:138:1 › 691 关闭后迟到的解码失败不污染下一次打开
[15/17] preview.spec.js:260:1 › 691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃）
[16/17] preview.spec.js:285:1 › 691 关闭后迟到的成功不新建 blob URL
[17/17] preview.spec.js:314:1 › 691 A→B→A 往返：旧代请求的迟到结果被丢弃（不改提示、不替换图、不多建 URL）
  17 passed (18.6s)
EXIT=0
~~~

既有断言未放宽的字节证明：在内存按 CRLF 保留原顺序，删除当前 spec 的 :67—161，仅这95行，输出 RECON_SPEC＝13201 B／50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7。它是整个旧文件的精确还原，不是只比用例数量或断言关键词。原13条完整文本及调用体没有变；另外 keys 整文件指纹未变，701／静默门断言没有动。

其余 gate 的本轮实际输出：

~~~text
node --test
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18361.1698
EXIT=0

代码扩展名：
.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html
Get-ChildItem src,tests -Recurse -File
CODE_FILES=423 COUNT=0
（COUNT 统计 Length > 20000）
PreviewImage.vue 7812 B
preview.spec.js 18040 B
最大项 waterfall.spec.js 19939 B

node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0
node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0
node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
EXIT=0
node tools/verify-readers.mjs
PASS ZERO-READER keys=951
EXIT=0
~~~

构建执行记录也如实保留：直接 npm run build 被 PowerShell 执行策略拒绝；改用 npm.cmd run build 后已完成622模块转换，但清空现有dist目录时报 EPERM（assets目录删除权限），退出1。随后本席使用 §3.6 的 Vite write:false 两棵内存构建，均成功完成。绿JS＝406237 B／eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8，与e2e实际读取的现有dist逐字一致（§3.3 DIST_EQUALS_MEMORY_GREEN）。没有把失败构建说成通过，也没有借权限问题跳过源码对应性与红→绿验证。本单必需的Node／e2e／体积／四校验器均实跑通过。

### 3.6 无落盘复跑脚本

以下各段分别从工程根目录经标准输入执行：

~~~powershell
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)
# 将相应 JavaScript 段放入单引号 here-string，送入：
# @' ...实际多行JavaScript... '@ | node --input-type=module
~~~

脚本一：精确撤除／恢复修法、两棵内存构建、真实HD链、典型坏图／有效图、URL回收与请求挂起场景。所有 fs 操作都是读取，没有回写 src、tests 或红树临时文件。

~~~javascript
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const cur=fs.readFileSync('src/web/waterfall/PreviewImage.vue','utf8');
let old=cur.split('\r\n').filter((s,i)=>!((i>=73&&i<=76)||(i>=87&&i<=99)||i===102||i===109||i===119||i===120||i===121||i===123||(i>=126&&i<=127))).map(s=>{
 if(s==='      this.revoke(this.objectUrl);')return '      if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);';
 if(s.includes('//（方案观察 O-r2-4'))return s.replace('破图；','破图。');
 if(s.includes("this.fail(token, res.status"))return s.replace('this.fail(token,','this.$emit(\'error\',');
 if(s==='        this.objectUrl = probeUrl;')return '        this.objectUrl = URL.createObjectURL(blob);';
 if(s.includes("this.fail(token, 'preview_fetch_failed'); //"))return "        if (!this.isCurrent(token)) return; // 旧代请求的失败不得污染当前图（S-01）\r\n        this.$emit('error', 'preview_fetch_failed');";
 return s;
}).join('\r\n');
console.log('RECON_IMAGE',Buffer.byteLength(old),sha(old));
const spec=fs.readFileSync('tests/e2e/waterfall/preview.spec.js','utf8');const base=spec.split('\r\n').filter((s,i)=>i<66||i>160).join('\r\n');
console.log('RECON_SPEC',Buffer.byteLength(base),sha(base));assert.equal(sha(base),'50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7');

assert.equal(Buffer.byteLength(old),6487);assert.equal(sha(old),'6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df');
import path from 'node:path';
import http from 'node:http';
import {build} from 'vite';
import {chromium} from 'playwright';
import {listenFree} from './tests/integration/_listen.js';
import {createHdFetcher} from './src/server/preview/hd.js';
import {createPreviewCache} from './src/server/preview/cache.js';
import {createPreviewRoutes} from './src/server/preview/routes.js';
import {createHandler} from './src/server/http.js';
const logger={warn(){},debug(){}};
const trees={};
for(const mode of ['RED','GREEN']){
 let changed=0;
 const result=await build({logLevel:'silent',plugins:mode==='RED'?[{name:'review-memory-old-image',enforce:'pre',transform(s,id){if(id.replaceAll('\\','/').endsWith('/PreviewImage.vue')){changed++;return old;}}}]:[],css:{preprocessorOptions:{sass:{logger},scss:{logger}}},build:{write:false,emptyOutDir:false,reportCompressedSize:false}});
 const assets=new Map(result.output.map(a=>['/'+a.fileName,Buffer.from(a.type==='chunk'?a.code:a.source)]));trees[mode]=assets;
 if(mode==='RED')assert.equal(changed,1);
 const js=[...assets].find(([p])=>p.endsWith('.js'));console.log('MEMORY_BUILD',JSON.stringify({mode,write:false,substituted:changed,js:js[0],bytes:js[1].length,sha256:sha(js[1])}));
}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC','base64');
const cards=[1,2].map(workId=>({workId,pageKey:null,resolution:'800x600',displaySource:'Y',tags:['touhou'],sources:[{source:'Y',sourcePid:String(100+workId),status:'available',siteOrigin:'https://yande.re',originUrl:null}]}));
const prefs=new Map();let assets,handler;
function configure(bad){const hd=createHdFetcher({factsOf:workId=>({workId,pageKey:null,relPath:bad&&workId===1?'truncated.png':'valid.png',versions:[]}),readBytes:p=>p==='truncated.png'?png.subarray(0,24):png});handler=createHandler({routes:createPreviewRoutes({cache:createPreviewCache({fetchPreview:hd.fetchPreview})})});}
const json=(res,v)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(v));};
const server=http.createServer(async(req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 if(p==='/api/artist-panel/stream'){res.writeHead(200,{'content-type':'text/event-stream'});res.write(': probe\n\n');return;}
 if(p==='/api/waterfall/tag-cn')return json(res,{touhou:'东方'});
 if(p==='/api/artist-panel')return json(res,{artists:[],societies:[],counts:{total:0}});
 if(p.startsWith('/api/ui-prefs/')){const k=p.split('/').at(-1);if(req.method==='PUT'){let b='';for await(const c of req)b+=c;prefs.set(k,JSON.parse(b).value);}return json(res,{value:prefs.get(k)??null});}
 if(p==='/api/waterfall')return json(res,{viewId:'probe',version:1,page:1,pageCount:1,items:cards,anchor:null});
 if(p.startsWith('/api/preview/hd/'))return handler(req,res);
 if(p.startsWith('/api/'))return json(res,{status:'ok',connected:true});
 const file=p==='/'?'/index.html':p,b=assets.get(file);
 if(!b){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html'});res.end(b);
});
let browser;
const trace=()=>{window.__urls={created:[],revoked:[],duplicateRevoke:0,events:[],live:[]};const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);
 URL.createObjectURL=b=>{const u=create(b),s=window.__urls;s.created.push(u);s.live.push(u);s.events.push({action:'create',url:u,published:document.querySelector('[data-testid="preview-image"]')?.src??null});return u;};
 URL.revokeObjectURL=u=>{const s=window.__urls;s.revoked.push(u);if(!s.live.includes(u))s.duplicateRevoke++;s.live=s.live.filter(x=>x!==u);s.events.push({action:'revoke',url:u});return revoke(u);};};
const snapshot=page=>page.evaluate(()=>{const i=document.querySelector('[data-testid="preview-image"]'),s=window.__urls;return{imageCount:document.querySelectorAll('[data-testid="preview-image"]').length,complete:i?.complete??null,naturalWidth:i?.naturalWidth??null,src:i?.src??null,placeholder:document.querySelectorAll('[data-testid="preview-placeholder"]').length,noticeCount:document.querySelectorAll('[data-testid="preview-notice"]').length,notice:document.querySelector('[data-testid="preview-notice"]')?.textContent.trim()??null,urls:{created:s.created.length,revoked:s.revoked.length,live:s.live.length,duplicateRevoke:s.duplicateRevoke}};});
const loaded=page=>page.waitForFunction(()=>document.querySelector('[data-testid="preview-image"]')?.naturalWidth===2);
const open=(page,id=1)=>page.getByTestId('waterfall-item-'+id).getByTestId('card-cover').click();
try{
 const port=await listenFree(server),baseUrl='http://127.0.0.1:'+port;
 browser=await chromium.launch({channel:'chrome',headless:true});
 const contextFor=async()=>{const c=await browser.newContext();await c.addInitScript(trace);const p=await c.newPage();await p.goto(baseUrl);await p.getByTestId('waterfall-item-1').waitFor({state:'visible'});return[c,p];};
 for(const mode of ['RED','GREEN']){
  assets=trees[mode];configure(true);
  for(const id of [1,2]){
   const t=await fetch(baseUrl+'/api/preview/hd/'+id),bodyBytes=(await t.arrayBuffer()).byteLength;
   assert.equal(bodyBytes,id===1?24:75);
   const [c,p]=await contextFor();await open(p,id);
   if(mode==='RED'||id===2){await p.getByTestId('preview-image').waitFor({state:'attached'});await p.waitForFunction(()=>document.querySelector('[data-testid="preview-image"]')?.complete);}
   else await p.getByTestId('preview-notice').waitFor({state:'visible'});
   const s=await snapshot(p),out={httpStatus:t.status,contentType:t.headers.get('content-type'),bodyBytes,contentLength:Number(t.headers.get('content-length')),...s};
   if(id===1&&mode==='RED'){assert.equal(s.imageCount,1);assert.equal(s.naturalWidth,0);assert.equal(s.placeholder,0);assert.equal(s.notice,null);}
   else if(id===1){assert.equal(s.imageCount,0);assert.equal(s.placeholder,1);assert.equal(s.notice,'高清原图获取失败，已保留占位');assert.deepEqual(s.urls,{created:1,revoked:1,live:0,duplicateRevoke:0});}
   else{assert.equal(s.naturalWidth,2);assert.equal(s.placeholder,0);assert.equal(s.notice,null);}
   console.log(mode+(id===1?' DECODE_BAD':' DECODE_VALID'),JSON.stringify(out));await c.close();
  }
 }
 assets=trees.GREEN;configure(true);
 {
  const[c,p]=await contextFor();await open(p);await p.getByTestId('preview-notice').waitFor({state:'visible'});console.log('URL_AFTER_BAD',JSON.stringify(await snapshot(p)));
  await p.getByTestId('preview-next').click();await loaded(p);const s=await snapshot(p);assert.equal(s.noticeCount,0);assert.deepEqual(s.urls,{created:2,revoked:1,live:1,duplicateRevoke:0});console.log('URL_AFTER_VALID',JSON.stringify(s));
  await p.getByTestId('preview-close').click();await p.getByTestId('preview-dialog').waitFor({state:'detached'});const end=await snapshot(p);assert.deepEqual(end.urls,{created:2,revoked:2,live:0,duplicateRevoke:0});console.log('URL_AFTER_RELEASE',JSON.stringify(end));
  console.log('URL_EVENTS',JSON.stringify(await p.evaluate(()=>window.__urls.events)));await c.close();
 }
 for(const scenario of ['ABA','CLOSE']){
  configure(false);const[c,p]=await contextFor();let held=null,requests=0;
  await p.route('**/api/preview/hd/**',async route=>{requests++;if(requests===1){held=route;return;}await route.fulfill({status:200,contentType:'image/png',body:png});});
  await open(p);while(!held)await new Promise(r=>setTimeout(r,5));
  if(scenario==='ABA'){
   await p.getByTestId('preview-next').click();await loaded(p);await p.getByTestId('preview-prev').click();await loaded(p);
   const before=await snapshot(p);await held.fulfill({status:200,contentType:'image/png',body:png.subarray(0,24)});await p.waitForTimeout(180);const after=await snapshot(p);
   assert.equal(after.src,before.src);assert.equal(after.noticeCount,0);assert.equal(after.naturalWidth,2);assert.deepEqual(after.urls,before.urls);
   console.log('ABA_LATE_BAD',JSON.stringify({before,after,srcSame:before.src===after.src,requests}));
  }else{
   await p.getByTestId('preview-close').click();await p.getByTestId('preview-dialog').waitFor({state:'detached'});
   await held.fulfill({status:200,contentType:'image/png',body:png.subarray(0,24)});await p.waitForTimeout(180);const closed=await snapshot(p);assert.equal(closed.urls.created,0);
   await open(p);await loaded(p);const reopened=await snapshot(p);assert.equal(reopened.noticeCount,0);assert.equal(reopened.naturalWidth,2);
   console.log('CLOSE_LATE_BAD',JSON.stringify({closed,reopened,requests}));
  }
  await p.getByTestId('preview-close').click();const end=await snapshot(p);assert.equal(end.urls.created,end.urls.revoked);assert.equal(end.urls.duplicateRevoke,0);await c.close();
 }
 console.log('PROBE_ASSERTIONS PASS');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}

~~~

脚本二：真实浏览器 decode 拒绝已发生后，延迟交付该拒绝，切卡／关闭，再放行；对应 §3.3。

~~~javascript
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {chromium} from 'playwright';
import {listenFree} from './tests/integration/_listen.js';
import {createHdFetcher} from './src/server/preview/hd.js';
import {createPreviewCache} from './src/server/preview/cache.js';
import {createPreviewRoutes} from './src/server/preview/routes.js';
import {createHandler} from './src/server/http.js';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGM4YaNxwkaDAUIBACNeBLHVZQG1AAAAAElFTkSuQmCC','base64');
const cards=[1,2].map(workId=>({workId,pageKey:null,resolution:'800x600',displaySource:'Y',tags:['touhou'],sources:[{source:'Y',sourcePid:String(100+workId),status:'available',siteOrigin:'https://yande.re',originUrl:null}]}));
const prefs=new Map();let assets,handler;
function configure(bad){const hd=createHdFetcher({factsOf:workId=>({workId,pageKey:null,relPath:bad&&workId===1?'truncated.png':'valid.png',versions:[]}),readBytes:p=>p==='truncated.png'?png.subarray(0,24):png});handler=createHandler({routes:createPreviewRoutes({cache:createPreviewCache({fetchPreview:hd.fetchPreview})})});}
const json=(res,v)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(v));};
const server=http.createServer(async(req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 if(p==='/api/artist-panel/stream'){res.writeHead(200,{'content-type':'text/event-stream'});res.write(': probe\n\n');return;}
 if(p==='/api/waterfall/tag-cn')return json(res,{touhou:'东方'});
 if(p==='/api/artist-panel')return json(res,{artists:[],societies:[],counts:{total:0}});
 if(p.startsWith('/api/ui-prefs/')){const k=p.split('/').at(-1);if(req.method==='PUT'){let b='';for await(const c of req)b+=c;prefs.set(k,JSON.parse(b).value);}return json(res,{value:prefs.get(k)??null});}
 if(p==='/api/waterfall')return json(res,{viewId:'probe',version:1,page:1,pageCount:1,items:cards,anchor:null});
 if(p.startsWith('/api/preview/hd/'))return handler(req,res);
 if(p.startsWith('/api/'))return json(res,{status:'ok',connected:true});
 const file=p==='/'?'/index.html':p,b=assets.get(file);
 if(!b){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':'text/html'});res.end(b);
});
let browser;
const trace=()=>{window.__urls={created:[],revoked:[],duplicateRevoke:0,events:[],live:[]};const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);
 URL.createObjectURL=b=>{const u=create(b),s=window.__urls;s.created.push(u);s.live.push(u);s.events.push({action:'create',url:u,published:document.querySelector('[data-testid="preview-image"]')?.src??null});return u;};
 URL.revokeObjectURL=u=>{const s=window.__urls;s.revoked.push(u);if(!s.live.includes(u))s.duplicateRevoke++;s.live=s.live.filter(x=>x!==u);s.events.push({action:'revoke',url:u});return revoke(u);};};
const snapshot=page=>page.evaluate(()=>{const i=document.querySelector('[data-testid="preview-image"]'),s=window.__urls;return{imageCount:document.querySelectorAll('[data-testid="preview-image"]').length,complete:i?.complete??null,naturalWidth:i?.naturalWidth??null,src:i?.src??null,placeholder:document.querySelectorAll('[data-testid="preview-placeholder"]').length,noticeCount:document.querySelectorAll('[data-testid="preview-notice"]').length,notice:document.querySelector('[data-testid="preview-notice"]')?.textContent.trim()??null,urls:{created:s.created.length,revoked:s.revoked.length,live:s.live.length,duplicateRevoke:s.duplicateRevoke}};});
const loaded=page=>page.waitForFunction(()=>document.querySelector('[data-testid="preview-image"]')?.naturalWidth===2);
const open=(page,id=1)=>page.getByTestId('waterfall-item-'+id).getByTestId('card-cover').click();
try{
 const port=await listenFree(server),baseUrl='http://127.0.0.1:'+port;
 browser=await chromium.launch({channel:'chrome',headless:true});
 const contextFor=async()=>{const c=await browser.newContext();await c.addInitScript(trace);const p=await c.newPage();await p.goto(baseUrl);await p.getByTestId('waterfall-item-1').waitFor({state:'visible'});return[c,p];};

 assets=new Map([['/index.html',fs.readFileSync('dist/web/index.html')],...fs.readdirSync('dist/web/assets').map(n=>['/assets/'+n,fs.readFileSync('dist/web/assets/'+n)])]);
 const js=fs.readFileSync('dist/web/assets/index-Dw9bOO9A.js');
 const digest=crypto.createHash('sha256').update(js).digest('hex');assert.equal(digest,'eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8');
 console.log('DIST_EQUALS_MEMORY_GREEN',JSON.stringify({bytes:js.length,sha256:digest}));
 for(const scenario of ['ABA','CLOSE']){
  configure(false);const[c,p]=await contextFor();let n=0;
  await p.evaluate(()=>{
   const original=HTMLImageElement.prototype.decode;let first=true;
   HTMLImageElement.prototype.decode=function(){
    const result=original.call(this);if(!first)return result;first=false;
    return result.then(v=>new Promise(resolve=>{window.__decodeHeld='success';window.__releaseDecode=()=>resolve(v);}),err=>new Promise((resolve,reject)=>{window.__decodeHeld='failure';window.__releaseDecode=()=>reject(err);}));
   };
  });
  await p.route('**/api/preview/hd/**',async route=>{n++;await route.fulfill({status:200,contentType:'image/png',body:n===1?png.subarray(0,24):png});});
  await open(p);await p.waitForFunction(()=>window.__decodeHeld==='failure');
  const pending=await snapshot(p);assert.equal(pending.imageCount,0);assert.equal(pending.urls.created,1);assert.equal(pending.urls.revoked,0);
  if(scenario==='ABA'){
   await p.getByTestId('preview-next').click();await loaded(p);const b=(await snapshot(p)).src;
   await p.getByTestId('preview-prev').click();await p.waitForFunction(old=>{const i=document.querySelector('[data-testid="preview-image"]');return i?.naturalWidth===2&&i.src!==old},b);
   const before=await snapshot(p);await p.evaluate(()=>window.__releaseDecode());
   await p.waitForFunction(()=>window.__urls.revoked.length===2);
   const after=await snapshot(p);assert.equal(after.src,before.src);assert.equal(after.noticeCount,0);assert.deepEqual(after.urls,{created:3,revoked:2,live:1,duplicateRevoke:0});
   console.log('DECODE_PHASE_ABA',JSON.stringify({pending,before,after,srcSame:before.src===after.src}));
  }else{
   await p.getByTestId('preview-close').click();await p.getByTestId('preview-dialog').waitFor({state:'detached'});
   await p.evaluate(()=>window.__releaseDecode());await p.waitForFunction(()=>window.__urls.revoked.length===1);const closed=await snapshot(p);
   assert.deepEqual(closed.urls,{created:1,revoked:1,live:0,duplicateRevoke:0});await open(p);await loaded(p);const reopened=await snapshot(p);
   assert.equal(reopened.noticeCount,0);assert.equal(reopened.naturalWidth,2);
   console.log('DECODE_PHASE_CLOSE',JSON.stringify({pending,closed,reopened}));
  }
  await p.getByTestId('preview-close').click();await p.getByTestId('preview-dialog').waitFor({state:'detached'});const final=await snapshot(p);
  assert.equal(final.urls.created,final.urls.revoked);assert.equal(final.urls.duplicateRevoke,0);
  console.log('DECODE_PHASE_RELEASE',JSON.stringify({scenario,urls:final.urls}));await c.close();
 }
 console.log('DECODE_PHASE_BROWSER PASS');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}

~~~

脚本三：失败入口和异步守卫；对应 §3.4。

~~~javascript
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {hdUrlOf,scaleStyleOf} from './src/web/waterfall/preview-model.js';
const source=fs.readFileSync('src/web/waterfall/PreviewImage.vue','utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace(/^import .*;\r?\n/m,'').replace('export default','return');
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject};};
function setup(fetchImpl,decode=async()=>{}){
 const out={bodyReads:0,created:0,revoked:0,decodeCalls:0,failCalls:0,errors:[],url:null};
 const URL={createObjectURL(){out.created++;return'blob:probe-'+out.created},revokeObjectURL(){out.revoked++}};
 const Image=function(){this.decode=()=>{out.decodeCalls++;return decode();}};
 const opt=new Function('hdUrlOf','scaleStyleOf','fetch','URL','Image','window',source)(hdUrlOf,scaleStyleOf,fetchImpl,URL,Image,{removeEventListener(){}});
 const vm={...opt.data(),card:{workId:1,pageKey:null},$emit:(event,reason)=>{if(event==='error')out.errors.push(reason)}};
 for(const[k,v]of Object.entries(opt.methods))vm[k]=v.bind(vm);
 const fail=vm.fail;vm.fail=(...args)=>{out.failCalls++;return fail(...args)};
 return{vm,out,destroy:()=>opt.beforeDestroy.call(vm)};
}
for(const kind of ['HTTP404','HTTP415','FETCH_THROW','BLOB_THROW','DECODE_THROW']){
 let reads=0;
 const{vm,out}=setup(async()=>{
  if(kind==='FETCH_THROW')throw Error('fetch');
  return{ok:!kind.startsWith('HTTP'),status:kind==='HTTP415'?415:404,blob:async()=>{reads++;if(kind==='BLOB_THROW')throw Error('body');return new Blob(['x'])}};
 },async()=>{if(kind==='DECODE_THROW')throw Error('decode')});
 await vm.load();out.bodyReads=reads;out.url=vm.objectUrl;
 assert.equal(out.failCalls,1);assert.deepEqual(out.errors,[kind==='HTTP415'?'animatable_excluded':'preview_fetch_failed']);
 assert.equal(out.created,out.revoked);assert.equal(vm.objectUrl,null);
 console.log('FAIL_EXIT',JSON.stringify({kind,...out}));
}
for(const kind of ['STALE_HEADERS','STALE_BODY','STALE_DECODE','DESTROY_DECODE_REJECT']){
 const gate=deferred(),entered=deferred();let reads=0;
 const{vm,out,destroy}=setup(async()=>{
  if(kind==='STALE_HEADERS'){entered.resolve();return gate.promise;}
  return{ok:true,blob:async()=>{reads++;if(kind==='STALE_BODY'){entered.resolve();return gate.promise;}return new Blob(['x']);}};
 },async()=>{entered.resolve();return gate.promise;});
 const run=vm.load();await entered.promise;
 if(kind==='DESTROY_DECODE_REJECT')destroy();else vm.reqSeq++;
 if(kind==='STALE_HEADERS')gate.resolve({ok:true,blob:async()=>{reads++;return new Blob(['x'])}});
 else if(kind==='STALE_BODY')gate.resolve(new Blob(['x']));
 else if(kind==='DESTROY_DECODE_REJECT')gate.reject(Error('late decode'));
 else gate.resolve();
 await run;out.bodyReads=reads;out.url=vm.objectUrl;
 assert.equal(out.errors.length,0);assert.equal(vm.objectUrl,null);assert.equal(out.created,out.revoked);
 if(kind==='STALE_HEADERS')assert.equal(reads,0);
 if(kind==='STALE_BODY')assert.equal(out.created,0);
 if(kind.includes('DECODE'))assert.equal(out.created,1);
 console.log('TRANSITION_GUARD',JSON.stringify({kind,...out}));
}
console.log('FAIL_AND_TRANSITIONS PASS');

~~~

## §4 观察与残留

**O-R7-01：新增迟到失败用例的覆盖阶段有限——可接受，记1条非阻断观察。** spec:111、:138 的旧A1先挂在HTTP层，切卡／关闭后才交24 B，所以被 Image:113 丢弃；这两条本身没有跑到 canDecode 后的迟到失败。它们确实能证明题设要求的“A1挂起后才返回坏字节”，但不能单独证明已建临时URL后的 finally／fail 资格。**为何不阻断：**实际代码的该异步边界存在（:121—128），本席在 §3.3 用真实浏览器原始 decode 拒绝另外独立验证两方向，及 §3.4 逐转移验证；均不污染提示或现图，URL最终收支相等。此项只记录持久回归用例覆盖边界，不宣称现存功能缺漏，不以此要求另造产品防御。

没有其他由本轮新增字节引出的功能或结构阻断；没有重新计数历史观察。构建环境执行方式记于 §3.5，不另当产品缺陷。正式下载／封面管线等既有@B06归属不是本轮S-07整改范围，本单未改其归属。

## §5 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。

本轮表态：**成立。** S-07六项逐一有文件行、实际反例及定向e2e证据；红→绿不是转抄历史输出。坏图占位／提示／回收和后续有效图均成立。只判本轮增量，不冒称19条全量终局或M4收口。

2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。

本轮表态：**成立。** 处理留在Image显示职责，导入仍只消费preview-model的既有导出；props／事件不变，父组件不碰子内部字段。新加的revoke／fail／canDecode均由该组件现有生命周期调用，没有新增跨模块公开契约。无新增extends、模块级可变状态或持有者；probeUrl只在单次load闭包内存活，属于已登记Image请求／URL职责；两修改代码文件和全仓代码扩展名体积均过闸。

3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。

本轮表态：**成立。** 立即发布的原实现被同一处先解码再发布替换；fail为唯一失败提交，revoke为唯一预览URL回收实现。没有@error第二链、代到URL第二表、父侧补偿、abort服务端缓存或显示后清洗。

4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。

本轮表态：**成立。** 24B输入已实证存在“可识别PNG但浏览器不可解码”的阶段，decode检查有真实调用和故障对象；未重复hd.js的格式／动画判定。三处isCurrent跨三个await分别保护不同转移。revoke的空值分支服务于所有权已转移／尚未建URL时finally的真实调用，不是未来回退；无统一超时、重试、嗅探或猜页分支。

5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

本轮表态：**成立。** 请求代次、失败提交、URL回收、错误文案分别保持单一权威。临时句柄只表示发布前所有权，移交后即清空，没有第二份长期事实。以后维护仍在现有Image职责与既有事件契约内；测试新增段可独立去除并精确恢复原文件。保留O-R7-01的覆盖阶段观察，不牵动产品结构。

## §6 未改产品／测试声明、指纹与 git status

**本席未改产品/测试文件。** 审核开始与所有gate／探针结束后的 src/tests 清单均为：442文件、45879清单字节、SHA-256＝b45f0791877bf27a532e3225d0bb01607254cd67d9c0738942685a923e44356d。方案63664 B／ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29不变，§0各输入指纹在收尾重算仍一致。

唯一手工交付写入 artifacts/B05/m4-build-second-review-r7.md。没有修改src、tests、ledger、方案或既有报告，没有临时改产品后再恢复。为I2摘除修法只改内存输入；脚本／红树／绿树均没有落盘。尝试过授权dist构建，失败情况见§3.5；后续内存绿构建与现有dist的JS完整指纹相同。只跑指定preview单文件e2e，没有全量e2e；未提交，未连接生产，未使用生产凭据。

授权测试按既有夹具产生临时数据库／截图／Playwright运行输出；e2e cwd＝D:/tmp，输出为D:/tmp/b05-m4-second-review-r7-e2e，截图在D:/tmp下既有相对artifacts目录。本席没有手工清理或改写仓内既有证据；不将“唯一手工交付”虚称为“整台机器没有任何测试运行产物”。

git status --porcelain -uall 的相关片段（原已脏工作区；main.js哈希见§1 I4）：

~~~text
 M src/web/main.js
?? artifacts/B05/m4-build-first-review-r6.md
?? artifacts/B05/m4-build-remediation-r5.md
?? artifacts/B05/m4-build-report.md
?? artifacts/B05/m4-build-second-review-r7.md
?? src/web/waterfall/PreviewImage.vue
?? tests/e2e/waterfall/preview.spec.js
~~~

src/tests及输入文件的实算指纹说明本席没有造成这些既有状态；不能把相对HEAD的M／??全算作本轮施工新增。报告落盘后再次核清单、方案、报告首末行与节次。

M4_BUILD_SECOND_REVIEW_INC: PASS/1

