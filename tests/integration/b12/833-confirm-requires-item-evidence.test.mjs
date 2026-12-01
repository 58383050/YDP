import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, call, startServer } from '../attribution/_fixture.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';

const accountPayload = (artistId, accountUid) => ({
  artistId,
  platform: 'p',
  accountUid,
});

async function itemOf(t, kind, subjectKey, evidence = []) {
  const f = attributionServerFixture(t);
  const base = await startServer(t, f.routes);
  const artistId = registerArtist(f.identityRepo);
  const received = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind, subjectKey },
  });
  assert.equal(received.status, 200);
  for (const entry of evidence) {
    const merged = await call(base, '/api/review/items', {
      method: 'POST',
      body: { kind, subjectKey, evidence: [entry] },
    });
    assert.equal(merged.status, 200);
  }
  return { ...f, base, artistId, itemId: received.body.item.id };
}

async function labelItemOf(t, subjectKey) {
  const f = attributionServerFixture(t);
  const base = await startServer(t, f.routes);
  const artistId = registerArtist(f.identityRepo);
  const received = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'artist_label', subjectKey },
  });
  assert.equal(received.status, 200);
  return { ...f, base, artistId, itemId: received.body.item.id };
}

async function decide(f, verdict, payload) {
  return call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: verdict === 'other_note' ? { verdict, note: '待人工核对 P UID 与证据' } : { verdict, payload },
  });
}

function assertNoBinding(f, accountUid) {
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');
  assert.deepEqual(f.identityRepo.listAccountsByPlatformUid('p', accountUid), []);
  const confirms = f.attributionRepo.listDecisions(f.itemId)
    .filter((decision) => decision.verdict === 'confirm' && decision.status === 'applied');
  assert.deepEqual(confirms, [], '被拦的 confirm 不得记成 applied');
}

function assertBinding(f, accountUid) {
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'resolved');
  assert.equal(f.identityRepo.listAccountsByPlatformUid('p', accountUid).length, 1);
}

async function addEvidence(f, subjectKey, entry) {
  const merged = await call(f.base, '/api/review/items', {
    method: 'POST',
    body: { kind: f.attributionRepo.getItem(f.itemId).kind, subjectKey, evidence: [entry] },
  });
  assert.equal(merged.status, 200);
}

test('833 无决策无证据直接 confirm 必须保持 open 且不写绑定', async (t) => {
  const f = await itemOf(t, 'account_ownership', 'u-p-833-direct');
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-direct-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-direct-833');
});

test('833 无关证据类型（participant_update 审计元数据）不得授权身份修正', async (t) => {
  const subjectKey = 'u-p-833-audit';
  const f = await itemOf(t, 'account_ownership', subjectKey);
  await addEvidence(f, subjectKey, { type: 'participant_update', marker: 'audit metadata only' });
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-audit-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-audit-833');
});

test('833 other_note 后首次 confirm 缺证据必须保持 open 且不写绑定', async (t) => {
  const f = await itemOf(t, 'account_ownership', 'u-p-833-first');
  assert.equal((await decide(f, 'other_note')).status, 200);
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-first-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-first-833');
});

test('833 other_note 后再次 confirm 缺证据仍必须保持 open 且不写绑定', async (t) => {
  const f = await itemOf(t, 'account_ownership', 'u-p-833-again');
  assert.equal((await decide(f, 'other_note')).status, 200);
  assert.equal((await decide(f, 'confirm', accountPayload(f.artistId, 'u-again-833'))).status, 400);
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-again-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-again-833');
});

test('833 带明确证据的 confirm 正常写入并 resolved', async (t) => {
  const subjectKey = 'u-p-833-evidence';
  const f = await itemOf(t, 'account_ownership', subjectKey);
  await addEvidence(f, subjectKey, { type: 'source', sourceId: 'p:833-evidence', authorUid: 'u-evidence-833' });
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-evidence-833'));
  assert.equal(result.status, 200);
  assertBinding(f, 'u-evidence-833');
});

test('833 D 标签人工确认缺明确来源证据时保持 open', async (t) => {
  const f = await itemOf(t, 'account_ownership', 'u-d-833-label');
  await addEvidence(f, 'u-d-833-label', { type: 'source', sourceWorkId: 'unrelated' });
  const pending = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'D 标签待人工核对' },
  });
  assert.equal(pending.status, 200);
  const denied = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: {
      verdict: 'confirm',
      payload: accountPayload(f.artistId, 'u-833'),
    },
  });
  assert.equal(denied.status, 400);
  assert.equal(denied.body.error, 'correction_evidence_required');
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');

  await addEvidence(f, 'u-d-833-label', { type: 'source', sourceId: 'p:833', tag: '人工核对证据', authorUid: 'u-833' });
  const approved = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: {
      verdict: 'confirm',
      payload: accountPayload(f.artistId, 'u-833'),
    },
  });
  assert.equal(approved.status, 200);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'resolved');
});

test('833 artist_label 无明确证据且无自报字段时 confirm_artist 必须被拒', async (t) => {
  const subjectKey = 'u-d-833-label';
  const f = await labelItemOf(t, subjectKey);
  const result = await decide(f, 'confirm', {
    action: 'confirm_artist',
    correctArtistId: f.artistId,
  });
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');
  assert.deepEqual(
    f.attributionRepo.listDecisions(f.itemId)
      .filter((decision) => decision.verdict === 'confirm' && decision.status === 'applied'),
    [],
  );
});

test('833 D 标签修正带明确证据后把旧 D 绑定改到正确画师', async (t) => {
  const tag = '833-evidence';
  const subjectKey = `u-d-${tag}`;
  const f = await labelItemOf(t, subjectKey);
  const oldArtist = registerArtist(f.identityRepo);
  writeBinding(f.identityRepo, { artistId: oldArtist, platform: 'd', accountUid: tag, origin: 'manual' });
  await addEvidence(f, subjectKey, { type: 'source', sourceId: 'y:833', tag: '人工核对证据', authorUid: 'u-833' });
  const result = await decide(f, 'confirm', {
    action: 'confirm_artist',
    correctArtistId: f.artistId,
  });
  assert.equal(result.status, 200);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'resolved');
  const rebound = f.identityRepo.listAccountsByPlatformUid('d', tag);
  assert.equal(rebound.length, 1);
  assert.equal(rebound[0].artist_id, f.artistId);
  assert.equal(f.identityRepo.listAccounts(oldArtist).some((a) => a.account_uid === tag), false);
});

test('833 作品 PID 上的普通建关联不纳入人工修正证据闸', async (t) => {
  const subjectKey = '700833';
  const f = await labelItemOf(t, subjectKey);
  const result = await decide(f, 'confirm', {
    action: 'confirm_artist',
    correctArtistId: f.artistId,
  });
  assert.equal(result.status, 200);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'resolved');
  assert.equal(f.attributionRepo.getAttribution(Number(subjectKey))?.mainArtistId, f.artistId);
});

test('833 普通作品标签确认后撤销恢复确认前归属', async (t) => {
  const subjectKey = '700834';
  const pid = Number(subjectKey);
  const f = await labelItemOf(t, subjectKey);
  const confirmed = await decide(f, 'confirm', {
    action: 'confirm_artist',
    correctArtistId: f.artistId,
  });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.decision.before.ownership.length, 1);
  assert.equal(f.attributionRepo.getAttribution(pid).mainArtistId, f.artistId);

  const undo = await call(f.base, `/api/review/decisions/${confirmed.body.decision.id}/undo`, {
    method: 'POST',
  });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');
  assert.equal(f.attributionRepo.getAttribution(pid), null);
});

test('833 D 标签确认撤销把旧绑定恢复并移除新绑定', async (t) => {
  const tag = '833-undo';
  const subjectKey = `u-d-${tag}`;
  const f = await labelItemOf(t, subjectKey);
  const oldArtist = registerArtist(f.identityRepo);
  writeBinding(f.identityRepo, { artistId: oldArtist, platform: 'd', accountUid: tag, origin: 'manual' });
  await addEvidence(f, subjectKey, { type: 'source', sourceId: 'd:833-undo', tag: '人工核对证据', authorUid: tag });
  const confirmed = await decide(f, 'confirm', {
    action: 'confirm_artist',
    correctArtistId: f.artistId,
  });
  assert.equal(confirmed.status, 200);
  assert.equal(f.attributionRepo.getDecision(confirmed.body.decision.id).before.accounts.length, 1);
  assert.equal(f.identityRepo.listAccountsByPlatformUid('d', tag)[0].artist_id, f.artistId);

  const undo = await call(f.base, `/api/review/decisions/${confirmed.body.decision.id}/undo`, {
    method: 'POST',
  });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');
  assert.equal(f.attributionRepo.getDecision(confirmed.body.decision.id).status, 'undone');
  const restored = f.identityRepo.listAccountsByPlatformUid('d', tag);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].id, 1);
  assert.equal(restored[0].artist_id, oldArtist);
  assert.equal(f.identityRepo.listAccounts(f.artistId).some((account) => account.account_uid === tag), false);
});

test('833 D 标签撤销后两名画师的绑定集合回到确认前', async (t) => {
  const tag = '833-undo-count';
  const subjectKey = `u-d-${tag}`;
  const f = await labelItemOf(t, subjectKey);
  const oldArtist = registerArtist(f.identityRepo);
  writeBinding(f.identityRepo, { artistId: oldArtist, platform: 'd', accountUid: tag, origin: 'manual' });
  const countOf = (artistId) => f.identityRepo.listAccounts(artistId)
    .filter((account) => account.platform === 'd' && account.account_uid === tag).length;
  assert.deepEqual([countOf(oldArtist), countOf(f.artistId)], [1, 0], '确认前');
  await addEvidence(f, subjectKey, { type: 'source', sourceId: `d:${tag}`, tag: '人工核对证据', authorUid: tag });
  const confirmed = await decide(f, 'confirm', { action: 'confirm_artist', correctArtistId: f.artistId });
  assert.equal(confirmed.status, 200);
  assert.deepEqual([countOf(oldArtist), countOf(f.artistId)], [0, 1], '确认后绑定转移');

  const undo = await call(f.base, `/api/review/decisions/${confirmed.body.decision.id}/undo`, {
    method: 'POST',
  });
  assert.equal(undo.status, 200);
  assert.deepEqual([countOf(oldArtist), countOf(f.artistId)], [1, 0], '撤销后绑定集合完整回到确认前');
});

