import { parentPort } from 'node:worker_threads';
import { withReadSnapshot } from '../db.js';

export function serveReads(open) {
  // @state-holder Each worker owns its connection until termination.
  let reader;
  parentPort.on('message', args => {
    try {
      reader ??= open();
      const { db, read } = reader;
      parentPort.postMessage({ result: withReadSnapshot(db, () => read(args)) });
    } catch (error) {
      parentPort.postMessage({ error });
    }
  });
}
