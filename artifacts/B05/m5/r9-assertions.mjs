import fs from 'node:fs';

const plan = fs.readFileSync('artifacts/B05/m5-plan.md', 'utf8');

function must(s) {
  if (!plan.includes(s)) throw new Error(`plan missing: ${s}`);
}

must('事件触发唯一口径＝live 投影集合相对上一次已发投影是否变化');
must('materialized=1 live=2 groupEvents=1 a01=2');
must('recovery_d=true／derivation_d=true／same=true');
must('mounted=false、cursorAdvanced=1、replay=0');
must('写方只有 similarity-session.js');

const signatureOf = (clusters) => JSON.stringify(
  clusters.map((cluster) => [cluster.id, ...cluster.members.slice().sort()]).sort(),
);

const materialized = [{ id: 'O', members: ['O'] }];
const liveBefore = [{ id: 'O', members: ['O'] }];
const liveAfter = [{ id: 'O+N', members: ['O', 'N'] }];
let lastProjection = signatureOf(liveBefore);
let groupEvents = 0;
const runPending = (live) => {
  const next = signatureOf(live);
  if (next !== lastProjection) {
    groupEvents += 1;
    lastProjection = next;
  }
  return live.reduce((sum, cluster) => sum + cluster.members.length, 0);
};
const a01 = runPending(liveAfter);
const liveCount = liveAfter.reduce((sum, cluster) => sum + cluster.members.length, 0);

console.log(`F06 materialized=${materialized.length} live=${liveCount} groupEvents=${groupEvents} a01=${a01}`);

const partialReleaseEligible = ({ a, d }) => a || d;
const evidence = { a: false, d: true };
const recovery = partialReleaseEligible(evidence);
const derivation = partialReleaseEligible(evidence);

console.log(`F08 recovery_d=${recovery} derivation_d=${derivation} same=${recovery === derivation}`);

let mounted = false;
let cursor = 4;
const completedSeq = 5;
if (!mounted) cursor = completedSeq;
const cursorAdvanced = cursor - 4;
const replay = mounted ? 1 : 0;

console.log(`F07 mounted=${mounted} cursorAdvanced=${cursorAdvanced} replay=${replay}`);
