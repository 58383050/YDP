import fs from 'node:fs';
import crypto from 'node:crypto';

const before = fs.readFileSync('artifacts/B05/m5/r9-before.md', 'utf8');
let text = fs.readFileSync('artifacts/B05/m5-plan.md', 'utf8');
const crlf = (s) => s.replace(/\r?\n/g, '\r\n');

const inverseEdits = [
  [
    `//   并簇随演进收敛——A×B 后再 B×C 收敛为 A/B/C 一个完整簇，不停留在首个版本）。**事件触发唯一口径＝live 投影集合相对上一次已发投影是否变化**：
//   每次 runPending 读同一 \`SIM/REPO:listLiveClusters({roundId})\`，与本轮上一次已发 \`similarity-group\` 的 live 投影签名比较（首次基线＝\`similarity-started\` 的零投影），变化才发一次 similarity-group
//   （该投影签名只是通知去重的派生比较值，不落库、不写 017、不参与完成/发布判定；物化簇只负责持久化，不参与触发）；载荷 clusterId＝本次演进中新增或合并产生的新簇身份——
//   A/B 与 C/D 经 B×C 合并 → 新合并簇 id（旧簇身份被整体替换不再存在）；clusterCount＝本次演进后**实时进度投影**
//   的簇集合大小（唯一进度源＝\`SIM/REPO:listLiveClusters({roundId})\`，与 GET running 同一读面；不读物化簇、不累加事件计数，F-12）；事件 id 可在本轮当前
//   簇集合中解析；GM-301 逐组实时更新、按真实簇事件；消费动作＝§2.6「逐组实时更新」A01 状态条目），
//   随后真实让出事件循环（§2.5）。**零 pending 也先投影（F-06）**：每次 runPending 在页对事实重读后
//   无条件执行同一「buildClusters→整体替换本轮 similarity_cluster（物化只负责持久化）＋按 listLiveClusters
//   重算本次 live 投影→与上一次已发投影签名比较→变化即发 similarity-group」，
//   不等逐对触发；因此 admission 已落账的 match 在 running 期即有真实组数（clusterCount 由同一 listLiveClusters
//   现集合重算，物化簇不参与触发也不参与进度口径）；完成时仍调用同一构簇函数，不另设计数权威；零 pending 不跳过本步。`,
    `//   并簇随演进收敛——A×B 后再 B×C 收敛为 A/B/C 一个完整簇，不停留在首个版本），簇集合与
//   落账前不同才发一次 similarity-group（载荷 clusterId＝本次演进中新增或合并产生的新簇身份——
//   A/B 与 C/D 经 B×C 合并 → 新合并簇 id（旧簇身份被整体替换不再存在）；clusterCount＝本次演进后**实时进度投影**
//   的簇集合大小（唯一进度源＝\`SIM/REPO:listLiveClusters({roundId})\`，与 GET running 同一读面；不读物化簇、不累加事件计数，F-12）；事件 id 可在本轮当前
//   簇集合中解析；GM-301 逐组实时更新、按真实簇事件；消费动作＝§2.6「逐组实时更新」A01 状态条目），
//   随后真实让出事件循环（§2.5）。**零 pending 也先投影（F-06）**：每次 runPending 在页对事实重读后
//   无条件执行同一「buildClusters→整体替换本轮 similarity_cluster→簇集合变化即发 similarity-group」，
//   不等逐对触发；因此 admission 已落账的 match 在 running 期即有真实组数（clusterCount 由同一 listLiveClusters
//   现集合重算），物化簇只服务持久化与完成、不参与进度口径；完成时仍调用同一构簇函数，不另设计数权威；零 pending 不跳过本步。`,
  ],
  [
    '允许逐对推进（写配对、物化簇、live 投影相对上一次已发投影变化时发 similarity-group（消费动作＝§2.6））',
    '允许逐对推进（写配对、物化簇、簇集合变化时发 similarity-group（消费动作＝§2.6））',
  ],
  [
    '每次 live 投影相对上一次已发投影变化即发 group 信号（消费动作＝§2.6）',
    '每簇演进落账即发 group 信号（消费动作＝§2.6）',
  ],
  [
    '每次 live 投影相对上一次已发投影变化恰发一条 `similarity-group`',
    '每簇演进落账恰发一条 `similarity-group`',
  ],
  [
    '写配对、物化簇、live 投影相对上一次已发投影变化时发 similarity-group（消费动作＝§2.6；合法逐对进展不被吞）',
    '写配对、物化簇、簇集合变化时发 similarity-group（消费动作＝§2.6；合法逐对进展不被吞）',
  ],
  [
    'group 按 live 投影相对上一次已发投影变化发出（消费动作＝§2.6）',
    'group 按真实簇事件发出（消费动作＝§2.6）',
  ],
  [
    '两者均判 true（recovery_d=true／derivation_d=true／same=true；不再出现「恢复只认 (a)」的第二判据）',
    '两者均判 true（不再出现「恢复只认 (a)」的第二判据）',
  ],
  [
    'WaterfallPage 卸载后 session 仍消费完成事件 → mounted=false、cursorAdvanced=1、replay=0（notify 恰 1 次、游标推进、无页面 refresh；重新进入不重放）',
    'WaterfallPage 卸载后 session 仍消费完成事件 → notify 恰 1 次、游标推进、无页面 refresh；重新进入不重放',
  ],
  [
    'writeSimilarityCursor(storage, artistId, completedSeq) -> void   // 只增不减；写方只有 similarity-session.js（similarity-model.js 仅提供纯读写函数，不持写权）',
    'writeSimilarityCursor(storage, artistId, completedSeq) -> void   // 只增不减；写方只有 WaterfallPage',
  ],
];

for (const [rawNewText, rawOldText] of inverseEdits) {
  const newText = crlf(rawNewText);
  const oldText = crlf(rawOldText);
  const hits = text.split(newText).length - 1;
  if (hits !== 1) throw new Error(`inverse expected exactly 1 hit, got ${hits}: ${newText.slice(0, 48)}`);
  text = text.replace(newText, oldText);
}

const newRecovery = '| `src/server/crawl/gates.js`（恢复入口） | `recoverPartialRelease()`＝入口 4：启动时对全部未关轮的待发布集合（candidate ∪ gate_pending，`listWorksByState`/`pendingSet` 同一查询）按 (round_id, artist_id) 分组，**逐组调用同一 `partialReleaseEligible({roundId,artistId})`（不传 `failureSite` ⇒ (c) 恒假；持久分支＝`:566` 的完整析取 (a)∨(d)——R1 任务全 done 或 R7 关联重扫扫描已取尽且未完成集合逐件必要页对终态、至少一对在判定时点现态仍为确定性失败；R2 部分发布事实不参与资格（F17-02）；R3 失败例外只由入口 1 求值、恢复判假（恢复不携 failureSite），R4 纯扫描中断（含 R3 判假组）→零迁移零发布）**，为真才执行同一画师域两步（资格与可发布行同一函数一次求值，F16-01）；覆盖「候选转 gate_pending 后、轮 settling 前」「done 后、advance 前」两类经 R1／R7 愈合的中断；「已 partial_released 但任务未终态」的组不由恢复放行（F17-02）——由 P1 重试链再执行、再失败时重入 live 入口 1 愈合，**不愈合扫描未完成**；复用同一推进内核，非定时器、非映射缓存，不改 closeIfIdle 计数。 |';
const oldRecovery = '| `src/server/crawl/gates.js`（恢复入口） | `recoverPartialRelease()`＝入口 4：启动时对全部未关轮的待发布集合（candidate ∪ gate_pending，`listWorksByState`/`pendingSet` 同一查询）按 (round_id, artist_id) 分组，**逐组调用同一 `partialReleaseEligible({roundId,artistId})`（不传 `failureSite` ⇒ (c) 恒假；持久分支＝§2.4.1-b 推导账——只有 R1 任务全 done→资格真；R2 部分发布事实不参与资格（F17-02）；R3 失败例外只由入口 1 求值、恢复判假（恢复不携 failureSite），R4 纯扫描中断（含 R3 判假组）→零迁移零发布）**，为真才执行同一画师域两步（资格与可发布行同一函数一次求值，F16-01）；覆盖「候选转 gate_pending 后、轮 settling 前」「done 后、advance 前」两类经 R1 愈合的中断；「已 partial_released 但任务未终态」的组不由恢复放行（F17-02）——由 P1 重试链再执行、再失败时重入 live 入口 1 愈合，**不愈合扫描未完成**；复用同一推进内核，非定时器、非映射缓存，不改 closeIfIdle 计数。 |';
const newRecoveryFixed = newRecovery
  .replace('持久分支＝`:566` 的完整析取 (a)∨(d)——', '持久分支＝`:568` 的完整析取 `(a)∨(c)∨(d)` 在恢复侧的取值 `(a)∨(d)`——')
  .replace('两类经 R1 愈合的中断', '两类经 R1／R7 愈合的中断');
if (newRecoveryFixed === newRecovery) throw new Error('recovery fragment update missing');
if (text.split(newRecoveryFixed).length - 1 !== 1) throw new Error('recovery line inverse hit mismatch');
text = text.replace(newRecoveryFixed, oldRecovery);

const newProjectionRow = '| 684-投影 | `tests/integration/similarity/round.test.js::\'684 运行中组数非零\'`（F-06，真实 admission→executor→runner）：running 轮（未 settle）中 admission 的 `similarity(ref)` 落 O×N=match 后 executor 发 `pair-completed({artistId})` → 唯一订阅的 `runPending` 在零 pending 下仍执行 `buildClusters→整体替换（物化，N 未 settle 故物化簇仍只有 O）`，同时按同一 `listLiveClusters` 重算 live 投影（O/N）并相对上一次已发投影变化发一次 `similarity-group`；断言 `materialized=1 live=2 groupEvents=1 a01=2`（物化 1 个、live 2 个、事件恰 1 次、A01 读到 O/N 两成员）；A01 状态条目在 running 期读到的簇成员含 O/N 两页（live 投影 listLiveClusters），不是物化簇的仅 O；完成时 `completeRound` 复用同一 buildClusters 结果、组数一致；不另设计数表/第二投影函数（事件 `clusterCount` 与同一次 `listLiveClusters` 集合大小逐一相等） |';
const oldProjectionRow = '| 684-投影 | `tests/integration/similarity/round.test.js::\'684 运行中组数非零\'`（F-06，真实 admission→executor→runner）：running 轮（未 settle）中 admission 的 `similarity(ref)` 落 O×N=match 后 executor 发 `pair-completed({artistId})` → 唯一订阅的 `runPending` 在零 pending 下仍执行 buildClusters→整体替换→簇集合变化发 `similarity-group`（`clusterCount=1`）；A01 状态条目在 running 期读到的簇成员含 O/N 两页（live 投影 listLiveClusters），不是物化簇的仅 O（F06）；完成时 `completeRound` 复用同一 buildClusters 结果、组数一致；不另设计数表/第二投影函数（事件 clusterCount 与当轮簇集合大小逐一相等） |';
if (text.split(newProjectionRow).length - 1 !== 1) throw new Error('projection row inverse hit mismatch');
text = text.replace(newProjectionRow, oldProjectionRow);

const lastNew = 'M5_PLAN: PASS-READY bytes=313031 lines=947 sha256=ed321ce8bfee9e506abc52c8f9ec85280818003a18265352a3c6963237b4712c';
const lastOld = 'M5_PLAN: PASS-READY bytes=311732 lines=945 sha256=f053ff2a0163703641153658ee6bde6fb3f7542c00d60a874d0cda2ceaece83f';
if (text.split(lastNew).length - 1 !== 1) throw new Error('last line inverse hit mismatch');
text = text.replace(lastNew, lastOld);

const match = text === before;
console.log(`R9_REVERSE match=${match} reconstructed=${crypto.createHash('sha256').update(text, 'utf8').digest('hex')} before=${crypto.createHash('sha256').update(before, 'utf8').digest('hex')}`);
fs.writeFileSync('artifacts/B05/m5/r9-reconstructed.md', text, 'utf8');
if (!match) {
  process.exit(1);
}
