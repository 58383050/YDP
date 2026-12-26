// #83/#84/#85 新站点全量相似度门控：
// 核验待入流新站作品（initial_site=1）的每一页是否已与该画师全部既有已发布作品（initial_site=0）的每一页
// 完成 similarity_pair 检索（completed 或对端封面永久不可得 cover_unavailable）。
// 热路径使用 Rust N-API 位图核（native/gate.node）与 idx_similarity_pair_key 点查探针，
// 避免在主线程全量拉取百万行 JS 对象与字符串 Set 造成事件循环长停顿。
import { createRequire } from 'node:module';
import { createStatements } from '../db/statements.js';
import { createPageIdentity } from '../waterfall/page-identity.js';
import { createMatrix } from './matrix.js';
import { normalizePair } from './pairing.js';

const nativeGate = createRequire(import.meta.url)('./native/gate.node');

const POINT_PROBE_LIMIT = 2048;
const PAIR_CHUNK_SIZE = 65536;

export function createNewSiteSimilarityGate({ db }) {
  const matrix = createMatrix(db);
  const { all } = createStatements(db);
  const { versionRowsByWorkIds, pageKeysOf } = createPageIdentity({ db });

  const pointLookupStmt = db.prepare(
    `SELECT 1 AS ok FROM similarity_pair
      WHERE work_id = ? AND ifnull(page_key, '') = ?
        AND peer_work_id = ? AND ifnull(peer_page_key, '') = ?
        AND artist_id = ?
        AND (pair_state = 'completed' OR (pair_state = 'failed' AND reason = 'cover_unavailable'))`,
  );
  const artistPairsChunkStmt = db.prepare(
    `SELECT rowid, work_id, page_key, peer_work_id, peer_page_key
       FROM similarity_pair
      WHERE artist_id = ? AND rowid > ?
        AND (pair_state = 'completed' OR (pair_state = 'failed' AND reason = 'cover_unavailable'))
      ORDER BY rowid
      LIMIT ?`,
  );
  artistPairsChunkStmt.setReturnArrays(true);
  const artistNullPageGroupRightStmt = db.prepare(
    `SELECT peer_work_id, COUNT(*) AS cnt
       FROM similarity_pair
      WHERE artist_id = ?
        AND page_key IS NULL AND peer_page_key IS NULL
        AND (pair_state = 'completed' OR (pair_state = 'failed' AND reason = 'cover_unavailable'))
        AND work_id BETWEEN ? AND ?
        AND peer_work_id BETWEEN ? AND ?
      GROUP BY peer_work_id`,
  );
  artistNullPageGroupRightStmt.setReturnArrays(true);
  const artistNullPageGroupLeftStmt = db.prepare(
    `SELECT work_id, COUNT(*) AS cnt
       FROM similarity_pair
      WHERE artist_id = ?
        AND page_key IS NULL AND peer_page_key IS NULL
        AND (pair_state = 'completed' OR (pair_state = 'failed' AND reason = 'cover_unavailable'))
        AND work_id BETWEEN ? AND ?
        AND peer_work_id BETWEEN ? AND ?
      GROUP BY work_id`,
  );
  artistNullPageGroupLeftStmt.setReturnArrays(true);

  let chunkBuf = null;
  function getChunkBuffers() {
    chunkBuf ??= {
      pLW: new Float64Array(PAIR_CHUNK_SIZE),
      pLP: new Uint32Array(PAIR_CHUNK_SIZE),
      pRW: new Float64Array(PAIR_CHUNK_SIZE),
      pRP: new Uint32Array(PAIR_CHUNK_SIZE),
    };
    return chunkBuf;
  }

  // @state-holder new-site-gate-hints — per-artist non-authoritative probe-order hint; always verified live against SQLite.
  const missingHints = new Map();

  function pagesOfWork(workId, source, versionsByWork) {
    const keys = pageKeysOf(versionsByWork.get(workId) ?? []);
    if (source === 'P') {
      return keys.filter((key) => key != null).map((pageKey) => ({ workId, pageKey }));
    }
    return (keys.length > 0 ? keys : [null]).map((pageKey) => ({ workId, pageKey }));
  }

  function isPairResolved(artistId, left, right) {
    const n = normalizePair({
      workId: left.workId,
      pageKey: left.pageKey,
      peerWorkId: right.workId,
      peerPageKey: right.pageKey,
    });
    if (!n) return true;
    return matrix.batch().get(n, artistId) != null || pointLookupStmt.get(
      n.leftPage.workId,
      n.leftPage.pageKey ?? '',
      n.rightPage.workId,
      n.rightPage.pageKey ?? '',
      artistId,
    ) != null;
  }

  function rememberHint(artistId, newPage, existingPage) {
    missingHints.set(artistId, {
      newWorkId: newPage.workId,
      newPageKey: newPage.pageKey ?? '',
      existingWorkId: existingPage.workId,
      existingPageKey: existingPage.pageKey ?? '',
    });
  }

  function verifyHintFast(artistId, existingRows, works) {
    const hint = missingHints.get(artistId);
    if (!hint) return null;
    const existingRow = existingRows.find((r) => r.work_id === hint.existingWorkId);
    const newWork = existingRow && works.find((w) => (w.work_id ?? w.workId) === hint.newWorkId);
    if (!existingRow || !newWork) {
      missingHints.delete(artistId);
      return null;
    }
    const versions = versionRowsByWorkIds([hint.existingWorkId, hint.newWorkId]);
    const ePages = pagesOfWork(existingRow.work_id, existingRow.source, versions);
    const nPages = pagesOfWork(hint.newWorkId, newWork.source, versions);
    if (ePages.length === 0) {
      missingHints.delete(artistId);
      return null;
    }
    if (nPages.length === 0) return hint.newWorkId;
    const matchedE = ePages.find((p) => (p.pageKey ?? '') === hint.existingPageKey);
    const matchedN = nPages.find((p) => (p.pageKey ?? '') === hint.newPageKey);
    if (matchedE && matchedN && !isPairResolved(artistId, matchedN, matchedE)) {
      return hint.newWorkId;
    }
    missingHints.delete(artistId);
    return null;
  }

  function probeBoundaryPairs(artistId, newPages, existingPages) {
    const nLast = newPages.length - 1;
    const eLast = existingPages.length - 1;
    const probes = [
      [nLast, eLast],
      [0, eLast],
      [nLast, 0],
      [0, 0],
    ];
    for (const [ni, ei] of probes) {
      const np = newPages[ni];
      const ep = existingPages[ei];
      if (!isPairResolved(artistId, np, ep)) {
        rememberHint(artistId, np, ep);
        return np.workId;
      }
    }
    return null;
  }

  function checkByPointProbes({ artistId, workIds, newPagesByWork, existingPages, stopAtFirst, incomplete }) {
    for (let wi = 0; wi < workIds.length; wi += 1) {
      const workId = workIds[wi];
      const pages = newPagesByWork[wi];
      let missing = false;
      for (let pi = pages.length - 1; pi >= 0 && !missing; pi -= 1) {
        const np = pages[pi];
        for (let ei = existingPages.length - 1; ei >= 0; ei -= 1) {
          const ep = existingPages[ei];
          if (!isPairResolved(artistId, np, ep)) {
            rememberHint(artistId, np, ep);
            missing = true;
            break;
          }
        }
      }
      if (missing) {
        incomplete.add(workId);
        if (stopAtFirst) return incomplete;
      }
    }
    return incomplete;
  }

  function checkContiguousNullPages({ artistId, workIds, existingPages, stopAtFirst, incomplete }) {
    const m = existingPages.length;
    let minE = Infinity;
    let maxE = -Infinity;
    for (let i = 0; i < m; i += 1) {
      const w = existingPages[i].workId;
      if (w < minE) minE = w;
      if (w > maxE) maxE = w;
    }
    if (maxE - minE + 1 !== m) return null;
    let minN = Infinity;
    let maxN = -Infinity;
    for (let i = 0; i < workIds.length; i += 1) {
      const w = workIds[i];
      if (w < minN) minN = w;
      if (w > maxN) maxN = w;
    }
    if (!(maxE < minN || maxN < minE)) return null;
    const rows = maxE < minN
      ? artistNullPageGroupRightStmt.all(artistId, minE, maxE, minN, maxN)
      : artistNullPageGroupLeftStmt.all(artistId, minN, maxN, minE, maxE);
    const counts = new Map();
    for (let i = 0; i < rows.length; i += 1) counts.set(rows[i][0], rows[i][1]);
    for (let i = 0; i < workIds.length; i += 1) {
      const wid = workIds[i];
      if ((counts.get(wid) ?? 0) < m) {
        incomplete.add(wid);
        if (stopAtFirst) return incomplete;
      }
    }
    if (incomplete.size === 0) missingHints.delete(artistId);
    return incomplete;
  }

  function checkWithRustBitset({ artistId, workIds, newPages, newWorkOrdinals, existingPages, stopAtFirst, incomplete }) {
    const pageKeyToId = new Map([['', 0]]);
    const pageIdOf = (pageKey) => {
      const norm = pageKey ?? '';
      let id = pageKeyToId.get(norm);
      if (id === undefined) {
        id = pageKeyToId.size;
        pageKeyToId.set(norm, id);
      }
      return id;
    };

    const m = existingPages.length;
    const k = newPages.length;
    const eWork = new Float64Array(m);
    const ePage = new Uint32Array(m);
    for (let i = 0; i < m; i += 1) {
      eWork[i] = existingPages[i].workId;
      ePage[i] = pageIdOf(existingPages[i].pageKey);
    }

    const nWork = new Float64Array(k);
    const nPage = new Uint32Array(k);
    const nOrd = new Uint32Array(k);
    const newWorkIdSet = new Set();
    let minNew = Infinity;
    let maxNew = -Infinity;
    for (let i = 0; i < k; i += 1) {
      const wid = newPages[i].workId;
      nWork[i] = wid;
      nPage[i] = pageIdOf(newPages[i].pageKey);
      nOrd[i] = newWorkOrdinals[i];
      newWorkIdSet.add(wid);
      if (wid < minNew) minNew = wid;
      if (wid > maxNew) maxNew = wid;
    }

    const onlyNullPages = pageKeyToId.size === 1;
    const dense = matrix.snapshot(artistId);
    if (!dense && onlyNullPages && k === workIds.length) {
      const fast = checkContiguousNullPages({ artistId, workIds, existingPages, stopAtFirst, incomplete });
      if (fast !== null) return fast;
    }

    const wordsPerRow = (m + 31) >>> 5;
    const bitset = dense?.project(newPages, existingPages) ?? new Uint32Array(k * wordsPerRow);
    nativeGate.initSelf(eWork, ePage, nWork, nPage, bitset);

    const { pLW, pLP, pRW, pRP } = getChunkBuffers();
    if (onlyNullPages) {
      pLP.fill(0);
      pRP.fill(0);
    }
    let cursor = 0;

    for (;;) {
      const rows = artistPairsChunkStmt.all(artistId, cursor, PAIR_CHUNK_SIZE);
      const count = rows.length;
      if (count === 0) break;
      cursor = rows[count - 1][0];
      let buffered = 0;
      if (onlyNullPages) {
        for (let i = 0; i < count; i += 1) {
          const row = rows[i];
          const lw = row[1];
          const rw = row[3];
          if (row[2] != null || row[4] != null) continue;
          if (
            !(lw >= minNew && lw <= maxNew && newWorkIdSet.has(lw))
            && !(rw >= minNew && rw <= maxNew && newWorkIdSet.has(rw))
          ) continue;
          pLW[buffered] = lw;
          pRW[buffered] = rw;
          buffered += 1;
        }
      } else {
        for (let i = 0; i < count; i += 1) {
          const row = rows[i];
          const lw = row[1];
          const rw = row[3];
          if (
            !(lw >= minNew && lw <= maxNew && newWorkIdSet.has(lw))
            && !(rw >= minNew && rw <= maxNew && newWorkIdSet.has(rw))
          ) continue;
          const lp = row[2] == null ? 0 : pageKeyToId.get(row[2]);
          if (lp === undefined) continue;
          const rp = row[4] == null ? 0 : pageKeyToId.get(row[4]);
          if (rp === undefined) continue;
          pLW[buffered] = lw;
          pLP[buffered] = lp;
          pRW[buffered] = rw;
          pRP[buffered] = rp;
          buffered += 1;
        }
      }
      if (buffered > 0) {
        nativeGate.markPairs(
          eWork,
          ePage,
          nWork,
          nPage,
          buffered === PAIR_CHUNK_SIZE ? pLW : pLW.subarray(0, buffered),
          buffered === PAIR_CHUNK_SIZE ? pLP : pLP.subarray(0, buffered),
          buffered === PAIR_CHUNK_SIZE ? pRW : pRW.subarray(0, buffered),
          buffered === PAIR_CHUNK_SIZE ? pRP : pRP.subarray(0, buffered),
          bitset,
        );
      }
      if (count < PAIR_CHUNK_SIZE) break;
    }

    const missingOrds = nativeGate.findIncomplete(bitset, nOrd, m, workIds.length, stopAtFirst ? 1 : 0);
    if (missingOrds.length > 0) {
      const firstMiss = nativeGate.firstMissing(bitset, m, k);
      if (firstMiss[0] >= 0 && firstMiss[1] >= 0) {
        rememberHint(artistId, newPages[firstMiss[0]], existingPages[firstMiss[1]]);
      }
      for (let i = 0; i < missingOrds.length; i += 1) {
        incomplete.add(workIds[missingOrds[i]]);
      }
    } else {
      missingHints.delete(artistId);
    }
    return incomplete;
  }

  function listIncompleteWorkIds({ artistId, works, stopAtFirst = false }) {
    const incomplete = new Set();
    if (!works?.length) return incomplete;

    const existingRows = all(
      `SELECT DISTINCT work_id, source FROM crawl_work
        WHERE artist_id = ? AND initial_site = 0 AND release_state IN ('released', 'partial_released')`,
      artistId,
    );
    if (existingRows.length === 0) return incomplete;

    if (stopAtFirst) {
      const hintMissing = verifyHintFast(artistId, existingRows, works);
      if (hintMissing != null) {
        incomplete.add(hintMissing);
        return incomplete;
      }
    }

    const allWorkIds = [];
    for (const row of existingRows) allWorkIds.push(row.work_id);
    for (const work of works) allWorkIds.push(work.work_id ?? work.workId);
    const versionsByWork = versionRowsByWorkIds(allWorkIds);

    const existingPages = [];
    const seenExisting = new Set();
    for (const row of existingRows) {
      for (const page of pagesOfWork(row.work_id, row.source, versionsByWork)) {
        const key = `${page.workId}|${page.pageKey ?? ''}`;
        if (seenExisting.has(key)) continue;
        seenExisting.add(key);
        existingPages.push(page);
      }
    }
    if (existingPages.length === 0) return incomplete;

    const workIds = [];
    const newPagesByWork = [];
    const newPages = [];
    const newWorkOrdinals = [];
    for (const work of works) {
      const workId = work.work_id ?? work.workId;
      const pages = pagesOfWork(workId, work.source, versionsByWork);
      if (pages.length === 0) {
        incomplete.add(workId);
        if (stopAtFirst) return incomplete;
        continue;
      }
      const ord = workIds.length;
      workIds.push(workId);
      newPagesByWork.push(pages);
      for (const page of pages) {
        newPages.push(page);
        newWorkOrdinals.push(ord);
      }
    }
    if (newPages.length === 0) return incomplete;

    if (stopAtFirst) {
      const fastMissing = probeBoundaryPairs(artistId, newPages, existingPages);
      if (fastMissing != null) {
        incomplete.add(fastMissing);
        return incomplete;
      }
    }

    if (newPages.length * existingPages.length <= POINT_PROBE_LIMIT) {
      return checkByPointProbes({ artistId, workIds, newPagesByWork, existingPages, stopAtFirst, incomplete });
    }

    return checkWithRustBitset({
      artistId,
      workIds,
      newPages,
      newWorkOrdinals,
      existingPages,
      stopAtFirst,
      incomplete,
    });
  }

  return { listIncompleteWorkIds };
}
