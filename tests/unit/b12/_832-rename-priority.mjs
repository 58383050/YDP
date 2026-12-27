import { createPriorityResolver } from '../../../src/server/platform/priority.js';

// 只在改名用例的临时库中模拟已验收来源。非目标维度沿用真实序表。
export function prioritySeedForRename(db) {
  const priority = createPriorityResolver(db);
  priority.registerNewSource('K');
  db.prepare("UPDATE source_adapter SET state = 'active' WHERE source = 'K'").run();
  return {
    image: priority.orderFor('image'),
    name: priority.orderFor('name'),
    tag: priority.orderFor('tag'),
  };
}
