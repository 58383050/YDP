// 图片与名称保存用户排序。标签先取有分类的图站，再取一手站，两组内部沿用图片序。
import { withTransaction } from '../db.js';
import { sourcePriorityDefaults } from './source-priority-defaults.js';
import { firstPartyOrigin } from './firstparty.js';
import { galleryBoorus, galleryBooruOrigin } from '../../shared/gallery-booru.js';
import { artistSites } from './artist-sites.js';

const DIMENSIONS = Object.keys(sourcePriorityDefaults);

export function baseOrder(dimension) {
  return [...sourcePriorityDefaults[dimension]];
}

// onNameOrder(previous, next)：组合根注入的名称序消费方，在保存三序的同一事务内执行。
export function createPriorityResolver(db, { onNameOrder = () => {} } = {}) {
  function classifiedSources() {
    const classified = new Set(['Y', 'D', 'S', ...galleryBoorus]);
    for (const { source } of db.prepare(`SELECT source FROM source_adapter
      WHERE target_domain IN ('https://sakugabooru.com','https://www.sakugabooru.com','https://yande.re')`).all()) {
      classified.add(source);
    }
    return classified;
  }

  function tagOrder(image) {
    const classified = classifiedSources();
    return image.toSorted((a, b) => Number(classified.has(b)) - Number(classified.has(a)));
  }

  // 落盘生效序列（dimension 内按 position 升序）。
  function orderFor(dimension) {
    if (dimension === 'tag') return tagOrder(orderFor('image'));
    const fixed = sourcePriorityDefaults[dimension];
    const rows = db.prepare('SELECT source FROM source_priority WHERE dimension = ? ORDER BY position').all(dimension);
    const fixedInOrder = fixed.filter((source) => rows.some((row) => row.source === source));
    let fixedIndex = 0;
    return rows.map(({ source }) => fixed.includes(source) ? fixedInOrder[fixedIndex++] : source);
  }

  // 可选来源枚举（1091 (4)/76 (4)）：仅已验收源，候选/未验收不冒充可用。
  function availableSources() {
    return db
      .prepare("SELECT source FROM source_adapter WHERE state = 'active' ORDER BY source")
      .all()
      .map((r) => r.source);
  }

  // 76 (3)/537：可移动来源＝已验收且不属旧三源。提交校验与设置读面出料同取此处。
  function movableSources() {
    const base = baseOrder('image');
    return availableSources().filter((source) => !base.includes(source));
  }

  function registerGalleryBoorus() {
    withTransaction(db, () => {
      db.exec(`DELETE FROM source_priority WHERE source='K';
        DELETE FROM source_adapter WHERE source='K'`);
      for (const source of galleryBoorus) registerNewSource(source);
    });
  }

  function registerNewSource(source) {
    const origin = firstPartyOrigin(source) ?? galleryBooruOrigin(source);
    withTransaction(db, () => {
      for (const dimension of DIMENSIONS) {
        const inserted = db.prepare(
          `INSERT INTO source_priority (dimension, source, position)
           SELECT ?, ?, COALESCE(MAX(position), -1) + 1 FROM source_priority WHERE dimension = ?
           ON CONFLICT (dimension, source) DO NOTHING`,
        ).run(dimension, source, dimension);
        if (inserted.changes && origin) {
          const current = orderFor(dimension);
          current.pop();
          const order = artistSites([...current, source]);
          const index = current.findIndex(key => dimension === 'image' || galleryBooruOrigin(source)
            ? order.indexOf(key) > order.indexOf(source) : galleryBooruOrigin(key));
          if (index >= 0) {
            current.splice(index, 0, source);
            writeOrder(dimension, current);
          }
        }
      }
      db.prepare(
        `INSERT INTO source_adapter (source, state, target_domain) VALUES (?, ?, ?)
         ON CONFLICT (source) DO NOTHING`,
      ).run(source, origin ? 'active' : 'pending_verification', origin);
    });
  }

  // 76 (3)/1091 (2)：调序校验——旧三源相对次序为不可破坏子序列；违反即拒绝（不静默规范化）。
  // 三维均取初始化使用的固定子序列。
  function assertPreservesBaseSubsequence(dimension, nextOrder) {
    const positions = baseOrder(dimension).map((s) => nextOrder.indexOf(s));
    if (positions.includes(-1)) {
      throw Object.assign(new Error('missing_base_source'), { status: 400 });
    }
    for (let i = 1; i < positions.length; i += 1) {
      if (positions[i] <= positions[i - 1]) {
        throw Object.assign(new Error('irreversible_subsequence'), { status: 400 });
      }
    }
  }

  // 调序（B10 将来接线；76 (2)：各维独立调整，互不联动——只写传入的 dimension）。
  function assertOrder(dimension, nextOrder, current) {
    if (!Array.isArray(nextOrder)) {
      throw Object.assign(new Error(`invalid_order:${dimension}`), { status: 400 });
    }
    assertPreservesBaseSubsequence(dimension, nextOrder);
    if (current.length !== nextOrder.length || !current.every((source) => nextOrder.includes(source))) {
      throw Object.assign(new Error('source_set_mismatch'), { status: 400 });
    }
  }

  function writeOrder(dimension, nextOrder) {
    const update = db.prepare('UPDATE source_priority SET position = ? WHERE dimension = ? AND source = ?');
    nextOrder.forEach((source, index) => update.run(index, dimension, source));
  }

  function reorder(dimension, nextOrder) {
    withTransaction(db, () => {
      if (dimension === 'tag') throw Object.assign(new Error('derived_tag_order'), { status: 400 });
      assertOrder(dimension, nextOrder, orderFor(dimension));
      writeOrder(dimension, nextOrder);
    });
  }

  // 三序整批的唯一合法性判定（本步只读）：返回将落盘的三序与提交动作。写入只能经由通过判定
  // 后拿到的 commit，每批判定一次；调用方须在得到它的同一同步过程（同一事务）内提交。
  function prepareReorder(orders) {
    const movable = movableSources();
    const fixed = (source) => !movable.includes(source);
    for (const dimension of DIMENSIONS) {
      const current = orderFor(dimension);
      const next = orders?.[dimension];
      assertOrder(dimension, next, current);
      const existingFixed = current.filter(fixed);
      if (next.filter(fixed).some((source, index) => source !== existingFixed[index])) {
        throw Object.assign(new Error(`unavailable_source_moved:${dimension}`), { status: 400 });
      }
    }
    const tag = tagOrder(orders.image);
    if (Object.hasOwn(orders, 'tag') && (!Array.isArray(orders.tag) || orders.tag.length !== tag.length
        || tag.some((source, index) => source !== orders.tag[index]))) {
      throw Object.assign(new Error('derived_tag_order'), { status: 400 });
    }
    const copy = () => ({ image: [...orders.image], name: [...orders.name], tag: [...tag] });
    const checked = copy();
    return {
      orders: copy(),
      commit: () => withTransaction(db, () => {
        const previousNames = orderFor('name');
        for (const dimension of DIMENSIONS) writeOrder(dimension, checked[dimension]);
        onNameOrder(previousNames, orderFor('name'));
        return checked;
      }),
    };
  }

  function reorderAll(orders) {
    return withTransaction(db, () => prepareReorder(orders).commit());
  }

  // 按维取「当前有效」的最高优先源（610 (1)：取序中当前可用的最高一源）。
  // isValid(source) 由调用方提供（如 work_source.status 非失效、适配器可用）。
  function pick(dimension, isValid) {
    for (const source of orderFor(dimension)) {
      if (isValid(source)) return source;
    }
    return null;
  }

  return { classifiedSources, orderFor, availableSources, movableSources, registerGalleryBoorus, registerNewSource, reorder, prepareReorder, reorderAll, pick };
}
