import fs from 'node:fs'

const L = fs.readFileSync('artifacts/B05/m5-plan.md', 'utf8').split(/\r\n/)
const A = {
  's01-event': ['事件触发唯一口径＝本次调用的进展输入'],
  's01-inputs': ['进展输入三类'],
  's01-listlive': ['listLiveClusters({ roundId, excludePages?, excludePairs? })'],
  's01-count': ['materialized=1 live=1 members=2'],
  's01-group': ['每次调用的进展输入使 live 投影变化恰发一条'],
  's01-nosig': ['不保存跨调用签名'],
  's02-d': ['【例外资格】完整析取'],
  's02-noprob': ['组内已存在 released／partial_released 行不使 (d) 失效'],
  's02-r2': ['| R2 |'],
  's02-r7': ['| R7 |'],
  's02-gates': ['gates.js`（恢复入口）'],
  's03-sig': ['createSimilaritySession({ fetchRound'],
  's03-case': ['无游标但携 `roundId`'],
  's03-table': ['similarity-session.js` → 会话状态'],
  's03-page': ['| `WaterfallPage.vue`'],
  's04-arb': ['arbitrate({ artistId, platform, candidateSeq })'],
  's04-should': ['shouldApplyComputation'],
  's04-s8': ['DPY 边界与最新决定各只一处'],
  's05-route': ['POST /api/waterfall/refresh`（既有刷新入口；body 显式携触发意图'],
  's05-duty': ['src/server/waterfall/routes.js'],
  's05-assert': ['意图断言'],
  's06-pending': ['pendingRefresh[artistId]'],
  's06-case': ['688 刷新失败待重放'],
  's07-gate': ['countClaimableIncrementalTasks()==0'],
  's07-sched': ['countClaimableIncrementalTasks()'],
  's07-case': ['686 双 queued 恢复不互堵'],
  's08-pub': ['发布事实通知（按画师全部未定轮唤醒'],
  's08-run': ['runPending({ artistId, crawlRoundId?, publishedPages?'],
  's08-case': ['684 发布唤醒全部未定轮'],
  's09-pred': ['unfinishedWorkSettledOf(work)'],
  's09-loop': ['runNecessaryPairs'],
  's09-case': ['688-04 多页末件失败'],
  's10-notify': ['notify({artistId,roundId,reordered,completedSeq})'],
  's10-b08': ['B08 渲染面'],
  's10-assert': ['Object.hasOwn(data'],
  'five-1': ['| 1. 功能完整 |'],
  'five-2': ['| 2. 模块化 |'],
  'five-3': ['| 3. 禁止补丁套补丁 |'],
  'five-4': ['| 4. 禁止给不存在的东西加判定 |'],
  'five-5': ['| 5. 必须留下良好的修改空间 |'],
  'state-table': ['## §3 状态持有者登记表'],
  'choices': ['## §7 [选择] 清单'],
}
for (const [k, pats] of Object.entries(A)) {
  const hits = []
  L.forEach((l, i) => { if (pats.some((p) => l.includes(p))) hits.push(i + 1) })
  console.log(`${k}: ${hits.slice(0, 8).join(',')}`)
}
