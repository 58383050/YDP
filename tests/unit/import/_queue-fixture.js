import { createImportQueue } from '../../../src/server/import/queue.js';

export function fixture(overrides = {}) {
  const events = [];
  const queue = createImportQueue({
    plan: () => ({ preview: { previewHash: 'current' } }),
    hash: () => 'current',
    isBusy: () => false,
    snapshot: () => { events.push('snapshot'); },
    merge: () => { events.push('merge'); },
    complete: () => { events.push('complete'); },
    resume: () => { events.push('resume'); },
    ...overrides,
  });
  return { queue, events };
}
