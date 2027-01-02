import { parentPort } from 'node:worker_threads';
import { withReadSnapshot } from '../db.js';

export function serveReads(open, project = value => value) {
  // @state-holder Each worker owns its connection until termination.
  let reader;
  parentPort.on('message', args => {
    try {
      reader ??= open();
      const { db, read } = reader;
      const snapshot = withReadSnapshot(db, () => read(args));
      parentPort.postMessage({ result: project(snapshot) });
    } catch (error) {
      parentPort.postMessage({ error });
    }
  });
}
