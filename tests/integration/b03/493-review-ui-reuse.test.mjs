// 493（G-CAND-514）：原有合作/图源错误人工审核界面直接复用现行审核契约——
// 备注保存、备注撤销（含失败如实 409）、结论保存与结论撤销均经同一组服务端端点闭合（零源码文本扫描）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, call, registerArtist } from '../attribution/_fixture.js';

test('493 审核备注与结论撤销共用现行服务端端点契约，失败原因如实返回', async (t) => {
  const srv = await startApp(t);
  const artist = registerArtist(srv.openDb());

  const received = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '59301', evidence: [{ type: 'source', sourceId: 'y:59301' }] },
  });
  assert.equal(received.status, 200);
  const itemId = received.body.item.id;

  // 备注保存与撤销
  const saved = await call(srv, `/api/review/items/${itemId}`, { method: 'PATCH', body: { note: '核对说明' } });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.changed, true);

  const listAfterNote = await call(srv, '/api/review/items?kind=work_owner_pending&subject=59301');
  assert.equal(listAfterNote.status, 200);
  assert.equal(listAfterNote.body.items[0].item.note, '核对说明');

  const noteUndone = await call(srv, `/api/review/items/${itemId}/note-undo`, { method: 'POST' });
  assert.equal(noteUndone.status, 200);
  assert.equal(noteUndone.body.restored, true);

  const noteUndoAgain = await call(srv, `/api/review/items/${itemId}/note-undo`, { method: 'POST' });
  assert.equal(noteUndoAgain.status, 409);
  assert.equal(noteUndoAgain.body.error, 'not_undoable');

  // 结论选择即存与撤销
  const decided = await call(srv, `/api/review/items/${itemId}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } },
  });
  assert.equal(decided.status, 200);
  const decisionId = decided.body.decision.id;

  const ownership = await call(srv, '/api/attribution/works/59301/ownership');
  assert.equal(ownership.status, 200);
  assert.equal(ownership.body.mainArtist.artistId, artist);

  const undone = await call(srv, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undone.status, 200);
  const undoneAgain = await call(srv, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undoneAgain.status, 409);
  assert.equal(undoneAgain.body.error, 'not_undoable');
});
