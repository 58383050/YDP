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

rep('V1-d-grammar',
  "该件当前必要页对或全部终态（completed／failed），或至少一对在判定时点现态为确定性终点",
  "该件当前必要页对**全部终态**（completed／failed），或其中至少一对在判定时点现态为确定性终点")
rep('V2-689-index',
  "文案渲染待 B08 | 待依赖 @B08；reordered 真实值缺口（§5.1）",
  "文案渲染待 B08（session.notify 载荷含 completedSeq） | 待依赖 @B08；reordered 真实值缺口（§5.1）")

const idx = out.lastIndexOf('M5_PLAN:')
const body = out.slice(0, idx - 2)
const bytes = Buffer.byteLength(body, 'utf8')
const lines = (body.match(/\r\n/g) || []).length
const sha = crypto.createHash('sha256').update(body, 'utf8').digest('hex')
fs.writeFileSync(PLAN, body + '\r\n' + `M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}\r\n`, 'utf8')
console.log(`M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}`)
