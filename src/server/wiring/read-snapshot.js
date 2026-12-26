import { parentPort } from 'node:worker_threads';

// 同一请求只用一个 WAL 快照，结构化复制前即释放。
export function serveReads(db, read) {
  db.exec('PRAGMA cache_size = -65536; PRAGMA temp_store = MEMORY');
  function project(args) {
    db.exec('BEGIN');
    try {
      return read(args);
    } finally {
      db.exec('ROLLBACK');
    }
  }
  parentPort.on('message', args => {
    try {
      parentPort.postMessage({ result:project(args) });
    } catch (error) {
      parentPort.postMessage({ error });
    }
  });
}
