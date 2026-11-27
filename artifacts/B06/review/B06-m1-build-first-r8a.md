# B06 M1 一审增量 r8a

## B1
| 结论 | 证据 | 一句话 |
|---|---|---|
| PASS | `node --test --test-reporter=tap D:/tmp/b06-first-r8a/b1-probe.test.mjs` → `empty:hits=["P"]`、`temporary:hits=["P"]`、`confirmed:hits=["P","Y"]→Y`、`normal:hits=["P"]→P`；三类拒绝/任务数 0/1/1 | 空与临时停原站，确认转 Y，正常留 P。 |

## B2
| 结论 | 证据 | 一句话 |
|---|---|---|
| PASS | `node --test --test-reporter=tap D:/tmp/b06-first-r8a/b2-probe.test.mjs` → `B2_SHARED` D/Y 均 `downloaded`＋`已下载`＋两筛选 `false`；`B2_NEW_VERSION` Y 转 `not_downloaded`＋`badge:null`＋两筛选 `true` | 共享态到两消费端；历史同键新版本不误标。 |

## B3
| 结论 | 证据 | 一句话 |
|---|---|---|
| PASS | `rg -n -F '^p(' src` 仅 `platform/page-key.js:6`；五个消费者见 `rg 'from .*page-key.js'`。`rg 'Array\\.isArray\\([^\\n]*\\.items\\)' src/server/download` 仅 `service.js:184`。`task-status.js:3` 唯一集合；`repository.js:5`＋`panel.js:19` 消费 | 批量一处；页键、在办各一权威。 |

| 模块 | 移走该问题时一起失效的输出（≤50 字） |
|---|---|
| `platform/page-key.js` | 移走页键解释→选页、受理/命名、预览选页、页对齐、页秩同时失效。 |
| `download/card-resolver.js` | 移走卡片取源→`resolveCard` 唯一输出失效；页键问题不属它。 |
| `download/service.js` | 移走请求面→`requestCard` 批量拒绝与单卡受理同灭。 |
| `download/task-status.js` | 移走三态词汇→有效/中止/恢复查询与 running 分类同灭。 |
| `download/repository.js` | 移走任务表→建/查/结算/中止失效；在办集合仅引用。 |
| `download/panel.js` | 移走进度投影→running、history、badge 同灭。 |

B06_M1_BUILD_REVIEW: PASS 3 / FAIL 0
