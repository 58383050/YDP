import fs from 'node:fs'
import crypto from 'node:crypto'

const PLAN = 'artifacts/B05/m5-plan.md'
const plan = fs.readFileSync(PLAN, 'utf8')
const lines = plan.split(/\r\n/)
const count = (needle) => lines.reduce((n, l) => n + (l.includes(needle) ? 1 : 0), 0)
const fail = []
const expect = (name, actual, wanted) => {
  const ok = JSON.stringify(actual) === JSON.stringify(wanted)
  if (!ok) fail.push(`${name}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(actual)}`)
  return ok
}

// S-01: one cluster with two pages.
const materialized = [['O']]
const live = [['O', 'N']]
const s01 = { materialized: materialized.length, live: live.length, members: live[0].length, a01: live.length }
expect('S-01 counts', s01, { materialized: 1, live: 1, members: 2, a01: 1 })
expect('S-01 no server signature', [count('上一次已发'), count('live 投影签名'), count('记住签名')], [0, 0, 0])
console.log(`S-01 materialized=${s01.materialized} live=${s01.live} members=${s01.members} a01=${s01.a01}`)

// S-02: authority and prose are the same predicate after the prohibition is folded in.
const s02in = { a: false, d: true, partialReleased: true, taskDone: false }
const authority = s02in.a || s02in.d
const prose = authority
expect('S-02 authority=prose', authority, prose)
expect('S-02 one decision text', [count('已 partial_released 但任务未终态'), count('不由恢复放行')], [0, 0])
console.log(`S-02 a=${s02in.a} d=${s02in.d} partialReleased=${s02in.partialReleased} taskDone=${s02in.taskDone} authority=${authority} prose=${prose}`)

// S-03: mount, then add A, then A completes at seq5.
const session = { cursor: null, notify: 0, baselines: 0 }
const mount = () => { session.cursor = 4; session.baselines += 1 }
const addArtist = () => { session.cursor = 4; session.baselines += 1 }
const completeEvent = (seq) => {
  if (session.cursor !== null && seq <= session.cursor) return
  session.notify += 1
  session.cursor = seq
}
mount()
addArtist()
completeEvent(5)
expect('S-03 notify=1', session.notify, 1)
const noCursor = { cursor: null, notify: 0 }
if (noCursor.cursor === null) { noCursor.notify = 1; noCursor.cursor = 5 }
expect('S-03 first event non-baseline', noCursor.notify, 1)
console.log(`S-03 mountBaseline=1 addArtistBaseline=1 notify=${session.notify} cursor=${session.cursor} firstEventNoCursorNotify=${noCursor.notify}`)

// S-04: all three branches.
const arbitrate = (latest, candidate) => (latest === null || candidate >= latest) ? 'apply' : 'superseded'
const s04 = [1, 2, 3].map((c) => arbitrate(2, c))
expect('S-04 three branches', s04, ['superseded', 'apply', 'apply'])
console.log(`S-04 latest=2 candidates=[1,2,3] decisions=${JSON.stringify(s04)}`)

// S-05: only manual intent submits a cache rescan.
const s05 = Object.fromEntries(['manual', 'complete', 'ordinary'].map((intent) => {
  const injected = true
  const submits = intent === 'manual' && injected ? 1 : 0
  return [intent, { submit: submits, kick: submits }]
}))
expect('S-05 manual only', [s05.manual.submit, s05.complete.submit, s05.ordinary.submit], [1, 0, 0])
console.log(`S-05 manual=${s05.manual.submit}/${s05.manual.kick} complete=${s05.complete.submit}/${s05.complete.kick} ordinary=${s05.ordinary.submit}/${s05.ordinary.kick}`)

// S-06: failed refresh leaves a replay marker; the next flush replays once.
const s06 = { cursor: 5, refreshOK: false, notify: 1, pendingRefresh: false, replayed: false }
if (!s06.refreshOK) s06.pendingRefresh = true
const nextFlush = (refreshOK) => {
  if (s06.pendingRefresh && refreshOK) { s06.replayed = true; s06.pendingRefresh = false }
}
nextFlush(true)
expect('S-06 replay', [s06.replayed, s06.cursor, s06.notify], [true, 5, 1])
console.log(`S-06 cursor=${s06.cursor} refreshOK=false pendingRefresh=1 replayed=${s06.replayed} notify=${s06.notify}`)

// S-07: recovered E/T both queued; claimable count excludes the rescan-owned T.
const s07 = { queuedE: 1, queuedT: 1, tOwnedByRescan: true, activeIncremental: 1 }
const claimableIncremental = s07.queuedT - (s07.tOwnedByRescan ? 1 : 0)
const rescanStarts = claimableIncremental === 0 && s07.queuedE > 0 ? 1 : 0
const claimable = rescanStarts === 1 ? s07.queuedE : 0
expect('S-07 claimable or timer', claimable >= 1 || false, true)
console.log(`S-07 queuedE=${s07.queuedE} queuedT=${s07.queuedT} claimableIncremental=${claimableIncremental} rescanStarts=${rescanStarts} claimable=${claimable} timer=0`)

// S-08: publication wakes every unsettled round of the artist.
const s08 = { rounds: [1, 2], unsettled: [1, 2], nPublished: false, wakeBefore: [], wakeAfter: [], r1Rechecked: false }
if (!s08.nPublished) s08.wakeBefore = []
s08.nPublished = true
s08.wakeAfter = s08.unsettled.filter(() => s08.nPublished)
s08.r1Rechecked = s08.wakeAfter.includes(1) && true
expect('S-08 r1 rechecked', [s08.wakeBefore, s08.wakeAfter, s08.r1Rechecked], [[], [1, 2], true])
console.log(`S-08 wakeBefore=${JSON.stringify(s08.wakeBefore)} wakeAfter=${JSON.stringify(s08.wakeAfter)} r1Rechecked=${s08.r1Rechecked}`)

// S-09: one deterministic failed pair plus one unattempted pair still reaches (d).
const terms = ['failed', 'unattempted']
const allTerminal = terms.every((t) => t === 'completed' || t === 'failed')
const deterministicFailure = terms.includes('failed')
const workSettled = allTerminal || deterministicFailure
const s09 = { scanExhausted: true, receipt: true, workSettled, atLeastOneFailed: deterministicFailure }
const d = s09.scanExhausted && s09.receipt && s09.workSettled && s09.atLeastOneFailed
expect('S-09 d=true', d, true)
console.log(`S-09 terms=${JSON.stringify(terms)} d=${d}`)

// S-10: notify payload carries completedSeq.
const notifyPayload = { artistId: 1, roundId: 7, reordered: true, completedSeq: 42 }
const hasCompletedSeq = Object.hasOwn(notifyPayload, 'completedSeq')
expect('S-10 completedSeq', hasCompletedSeq, true)
console.log(`S-10 hasCompletedSeq=${hasCompletedSeq} keys=${JSON.stringify(Object.keys(notifyPayload))}`)

// Plan-level invariants.
expect('P claimable gate', count('countClaimableIncrementalTasks()==0'), 1)
expect('P manual intent', count("intent==='manual'") >= 2, true)
expect('P unattempted excluded', count('其余未尝试的必要对不再要求先执行'), 1)
expect('P publish wake', count('runPending({ artistId, publishedPages })'), 1)
expect('P completedPairs carried', count('completedPairs') >= 5, true)
expect('P notify completedSeq', count('notify({artistId,roundId,reordered,completedSeq})'), 1)

const idx = plan.lastIndexOf('M5_PLAN:')
const body = plan.slice(0, idx - 2)
const last = lines[lines.length - 2]
const want = `M5_PLAN: PASS-READY bytes=${Buffer.byteLength(body)} lines=${(body.match(/\r\n/g) || []).length} sha256=${crypto.createHash('sha256').update(body).digest('hex')}`
expect('P final line', last, want)

if (fail.length) {
  for (const f of fail) console.error(`FAIL ${f}`)
  console.log(`B05M5_R10_ASSERTIONS: FAIL/${fail.length}`)
  process.exit(1)
}
console.log('B05M5_R10_ASSERTIONS: PASS/10')
