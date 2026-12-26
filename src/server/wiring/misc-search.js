// B09 第二段域装配：杂图搜图 = 目录只读枚举 + 逐图三站编排 + 结果页视图 + 020 持久化。
// 对外只交五个生产消费面：createBatch / list / advance / read / close（HTTP 唯一消费者）。
// 依赖单向：本文件 → misc-search/*（枚举、编排、视图、仓库）；misc-search/* 不反向 import 本文件或 HTTP。
import { createMiscSearchRepository } from '../misc-search/repository.js';
import { enumerateImages, contentHashOrNull } from '../misc-search/enumerate.js';
import { createResultView } from '../misc-search/view.js';
import { searchImage } from '../misc-search/search-image.js';
import { createDefaultSources } from '../misc-search/sources.js';
import { createAdvance } from '../misc-search/advance.js';
import { createImageReader, absoluteImagePath } from '../misc-search/image-bytes.js';
import { createMiscFolderPath } from '../misc-search/folder-path.js';
import { createUiPrefs } from '../crawl/ui-prefs.js';
import { badRequest, notFound } from '../errors.js';
import { applyNotFoundMoves } from '../misc-search/not-found-move.js';

function requireBatchId(value) {
  if (!Number.isInteger(value) || value <= 0) throw badRequest('invalid_batch_id');
  return value;
}

function requireImageId(value) {
  if (!Number.isInteger(value) || value <= 0) throw badRequest('invalid_image_id');
  return value;
}

export function createMiscSearchDomain({ db, identityRepo, sources = createDefaultSources(), fsOps, clock }) {
  // 读面与服务端推进共用同一份「当前内容指纹」来源：canContinue 因此不会只看快照而漏掉内容漂移。
  const repository = createMiscSearchRepository(db, {
    clock,
    currentSha256Of: ({ rootPath, relPath }) => contentHashOrNull(absoluteImagePath(rootPath, relPath), fsOps),
  });
  const view = createResultView({ identityRepo });
  const imageReader = createImageReader({ fsOps });
  const folderPath = createMiscFolderPath({ prefs: createUiPrefs(db) });
  // 逐图推进的判定在 advance.js；本层只把仓库、指纹、来源、写回与计数接进去。
  const advanceBatch = createAdvance({
    // 继续查询＝在原批次上推进：closed 批次先回到进行中，未决行与检查点不动。
    resumeBatch: (batchId) => repository.openBatchForContinue(batchId),
    listImages: (batchId) => repository.listImages(batchId),
    hashOf: (absolute) => contentHashOrNull(absolute, fsOps),
    search: ({ image }) => searchImage({ image, sources }),
    saveVerified: (payload) => repository.saveVerified(payload),
    saveUndecided: (payload) => repository.saveUndecided(payload),
    resetForNewContent: (payload) => repository.resetForNewContent(payload),
    countsOf: (batchId) => repository.countByStatus(batchId),
    onNoMatch: ({ batch, image }) => {
      const [move] = applyNotFoundMoves({
        rootPath: batch.rootPath,
        moves: [{ imageId: image.imageId, from: image.relPath, to: `not found/${image.relPath}` }],
      });
      if (move?.moved) repository.updateRelPath({
        batchId: batch.id,
        imageId: image.imageId,
        relPath: move.to,
        sessionGeneration: batch.sessionGeneration,
      });
    },
  });

  const requireOpen = (batchId) => repository.requireOpenBatch(requireBatchId(batchId));

  return {
    folderStatus: () => folderPath.status(),
    setFolder: (folder) => folderPath.setFolder(folder),
    resetFolder: () => folderPath.resetFolder(),

    // 入参是用户给的本地目录文本；只读枚举后落一次快照，不改动任何文件。
    createBatch({ root }) {
      const { root: resolved, images } = enumerateImages({ root, fsOps });
      const { batchId, total, reused } = repository.createBatch({ rootPath: resolved, images });
      return { batchId, root: resolved, total, reused };
    },

    // 批次发现读面：进程重开后页面先取这里，再按 batchId 回读四区；本层不筛业务状态。
    list() {
      return { batches: repository.listBatches() };
    },

    // 逐图推进的判定与 limit 语义在 advance.js；本层只校验 id 并转交。
    advance({ batchId, limit }) {
      return advanceBatch({ batchId: requireBatchId(batchId), limit });
    },

    // 读面：四区由 groupByArtist 派生，已核实画师的「查看画师」三态由 view 判定。
    // restore=true 是跨会话恢复入口（G547 第 3 段）：只交未决待办与未完任务，不重放已核实分组；
    // 普通读面仍是当前会话的完整结果页（推进后要看到新分组）。
    read({ batchId, restore = false, scope = null }) {
      const batch = repository.getBatch(requireBatchId(batchId));
      if (!batch) throw notFound('batch_not_found');
      const viewed = restore
        ? repository.restorableBatch(batch.id, scope)
        : { images: repository.listImages(batch.id), counts: repository.countByStatus(batch.id) };
      const progress = repository.progressOf(batch.id);
      return {
        batchId: batch.id,
        status: batch.status,
        root: batch.rootPath,
        counts: viewed.counts,
        canContinue: progress.canContinue,
        canRestore: progress.canRestore,
        ...(restore ? { scope: viewed.images.map((image) => image.imageId) } : {}),
        ...view.viewOf(viewed.images),
      };
    },

    // 单图字节读面（seq 524 缩略图）：只按 batchId + imageId 定位，返回原文件字节与真实类型；
    // 缺失 404、非图像 415 由读面抛出，HTTP 层照 err.status 回，不落 500。
    thumb({ batchId, imageId }) {
      const batch = repository.getBatch(requireBatchId(batchId));
      if (!batch) throw notFound('batch_not_found');
      const image = repository.findImage(batch.id, requireImageId(imageId));
      if (!image) throw notFound('image_not_found');
      return imageReader.read({ rootPath: batch.rootPath, relPath: image.relPath });
    },

    close({ batchId }) {
      requireOpen(batchId);
      return { batchId, ...repository.closeBatch(batchId) };
    },
  };
}
