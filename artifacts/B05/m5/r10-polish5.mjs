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

rep('U1-admission-published',
  "因此 admission 已落账的 match 在 running 期即有真实组数",
  "因此 admission 已落账且页已发布的 match 在 running 期即有真实组数")
rep('U2-clusterId-payload',
  "（clusterId＝本次演进新增/合并产生的新簇身份，可在该轮当前簇集合中解析；合并轮发新簇 id，旧簇 id 随整体替换不再存在；",
  "（clusterId＝本次演进新增/合并产生的新簇身份，或成员集合发生变化的本轮既有簇身份；两者都可在该轮当前簇集合中解析；合并轮发新簇 id，旧簇 id 随整体替换不再存在；")
rep('U3-⑤②-scope',
  "仅当该 (artistId, crawlRoundId) 无 running 相似轮或无 pending 页对时本次调用自然零写",
  "仅当该 (artistId, 该调用范围) 无 running 相似轮或无 pending 页对时本次调用自然零写")
rep('U4-clusterCount-paren',
  "（簇数，非成员数）（§2.3——**禁止对事件累加计数**",
  "（簇数，非成员数；§2.3——**禁止对事件累加计数**")
rep('U5-689-baseline',
  "首次无游标只取基线、不回放历史；",
  "首次无游标且无 `roundId` 只取基线、不回放历史；携 `roundId` 的首个实时完成按非基线消费（§2.6①）；")

const idx = out.lastIndexOf('M5_PLAN:')
const body = out.slice(0, idx - 2)
const bytes = Buffer.byteLength(body, 'utf8')
const lines = (body.match(/\r\n/g) || []).length
const sha = crypto.createHash('sha256').update(body, 'utf8').digest('hex')
fs.writeFileSync(PLAN, body + '\r\n' + `M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}\r\n`, 'utf8')
console.log(`M5_PLAN: PASS-READY bytes=${bytes} lines=${lines} sha256=${sha}`)
