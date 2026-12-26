import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-b12-833-' });

const accountPayload = (artistId, accountUid) => ({
  artistId,
  platform: 'p',
  accountUid,
});

function createArtist(db) {
  return Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
}

function writeManualBinding(db, artistId, platform, accountUid) {
  return Number(
    db.prepare(
      `INSERT INTO account (artist_id, platform, account_uid, display_name, binding_origin, status)
       VALUES (?, ?, ?, ?, 'manual', 'active')`,
    ).run(artistId, platform, accountUid, `${platform}:${accountUid}`).lastInsertRowid,
  );
}

function getItem(db, itemId) {
  return db.prepare('SELECT id, kind, subject_key, status FROM review_item WHERE id = ?').get(itemId);
}

function getDecision(db, decisionId) {
  const row = db.prepare('SELECT id, verdict, status, before FROM review_decision WHERE id = ?').get(decisionId);
  return row ? { ...row, before: row.before ? JSON.parse(row.before) : null } : null;
}

function listDecisions(db, itemId) {
  return db.prepare('SELECT id, verdict, status FROM review_decision WHERE item_id = ? ORDER BY id').all(itemId);
}

function listAccountsByPlatformUid(db, platform, accountUid) {
  return db.prepare('SELECT id, artist_id, platform, account_uid FROM account WHERE platform = ? AND account_uid = ? ORDER BY id')
    .all(platform, accountUid);
}

function listArtistAccounts(db, artistId) {
  return db.prepare('SELECT id, artist_id, platform, account_uid FROM account WHERE artist_id = ? ORDER BY id')
    .all(artistId);
}

function getAttribution(db, pid) {
  const row = db.prepare(
    'SELECT main_artist_id AS mainArtistId FROM work_attribution WHERE pid = ?',
  ).get(pid);
  return row ?? null;
}

async function itemOf(kind, subjectKey, evidence = []) {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = createArtist(db);
  const received = await srv.request('POST', '/api/review/items', { kind, subjectKey });
  assert.equal(received.status, 200);
  for (const entry of evidence) {
    const merged = await srv.request('POST', '/api/review/items', { kind, subjectKey, evidence: [entry] });
    assert.equal(merged.status, 200);
  }
  return { srv, db, artistId, itemId: received.body.item.id };
}

async function labelItemOf(subjectKey) {
  return itemOf('artist_label', subjectKey);
}

async function decide(f, verdict, payload) {
  return f.srv.request(
    'POST',
    `/api/review/items/${f.itemId}/decision`,
    verdict === 'other_note' ? { verdict, note: '待人工核对 P UID 与证据' } : { verdict, payload },
  );
}

function assertNoBinding(f, accountUid) {
  assert.equal(getItem(f.db, f.itemId).status, 'open');
  assert.deepEqual(listAccountsByPlatformUid(f.db, 'p', accountUid), []);
  const confirms = listDecisions(f.db, f.itemId)
    .filter((decision) => decision.verdict === 'confirm' && decision.status === 'applied');
  assert.deepEqual(confirms, [], '被拦的 confirm 不得记成 applied');
}

function assertBinding(f, accountUid) {
  assert.equal(getItem(f.db, f.itemId).status, 'resolved');
  assert.equal(listAccountsByPlatformUid(f.db, 'p', accountUid).length, 1);
}

async function addEvidence(f, subjectKey, entry) {
  const kind = getItem(f.db, f.itemId).kind;
  const merged = await f.srv.request('POST', '/api/review/items', { kind, subjectKey, evidence: [entry] });
  assert.equal(merged.status, 200);
}

test('833 无决策无证据直接 confirm 必须保持 open 且不写绑定', async () => {
  const f = await itemOf('account_ownership', 'u-p-833-direct');
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-direct-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-direct-833');
});

test('833 无关证据类型（participant_update 审计元数据）不得授权身份修正', async () => {
  const subjectKey = 'u-p-833-audit';
  const f = await itemOf('account_ownership', subjectKey);
  await addEvidence(f, subjectKey, { type: 'participant_update', marker: 'audit metadata only' });
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-audit-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-audit-833');
});

test('833 other_note 后首次 confirm 缺证据必须保持 open 且不写绑定', async () => {
  const f = await itemOf('account_ownership', 'u-p-833-first');
  assert.equal((await decide(f, 'other_note')).status, 200);
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-first-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-first-833');
});

test('833 other_note 后再次 confirm 缺证据仍必须保持 open 且不写绑定', async () => {
  const f = await itemOf('account_ownership', 'u-p-833-again');
  assert.equal((await decide(f, 'other_note')).status, 200);
  assert.equal((await decide(f, 'confirm', accountPayload(f.artistId, 'u-again-833'))).status, 400);
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-again-833'));
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assertNoBinding(f, 'u-again-833');
});

test('833 带明确证据的 confirm 正常写入并 resolved', async () => {
  const subjectKey = 'u-p-833-evidence';
  const f = await itemOf('account_ownership', subjectKey);
  await addEvidence(f, subjectKey, { type: 'source', sourceId: 'p:833-evidence', authorUid: 'u-evidence-833' });
  const result = await decide(f, 'confirm', accountPayload(f.artistId, 'u-evidence-833'));
  assert.equal(result.status, 200);
  assertBinding(f, 'u-evidence-833');
});

test('833 D 标签人工确认缺明确来源证据时保持 open', async () => {
  const f = await itemOf('account_ownership', 'u-d-833-label');
  await addEvidence(f, 'u-d-833-label', { type: 'source', sourceWorkId: 'unrelated' });
  const pending = await f.srv.request('POST', `/api/review/items/${f.itemId}/decision`, {
    verdict: 'other_note', note: 'D 标签待人工核对',
  });
  assert.equal(pending.status, 200);
  const denied = await f.srv.request('POST', `/api/review/items/${f.itemId}/decision`, {
    verdict: 'confirm', payload: accountPayload(f.artistId, 'u-833'),
  });
  assert.equal(denied.status, 400);
  assert.equal(denied.body.error, 'correction_evidence_required');
  assert.equal(getItem(f.db, f.itemId).status, 'open');

  await addEvidence(f, 'u-d-833-label', { type: 'source', sourceId: 'p:833', tag: '人工核对证据', authorUid: 'u-833' });
  const approved = await f.srv.request('POST', `/api/review/items/${f.itemId}/decision`, {
    verdict: 'confirm', payload: accountPayload(f.artistId, 'u-833'),
  });
  assert.equal(approved.status, 200);
  assert.equal(getItem(f.db, f.itemId).status, 'resolved');
});

test('833 artist_label 无明确证据且无自报字段时 confirm_artist 必须被拒', async () => {
  const subjectKey = 'u-d-833-label-reject';
  const f = await labelItemOf(subjectKey);
  const result = await decide(f, 'confirm', { action: 'confirm_artist', correctArtistId: f.artistId });
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'correction_evidence_required');
  assert.equal(getItem(f.db, f.itemId).status, 'open');
  assert.deepEqual(
    listDecisions(f.db, f.itemId).filter((decision) => decision.verdict === 'confirm' && decision.status === 'applied'),
    [],
  );
});

test('833 D 标签修正带明确证据后把旧 D 绑定改到正确画师', async () => {
  const tag = '833-evidence';
  const subjectKey = `u-d-${tag}`;
  const f = await labelItemOf(subjectKey);
  const oldArtist = createArtist(f.db);
  writeManualBinding(f.db, oldArtist, 'd', tag);
  await addEvidence(f, subjectKey, { type: 'source', sourceId: 'y:833', tag: '人工核对证据', authorUid: 'u-833' });
  const result = await decide(f, 'confirm', { action: 'confirm_artist', correctArtistId: f.artistId });
  assert.equal(result.status, 200);
  assert.equal(getItem(f.db, f.itemId).status, 'resolved');
  const rebound = listAccountsByPlatformUid(f.db, 'd', tag);
  assert.equal(rebound.length, 1);
  assert.equal(rebound[0].artist_id, f.artistId);
  assert.equal(listArtistAccounts(f.db, oldArtist).some((a) => a.account_uid === tag), false);
});

test('833 作品 PID 上的普通建关联不纳入人工修正证据闸', async () => {
  const subjectKey = '700833';
  const f = await labelItemOf(subjectKey);
  const result = await decide(f, 'confirm', { action: 'confirm_artist', correctArtistId: f.artistId });
  assert.equal(result.status, 200);
  assert.equal(getItem(f.db, f.itemId).status, 'resolved');
  assert.equal(getAttribution(f.db, Number(subjectKey))?.mainArtistId, f.artistId);
});

test('833 普通作品标签确认后撤销恢复确认前归属', async () => {
  const subjectKey = '700834';
  const pid = Number(subjectKey);
  const f = await labelItemOf(subjectKey);
  const confirmed = await decide(f, 'confirm', { action: 'confirm_artist', correctArtistId: f.artistId });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.decision.before.ownership.length, 1);
  assert.equal(getAttribution(f.db, pid).mainArtistId, f.artistId);

  const undo = await f.srv.request('POST', `/api/review/decisions/${confirmed.body.decision.id}/undo`);
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(getItem(f.db, f.itemId).status, 'open');
  assert.equal(getAttribution(f.db, pid), null);
});

test('833 D 标签确认撤销把旧绑定恢复并移除新绑定', async () => {
  const tag = '833-undo';
  const subjectKey = `u-d-${tag}`;
  const f = await labelItemOf(subjectKey);
  const oldArtist = createArtist(f.db);
  const originalAccountId = writeManualBinding(f.db, oldArtist, 'd', tag);
  await addEvidence(f, subjectKey, { type: 'source', sourceId: 'd:833-undo', tag: '人工核对证据', authorUid: tag });
  const confirmed = await decide(f, 'confirm', { action: 'confirm_artist', correctArtistId: f.artistId });
  assert.equal(confirmed.status, 200);
  assert.equal(getDecision(f.db, confirmed.body.decision.id).before.accounts.length, 1);
  assert.equal(listAccountsByPlatformUid(f.db, 'd', tag)[0].artist_id, f.artistId);

  const undo = await f.srv.request('POST', `/api/review/decisions/${confirmed.body.decision.id}/undo`);
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(getItem(f.db, f.itemId).status, 'open');
  assert.equal(getDecision(f.db, confirmed.body.decision.id).status, 'undone');
  const restored = listAccountsByPlatformUid(f.db, 'd', tag);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].id, originalAccountId);
  assert.equal(restored[0].artist_id, oldArtist);
  assert.equal(listArtistAccounts(f.db, f.artistId).some((account) => account.account_uid === tag), false);
});

test('833 D 标签撤销后两名画师的绑定集合回到确认前', async () => {
  const tag = '833-undo-count';
  const subjectKey = `u-d-${tag}`;
  const f = await labelItemOf(subjectKey);
  const oldArtist = createArtist(f.db);
  writeManualBinding(f.db, oldArtist, 'd', tag);
  const countOf = (artistId) => listArtistAccounts(f.db, artistId)
    .filter((account) => account.platform === 'd' && account.account_uid === tag).length;
  assert.deepEqual([countOf(oldArtist), countOf(f.artistId)], [1, 0], '确认前');
  await addEvidence(f, subjectKey, { type: 'source', sourceId: `d:${tag}`, tag: '人工核对证据', authorUid: tag });
  const confirmed = await decide(f, 'confirm', { action: 'confirm_artist', correctArtistId: f.artistId });
  assert.equal(confirmed.status, 200);
  assert.deepEqual([countOf(oldArtist), countOf(f.artistId)], [0, 1], '确认后绑定转移');

  const undo = await f.srv.request('POST', `/api/review/decisions/${confirmed.body.decision.id}/undo`);
  assert.equal(undo.status, 200);
  assert.deepEqual([countOf(oldArtist), countOf(f.artistId)], [1, 0], '撤销后绑定集合完整回到确认前');
});
