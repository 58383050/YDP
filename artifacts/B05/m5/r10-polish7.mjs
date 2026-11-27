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

rep('W1-field-authority',
  "继承源 computation 的 decision_seq（重试是旧决定的续办，不是新决定）；computationId 只是批次句柄。",
  "继承源 computation 的 decision_seq（重试是旧决定的续办，不是新决定）；computationId 只是批次句柄。**两字段语义唯一权威＝本段**；§2.2 其余出现均为引用。")

const idx = out.lastIndexOf('M5_PLAN:')
const body = out.slice(0, idx - 2)
const bytes = Buffer.byteLength(body, 'utf8')
const lines = (body.match(/\r\n/g) || []).length
const sha = crypto.createHash('sha256').update(body, 'utf8').digest('hex')
fs.writeFileSync(PLAN, body + '\r\n' + `M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}\r\n`, 'utf8')
console.log(`M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}`)
