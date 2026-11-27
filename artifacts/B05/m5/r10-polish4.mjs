import fs from 'node:fs'
import crypto from 'node:crypto'

const PLAN = 'artifacts/B05/m5-plan.md'
let out = fs.readFileSync(PLAN, 'utf8')
const rep = (id, old, next, expect = 1) => {
  const n = out.split(old).length - 1
  if (n !== expect) {
    console.error(`FAIL ${id}: expected ${expect}, found ${n}`)
    process.exit(1)
  }
  out = out.replaceAll(old, () => next)
  console.log(`${id}: ${n}`)
}

rep('T1-return-shape',
  "全轮 mark 仍把轮置 settling（settling 只表示发布尝试可开始；blocked candidate 与 gate_pending 均由 closeIfIdle 全量计数，轮不关）；无第二迁移/发布判断。",
  "全轮 mark 仍把轮置 settling（settling 只表示发布尝试可开始；blocked candidate 与 gate_pending 均由 closeIfIdle 全量计数，轮不关）；无第二迁移/发布判断。`markScanComplete`／`applySimilarity`／`advancePartialRelease` 的返回值统一为 `{ artistIds, publishedPages }`（本次实际迁移/发布的画师与页身份，去重；无则空），唯一消费者＝⑤② 通知，不另建进度/审计列。")
rep('T2-pending-scope',
  "由下一次 flush 先重放一次刷新（成功后清除；游标与 notify 不重放）",
  "由下一次以该 artistId 为目标的 flush 先重放一次刷新（成功后清除；游标与 notify 不重放）")
rep('T3-pending-scope-2',
  "任何后续 flush（mount／重连／事件／选择变更）在处理游标前先重放一次刷新",
  "任何以该 artistId 为目标的后续 flush（mount／重连／事件／选择变更）在处理游标前先重放一次刷新")

const idx = out.lastIndexOf('M5_PLAN:')
const body = out.slice(0, idx - 2)
const bytes = Buffer.byteLength(body, 'utf8')
const lines = (body.match(/\r\n/g) || []).length
const sha = crypto.createHash('sha256').update(body, 'utf8').digest('hex')
fs.writeFileSync(PLAN, body + '\r\n' + `M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}\r\n`, 'utf8')
console.log(`M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}`)
