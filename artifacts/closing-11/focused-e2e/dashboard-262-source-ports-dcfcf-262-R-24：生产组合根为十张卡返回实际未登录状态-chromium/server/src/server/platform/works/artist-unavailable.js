// R-07 确认缺失的状态联动（用户 2026-11-30「不存在就当删除了」）：
// 画师在某个来源上被确认不存在后，该画师在该来源已绑定的作品来源行置 unavailable_confirmed。
// 只回答「哪些行」；置位仍走唯一入口 availability.confirmSourceDeletion（确认门在 failure.js）。
// 不删本地字节、不删记录；逐行写入在同一事务内。
// 选行只按归属事实（主作者的 pid／yid，由调用方经归属读面注入）＋同一来源身份，不按本地目录成员：
// 目录里可能有别的画师的作品，没有本地文件的作品也仍是该画师的来源行。
// Y 行按归属的 yid 直接选中，不要求同一 work 存在 P 来源行（Y 可独立入库）；
// 归属尚无 yid 的旧行才退回按同一 work 的 P 来源行选 Y 行。
// uid 是本轮确认缺失的来源身份（仅 P 有）；给定时只选该 UID 名下的行，UID 不一致的行一律不动。
import { withTransaction } from '../../db.js';

export function createArtistUnavailable({ db, availability, listWorks }) {
  const findPixivRows = db.prepare(
    `SELECT ws.id FROM work_source ws
      WHERE ws.source = 'P' AND ws.source_pid = ?
        AND (? IS NULL OR EXISTS (
              SELECT 1 FROM work_version v
               WHERE v.work_id = ws.work_id AND v.source = 'P' AND v.source_work_id = ?))`,
  );
  const findYandereRows = db.prepare(
    `SELECT ws.id FROM work_source ws
      WHERE ws.source = 'Y' AND ws.source_pid = ?`,
  );
  const findYandereByPixivWork = db.prepare(
    `SELECT ws.id FROM work_source ws
      WHERE ws.source = 'Y'
        AND ws.work_id IN (SELECT p.work_id FROM work_source p WHERE p.source = 'P' AND p.source_pid = ?)`,
  );
  const findDanbooruRows = db.prepare(
    `SELECT ws.id FROM work_source ws
      WHERE ws.source = 'D'
        AND ws.work_id IN (SELECT p.work_id FROM work_source p WHERE p.source = 'P' AND p.source_pid = ?)`,
  );
  return {
    mark({ artistId, platform, uid = null }) {
      const identity = uid == null ? null : String(uid);
      const rows = new Set();
      for (const attribution of listWorks(artistId)) {
        if (platform === 'Y') {
          if (attribution.yid != null) {
            for (const row of findYandereRows.all(String(attribution.yid))) rows.add(row.id);
          } else if (attribution.pid != null) {
            for (const row of findYandereByPixivWork.all(String(attribution.pid))) rows.add(row.id);
          }
          continue;
        }
        if (attribution.pid == null) continue;
        const found = platform === 'P'
          ? findPixivRows.all(String(attribution.pid), identity, identity)
          : findDanbooruRows.all(String(attribution.pid));
        for (const row of found) rows.add(row.id);
      }
      if (rows.size === 0) return;
      withTransaction(db, () => {
        for (const id of rows) {
          availability.confirmSourceDeletion(id, { outcome: 'artist_confirmed_absent' });
        }
      });
    },
  };
}
