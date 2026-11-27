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

rep('R1-flush-triggers',
  "——WaterfallPage mount、SSE 重连、任一 `similarity-complete` 事件都只调它，不设第二条推进路径",
  "——WaterfallPage mount、SSE 重连、任一 `similarity-complete` 事件、selection 变更（新增画师建基线）都只调它，不设第二条推进路径")
rep('R2-shouldApply',
  "shouldApplyComputation({ applyingSeq, latestSeq }) -> applyingSeq >= latestSeq   // 纯比较",
  "shouldApplyComputation({ applyingSeq, latestSeq }) -> boolean   // 纯比较：applyingSeq >= latestSeq")

const idx = out.lastIndexOf('M5_PLAN:')
const body = out.slice(0, idx - 2)
const bytes = Buffer.byteLength(body, 'utf8')
const lines = (body.match(/\r\n/g) || []).length
const sha = crypto.createHash('sha256').update(body, 'utf8').digest('hex')
fs.writeFileSync(PLAN, body + '\r\n' + `M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}\r\n`, 'utf8')
console.log(`M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}`)
