import { stage } from './scheduler.js';
import { pixivDetailFact } from './pixiv-detail-fact.js';

export function taskWrites(repository, taskId, rescanId, state, clock, stale) {
  const save = fn => stage('save', () => repository.enqueueWrite(() => {
    if (!stale()) return fn();
  }));

  // @state-holder Progress notifications are synchronous. Keep one outstanding
  // heartbeat per task and observe any failure at the fetch boundary.
  let heartbeat;
  let failure;
  function touch() {
    if (heartbeat || stale() || failure) return;
    heartbeat = save(() => {
      const now = clock();
      repository.touchTask(taskId, now);
      if (rescanId != null) repository.touchRescan(rescanId, now);
    }).catch(error => { failure = error; }).finally(() => { heartbeat = null; });
  }

  async function finishHeartbeat() {
    await heartbeat;
    if (failure) throw failure;
  }

  function persist() {
    const progressJson = stage('save', () => JSON.stringify(state));
    return save(() => {
      const now = clock();
      repository.updateTask(taskId, { progressJson, updatedAt: now });
      if (rescanId != null) repository.touchRescan(rescanId, now);
    });
  }

  async function fetched(source, records) {
    const append = (kind, detail) => repository.appendTaskEvent({ taskId, ts: clock(), kind, detail });
    const details = records.filter(record => record.onlineValidDetail !== undefined);
    let offset = 0;
    do {
      await save(() => {
        if (!offset) append('source_fetched', { source });
        for (const record of details.slice(offset, offset + 64)) {
          append('p_valid_detail', pixivDetailFact(record));
        }
      });
      offset += 64;
    } while (offset < details.length && !stale());
  }

  return { touch, finishHeartbeat, persist, fetched, save };
}
