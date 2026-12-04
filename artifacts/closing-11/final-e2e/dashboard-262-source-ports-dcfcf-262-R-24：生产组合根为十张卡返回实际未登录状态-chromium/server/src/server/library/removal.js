// 画师移除编排（方案 §2.5 / §3.2 纪律 2「移除只经 library/removal.js」；seq 570/576/581/582/583/584）。
// 用户已在盘上移除整个人物文件夹；本域只清在册记录，绝不删除任何本地正式原图文件
//（576(2)/582(3)/587）。封面缓存、下载记录、相似关系、任务终止的执行证据分别在 B06/B05/B04，
// 本批只裁「范围限于该画师」与「可重入」。
import { badRequest } from '../errors.js';

export function createRemoval({ repo, identityRepo, renamer, attributionRepo, download, crawl }) {
  // §3.3 显式数组：域间只调用对方导出的 clearForArtist；B04/B05/B06 建好后各自加一行，不引入事件总线。
  // M4（§10）：attributionRepo 经组合根注入；既有调用方未注入时本行不登记（清理由其职责域承接）。
  const cleanups = [
    (artistId) => identityRepo.clearForArtist(artistId),
    (artistId) => {
      repo.deleteFilesForArtist(artistId);
      repo.deleteFolder(artistId);
    },
  ];
  if (attributionRepo) cleanups.push((artistId) => attributionRepo.clearForArtist(artistId));
  // 719：移除画师时终止其未完成下载任务（抓取任务终止由 B06 后续里程碑承接）。
  // 719/GM-088：移除画师同时终止下载侧与抓取侧的未完成任务；两域各走各自唯一入口。
  if (download) cleanups.push((artistId) => download.abortForArtist(artistId));
  if (crawl) cleanups.push((artistId) => crawl.abortForArtist(artistId));

  function removeArtist({ artistId, confirmed }) {
    if (!Number.isInteger(artistId) || artistId <= 0) throw badRequest('invalid_artist_id');
    // 583(3)：未确认前不提前移除。
    if (confirmed !== true) return { removed: false, reason: 'not_confirmed' };
    // 582(4)：清理可重入，重复移除不报错。
    if (!repo.getFolder(artistId)) return { removed: false, reason: 'already_removed' };
    repo.transaction(() => {
      for (const cleanup of cleanups) cleanup(artistId);
    });
    // 570/581：确认移除后的显式收尾——按画师清除其关联改名任务（含失败终态），不留悬挂；
    // 只作用于该画师，其他画师的任务继续。改名任务生命周期的权威实现在 renamer 闭包，本域只调用其公开面。
    renamer.clearForArtist(artistId);
    return { removed: true, artistId, cleanups: cleanups.length };
  }

  return {
    removeArtist,
    cleanupCount: () => cleanups.length,
  };
}
