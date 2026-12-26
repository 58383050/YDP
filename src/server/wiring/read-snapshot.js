import { parentPort } from 'node:worker_threads';
import { withReadSnapshot } from '../db.js';

export function serveReads(db, read) {
  parentPort.on('message', args => {
    try {
      parentPort.postMessage({ result: withReadSnapshot(db, () => read(args)) });
    } catch (error) {
      parentPort.postMessage({ error });
    }
  });
}
