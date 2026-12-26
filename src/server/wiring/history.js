import { Worker } from 'node:worker_threads';
import { enqueueWrite } from '../db.js';
import { indexStoredCircles } from '../platform/works/metadata.js';

export async function restoreCircleIndex(db, onTags, signal, yieldBackground) {
  if (signal.aborted) return;
  const worker = new Worker(new URL('./history-worker.js', import.meta.url), {
    workerData: { historyFile: db.location() },
  });
  const stop = () => worker.terminate();
  signal.addEventListener('abort', stop, { once:true });
  try {
    await new Promise((resolve, reject) => {
      worker.once('error', reject);
      worker.once('exit', code => {
        if (code && !signal.aborted) reject(new Error(`history exit ${code}`));
        else resolve();
      });
      worker.on('message', async rows => {
        try {
          await yieldBackground();
          if (signal.aborted) return;
          await enqueueWrite(db, () => {
            if (!signal.aborted) indexStoredCircles(db, onTags, rows);
          });
          if (!signal.aborted) worker.postMessage(null);
        } catch (error) {
          reject(error);
          stop();
        }
      });
    });
  } finally {
    signal.removeEventListener('abort', stop);
  }
}
