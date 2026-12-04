// 版本身份的唯一判定口（GM-207／GM-024／GM-287）：同一目标路径只归属一个内容版本。
// 两侧都有内容键（来源给定或本地字节实测）时只认内容键全等——视觉相似、同作品同页都不构成同一文件；
// 无内容键时认版本行 id（P 站常态无原生摘要，版本行是唯一版本事实）；
// 只有两侧都无版本事实（低层 request 未给版本行）才退回作品+页的位置身份。
// 队列复用（repository）、本地完成（service）、目标路径占用（service）同读本模块，不各写一套比较。

// 内容是否构成同一文件的证据：两侧都有键且全等。缺键＝无证据，不认同一文件。
export function sameContent(left, right) {
  return left != null && right != null && left === right;
}

export function sameVersion(left, right) {
  if (left.contentKey != null || right.contentKey != null) {
    return sameContent(left.contentKey ?? null, right.contentKey ?? null);
  }
  if (left.versionId != null && right.versionId != null) {
    return left.versionId === right.versionId;
  }
  return (
    left.artistId === right.artistId &&
    left.workId === right.workId &&
    left.pageIndex === right.pageIndex
  );
}
