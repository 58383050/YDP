import fs from 'node:fs';
import path from 'node:path';

const REQUIRED_SOURCES = ['yande', 'iqdb', 'saucenao'];
function completeNoMatch(image) {
  return image.status === 'no_match' && REQUIRED_SOURCES.every((source) => {
    const attempt = image.attempts?.find((entry) => entry.sourceId === source);
    return attempt && attempt.status === 'ok' && attempt.verdict === 'none' && (attempt.candidates ?? []).length === 0;
  }) && (image.notQueried ?? []).length === 0;
}
export function planNotFoundMoves({ images, clusters = [] }) {
  const byId = new Map(images.map((image) => [image.imageId, image]));
  const clusterById = new Map(clusters.flatMap((cluster) => cluster.memberImageIds.map((id) => [id, cluster.memberImageIds])));
  const out = [];
  const seen = new Set();
  for (const image of images) {
    if (seen.has(image.imageId) || !completeNoMatch(image)) continue;
    const ids = clusterById.get(image.imageId) ?? [image.imageId];
    if (!ids.every((id) => completeNoMatch(byId.get(id)))) continue;
    for (const id of ids) {
      const member = byId.get(id);
      if (!member) continue;
      seen.add(id);
      out.push({ imageId: id, from: member.relPath, to: path.posix.join('not found', member.relPath) });
    }
  }
  return out;
}
export function applyNotFoundMoves({ rootPath, moves }) {
  return moves.map((move) => {
    const from = path.resolve(rootPath, move.from);
    const to = path.resolve(rootPath, move.to);
    if (fs.existsSync(to)) {
      if (!fs.existsSync(from)) return { imageId: move.imageId, moved: false, reason: 'already_moved' };
      const same = fs.readFileSync(from).equals(fs.readFileSync(to));
      return { imageId: move.imageId, moved: false, reason: same ? 'already_moved' : 'target_exists' };
    }
    if (!fs.existsSync(from)) return { imageId: move.imageId, moved: false, reason: 'file_missing' };
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.renameSync(from, to);
    return { imageId: move.imageId, moved: true, to: move.to };
  });
}
