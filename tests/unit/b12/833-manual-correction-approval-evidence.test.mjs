import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, call, startServer } from '../../integration/attribution/_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

async function openCorrection(t, kind, subject) {
  const f = attributionServerFixture(t);
  const base = await startServer(t, f.routes);
  const artist = registerArtist(f.identityRepo);
  const received = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind,
      subjectKey: subject,
    },
  });
  assert.equal(received.status, 200);
  return { ...f, base, artist, itemId: received.body.item.id, subject };
}

test('833 P UID 修正须人工批准并带明确证据，事前不写绑定', async (t) => {
  const f = await openCorrection(t, 'account_ownership', 'u-p-833');
  const before = f.identityRepo.listAllAccounts();
  const missingApproval = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: '待人工核对 P UID 与证据后批准' },
  });
  assert.equal(missingApproval.status, 200);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');
  const denied = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: {
      verdict: 'confirm',
      payload: { artistId: f.artist, platform: 'p', accountUid: 'u-833' },
    },
  });
  assert.equal(denied.status, 400);
  assert.equal(denied.body.error, 'correction_evidence_required');
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');
  assert.deepEqual(f.identityRepo.listAllAccounts(), before, '无证据的确认不产生任何绑定');
  assert.deepEqual(
    f.attributionRepo.listDecisions(f.itemId)
      .filter((decision) => decision.verdict === 'confirm' && decision.status === 'applied'),
    [],
  );

  await call(f.base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'account_ownership',
      subjectKey: 'u-p-833',
      evidence: [{ sourceId: 'p:833', tag: '人工核对证据', authorUid: 'u-833' }],
    },
  });
  const approved = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: {
      verdict: 'confirm',
      payload: {
        artistId: f.artist,
        platform: 'p',
        accountUid: 'u-833',
      },
    },
  });
  assert.equal(approved.status, 200);
  assert.equal(f.identityRepo.listAllAccounts().some((a) => a.account_uid === 'u-833'), true);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'resolved');
});

test('833 D 标签修正须人工批准并带明确证据，事前只保留待核', async (t) => {
  const subject = 'u-d-833-label';
  const tag = '833-label';
  const f = await openCorrection(t, 'artist_label', subject);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');
  const pending = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'D 标签待核，尚无人工批准证据' },
  });
  assert.equal(pending.status, 200);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');

  const denied = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: {
      verdict: 'confirm',
      payload: { action: 'confirm_artist', correctArtistId: f.artist },
    },
  });
  assert.equal(denied.status, 400);
  assert.equal(denied.body.error, 'correction_evidence_required');
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'open');

  await call(f.base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'artist_label',
      subjectKey: subject,
      evidence: [{ type: 'source', sourceId: `d:${tag}`, authorUid: tag, tag: '人工核对证据' }],
    },
  });
  const approved = await call(f.base, `/api/review/items/${f.itemId}/decision`, {
    method: 'POST',
    body: {
      verdict: 'confirm',
      payload: { action: 'confirm_artist', correctArtistId: f.artist },
    },
  });
  assert.equal(approved.status, 200);
  assert.equal(f.attributionRepo.getItem(f.itemId).status, 'resolved');
  const bound = f.identityRepo.listAccountsByPlatformUid('d', tag);
  assert.equal(bound.length, 1);
  assert.equal(bound[0].artist_id, f.artist);
});
