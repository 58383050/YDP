// B09 seq 526（G-CAND-547）：一次推进的唯一业务判定——读当前内容、决定问不问、问、分流写回。
// 依赖全部注入（仓库读面/指纹/搜图/写回/计数），本文件不碰 DB、HTTP 与来源细节；
// wiring 只把实现接进来并给出调用顺序（模块化子条：单一职责＋依赖接口）。
import { orderForAdvance, planQuery } from './advance-plan.js';
import { absoluteImagePath } from './image-bytes.js';
import { badRequest } from '../errors.js';

const DEFAULT_LIMIT = 20;
const VERIFIED = 'verified';
const FAILED = 'failed';
const FILE_MISSING = 'file_missing';

export function createAdvance({
  resumeBatch,
  listImages,
  hashOf,
  search,
  saveVerified,
  saveUndecided,
  resetForNewContent,
  countsOf,
  onNoMatch = () => {},
}) {
  return async function advance({ batchId, limit = DEFAULT_LIMIT }) {
    if (!Number.isInteger(limit) || limit <= 0) throw badRequest('invalid_limit');
    // 继续未决/未完任务：批次存在即推进；closed 批次先回到进行中（未决行与检查点保留在原批次）。
    const batch = resumeBatch(batchId);
    const session = { batchId: batch.id, sessionGeneration: batch.sessionGeneration };
    let processed = 0;
    const touchedImageIds = [];
    for (const image of orderForAdvance(listImages(batch.id))) {
      if (processed >= limit) break;
      const absolute = absoluteImagePath(batch.rootPath, image.relPath);
      const currentSha256 = hashOf(absolute);
      const plan = planQuery({ image, currentSha256 });
      if (plan.action === 'skip') continue;
      if (plan.action === 'missing') {
        // 已经如实记过「文件不在」的不必每次推进都重写一遍；其余行改落 failed(file_missing)。
        if (image.status === FAILED && image.failureReason === FILE_MISSING) continue;
        saveUndecided({
          ...session,
          imageId: image.imageId,
          status: FAILED,
          attempts: image.attempts ?? [],
          notQueried: image.notQueried ?? [],
          failureReason: FILE_MISSING,
        });
        touchedImageIds.push(image.imageId);
        continue;
      }
      // 内容变了：换指纹与作废旧结论走同一个 reset，不留「新指纹＋旧结论」的中间态。
      if (plan.reset) {
        resetForNewContent({ ...session, imageId: image.imageId, sha256: currentSha256 });
      }
      const result = await search({
        image: { relPath: image.relPath, sha256: currentSha256, path: absolute },
      });
      // 写回入口（仓库）自带「批次仍开放」判定：关闭后晚到的结果在此被拒绝，不落已决。
      if (result.status === VERIFIED) {
        saveVerified({
          ...session,
          imageId: image.imageId,
          sourceId: result.verifiedSourceId,
          artist: result.verifiedArtist,
          originalUrl: result.originalUrl,
          attempts: result.attempts,
          notQueried: result.notQueried,
        });
      } else {
        const failureReason = result.status === FAILED
          ? (result.attempts.find((attempt) => attempt.status !== 'ok')?.reason ?? 'source_failed')
          : null;
        saveUndecided({
          ...session,
          imageId: image.imageId,
          status: result.status,
          attempts: result.attempts,
          notQueried: result.notQueried,
          failureReason,
        });
        if (result.status === 'no_match') {
          onNoMatch({ batch, image });
        }
      }
      touchedImageIds.push(image.imageId);
      processed += 1;
    }
    return {
      batchId: batch.id,
      processed,
      counts: countsOf(batch.id),
      touchedImageIds,
    };
  };
}
