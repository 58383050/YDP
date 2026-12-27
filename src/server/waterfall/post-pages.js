import { firstPartySources } from '../platform/firstparty.js';

function numbered(row, position, total) {
  return total > 1 ? { ...row, postPage: { position, total } } : row;
}

export function createPostPages(db) {
  const parent = db.prepare('SELECT 1 FROM work_source WHERE source = ? AND source_pid = ?');
  const children = db.prepare(`SELECT source_pid FROM work_source WHERE source = ? AND parent_id = ?
    ORDER BY length(source_pid), source_pid`);
  const images = db.prepare(`SELECT source_pid, image_count FROM work_source
    WHERE source = ? AND source_pid >= ? AND source_pid < ?`);

  function album(source, work) {
    const rows = images.all(source, `${work}!0`, `${work}!:`);
    const num = image => Number(image.source_pid.slice(work.length + 1));
    rows.sort((left, right) => num(left) - num(right));
    const total = rows.reduce((size, image) => Math.max(size, image.image_count), rows.length);
    const offset = Number(num(rows[0]) === 0);
    return new Map(rows.map((image, index) => [image.source_pid, {
      position: total === rows.length ? index + 1 : num(image) + offset, total,
    }]));
  }

  function family(source, root, isChild) {
    if (isChild && !parent.get(source, root)) return new Map();
    const ids = [root, ...children.all(source, root).map(child => child.source_pid)];
    return new Map(ids.map((id, index) => [id, { position: index + 1, total: ids.length }]));
  }

  return function forProjection() {
    const groups = new Map();
    return function postPage(row, pageIndex, pixivCount) {
      const { source, sourcePid, parentId } = row;
      if (source === 'P') return pageIndex == null ? row : numbered(row, pageIndex + 1, pixivCount);
      const firstParty = firstPartySources.includes(source);
      const root = firstParty ? sourcePid.split('!')[0] : parentId ?? sourcePid;
      if (firstParty && root === sourcePid) return row;
      const key = `${source}:${root}`;
      let group = groups.get(key);
      if (!group) {
        group = firstParty ? album(source, root) : family(source, root, parentId != null);
        if (group.size > 1) groups.set(key, group);
      }
      const page = group.get(sourcePid);
      return page ? numbered(row, page.position, page.total) : row;
    };
  };
}
