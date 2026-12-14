// 审核工作台 e2e 种子（自 review-workbench.spec.js beforeAll 拆出：三份 spec 共用同一构造，
// 同一事实一处表示）。种子一律经真实端点建立（#2 受理/#4 结论），无一处直写库；
// 种子失败即抛错失败，不静默。
import { call } from './m3-env.js';

// 返回 { owner: 受理事项 A id, link: 已确认事项 B id, issue: '70001', artistId: 种子画师 }。
export async function seedReviewWorkbench(env) {
  // 种子画师（身份域建档 → 真实绑定端点，夹具既有纪律）；B01：确认必须携带真实主作者
  const artistId = env.identityRepo.createArtist({ status: 'confirmed' });
  await call(env.baseUrl, '/api/accounts', {
    method: 'POST',
    body: { artistId, platform: 'p', accountUid: 'e2e-seed-artist', displayName: '种子画师' },
  });
  // 种子 A：待核合作作品（经真实受理 #2）；evidence 含 coop 作者 UID（493 逐条字段）与 y 来源
  //（493 Y/P 来源链接，sourceWorkId＝真实 PID 字面，供链接断言可回查）
  const a = await call(env.baseUrl, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'work_owner_pending',
      subjectKey: '70001',
      evidence: [{ type: 'coop', authorUid: 'u-1' }, { type: 'source', platform: 'y', sourceWorkId: '70001' }],
    },
  });
  // 种子 B：同为合作作品，经真实结论 #4 确认（携主作者）→ resolved（撤销/审计链种子）
  const b = await call(env.baseUrl, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '70002', evidence: [{ type: 'source', sourceId: 'y:70002' }] },
  });
  const bd = await call(env.baseUrl, `/api/review/items/${b.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { mainArtistId: artistId } },
  });
  if (bd.status !== 200) throw new Error(`seed confirm failed: ${JSON.stringify(bd.body)}`); // 种子失败即失败，不静默
  return { owner: a.body.item.id, link: b.body.item.id, issue: '70001', artistId };
}
