// B05 M5 DPY 持久事实（018 四表唯一写者）。决定序唯一来源＝dpy_target.decision_seq；
// 仲裁唯一＝arbitrate；marker 唯一写点＝settleTarget（与 target 终态同事务）。

import { withTransaction } from '../db.js';
import { targetKey, shouldApplyComputation } from './marker.js';
import { advanceArtistNewSiteAck } from '../waterfall/new-site-ack.js';

export function createDpyRepository(db, { clock = Date.now } = {}) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  return {
    transaction: (fn) => withTransaction(db, fn),

    startComputation({ targets, retryOf = null }) {
      return this.transaction(() => {
        const source = retryOf == null ? null : one('SELECT * FROM dpy_computation WHERE id = ?', retryOf);
        if (retryOf != null && !source) throw Object.assign(new Error('computation_not_found'), { status: 400 });
        const decisionSeq = source ? source.decision_seq : (one('SELECT MAX(decision_seq) AS max FROM dpy_computation')?.max ?? 0) + 1;
        const info = run(
          'INSERT INTO dpy_computation (decision_seq, status, created_at) VALUES (?, ?, ?)',
          decisionSeq, 'running', clock(),
        );
        const computationId = Number(info.lastInsertRowid);
        for (const target of targets) {
          const latest = this.latestDecisionOf(target);
          const verdict = shouldApplyComputation({ applyingSeq: decisionSeq, latestSeq: latest?.decisionSeq }) ? 'apply' : 'superseded';
          run(
            `INSERT INTO dpy_target (computation_id, artist_id, platform, anchor_work_id, anchor_posted_at, boundary_work_id, status, decision_seq)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            computationId, target.artistId, target.platform, target.anchorWorkId ?? null, target.anchorPostedAt ?? null, target.boundaryWorkId ?? null,
            verdict === 'apply' ? 'running' : 'superseded', decisionSeq,
          );
        }
        return { computationId, decisionSeq };
      });
    },

    getComputation(computationId) {
      const row = one('SELECT * FROM dpy_computation WHERE id = ?', computationId);
      if (!row) return null;
      const targets = all('SELECT * FROM dpy_target WHERE computation_id = ?', computationId).map((target) => ({
        computationId,
        artistId: target.artist_id,
        platform: target.platform,
        anchorWorkId: target.anchor_work_id,
        anchorPostedAt: target.anchor_posted_at,
        boundaryWorkId: target.boundary_work_id,
        status: target.status,
        decisionSeq: target.decision_seq,
        accounts: all(
          `SELECT account_uid AS accountUid, ok, reason FROM dpy_account_result
            WHERE computation_id = ? AND artist_id = ? AND platform = ?`,
          computationId, target.artist_id, target.platform,
        ),
      }));
      return { computationId, decisionSeq: row.decision_seq, status: row.status, targets };
    },

    listRecoverable() {
      const rows = all('SELECT DISTINCT computation_id FROM dpy_target WHERE status = \'running\'').map((row) => row.computation_id);
      return rows.map((computationId) => this.getComputation(computationId));
    },

    recordAccountResult({ computationId, artistId, platform, accountUid, ok, reason = null }) {
      run(
        `INSERT INTO dpy_account_result (computation_id, artist_id, platform, account_uid, ok, reason)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(computation_id, artist_id, platform, account_uid) DO UPDATE SET ok = excluded.ok, reason = excluded.reason`,
        computationId, artistId, platform, accountUid, ok ? 1 : 0, reason,
      );
    },

    latestDecisionOf({ artistId, platform }) {
      const row = one(
        'SELECT computation_id, decision_seq FROM dpy_target WHERE artist_id = ? AND platform = ? ORDER BY decision_seq DESC LIMIT 1',
        artistId, platform,
      );
      return row ? { computationId: row.computation_id, decisionSeq: row.decision_seq } : null;
    },

    arbitrate({ artistId, platform, candidateSeq }) {
      const latest = this.latestDecisionOf({ artistId, platform });
      return shouldApplyComputation({ applyingSeq: candidateSeq, latestSeq: latest?.decisionSeq }) ? 'apply' : 'superseded';
    },

    settleTarget({ computationId, artistId, platform, status, boundaryWorkId = null }) {
      return this.transaction(() => {
        const computation = one('SELECT decision_seq FROM dpy_computation WHERE id = ?', computationId);
        const verdict = this.arbitrate({ artistId, platform, candidateSeq: computation.decision_seq });
        if (verdict === 'superseded') {
          run('UPDATE dpy_target SET status = \'superseded\' WHERE computation_id = ? AND artist_id = ? AND platform = ?', computationId, artistId, platform);
          return { applied: false, targetStatus: 'superseded' };
        }
        // 无边界目标（无早于锚点的已发布页，751 的有效场景）没有标记点事实：
        // dpy_marker.boundary_work_id 是 NOT NULL，此时只结算目标、不落 marker。
        if (status === 'completed' && boundaryWorkId != null) {
          const updatedAt = clock();
          run(
            `INSERT INTO dpy_marker (artist_id, platform, boundary_work_id, updated_at) VALUES (?, ?, ?, ?)
             ON CONFLICT(artist_id, platform) DO UPDATE SET boundary_work_id = excluded.boundary_work_id, updated_at = excluded.updated_at`,
            artistId, platform, boundaryWorkId, updatedAt,
          );
          advanceArtistNewSiteAck(db, artistId, updatedAt);
        }
        run('UPDATE dpy_target SET status = ?, boundary_work_id = ? WHERE computation_id = ? AND artist_id = ? AND platform = ?', status, boundaryWorkId, computationId, artistId, platform);
        const rows = all('SELECT status FROM dpy_target WHERE computation_id = ?', computationId);
        const aggregate = rows.every((row) => row.status === 'completed')
          ? 'completed'
          : rows.some((row) => row.status === 'completed') ? 'partial' : rows.every((row) => row.status === 'superseded') ? 'completed' : 'failed';
        run('UPDATE dpy_computation SET status = ? WHERE id = ?', aggregate, computationId);
        return { applied: true, targetStatus: status };
      });
    },

    // 通知读面（A15）：每个 画师×平台 只看当前决定（决定序最大；重试同序取后建批次），
    // 回仍为部分失败／失败的目标。
    listUnresolvedTargets() {
      return all(
        `SELECT artist_id AS artistId, platform, status FROM dpy_target AS t
          WHERE status IN ('partial', 'failed') AND NOT EXISTS (
            SELECT 1 FROM dpy_target AS n
             WHERE n.artist_id = t.artist_id AND n.platform = t.platform
               AND (n.decision_seq > t.decision_seq
                 OR (n.decision_seq = t.decision_seq AND n.computation_id > t.computation_id)))
          ORDER BY id`,
      );
    },

    listMarkers(artistIds) {
      const marks = artistIds.map(() => '?').join(', ');
      return all(
        `SELECT artist_id AS artistId, platform, boundary_work_id AS boundaryWorkId, updated_at AS updatedAt
           FROM dpy_marker ${artistIds.length ? `WHERE artist_id IN (${marks})` : ''}`,
        ...artistIds,
      );
    },
  };
}
