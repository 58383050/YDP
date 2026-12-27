import { Worker } from 'node:worker_threads';

export function createViewReader({ dbFile, libraryRoot }, signal) {
  return readPort('./view-worker.js', { dbFile, libraryRoot }, signal, true);
}

export function createPanelReader(dbFile, signal) {
  const read = readPort('./panel-worker.js', { dbFile }, signal);
  return {
    list: read,
    failures: () => read('failures'),
  };
}

// @state-holder 每条通道按提交顺序响应。侧栏查询不能占用首屏读取线程。
function readPort(entry, workerData, signal, eager = false) {
  let worker;
  const pending = new Set();

  function close(reason) {
    for (const { reject } of pending) reject(reason);
    pending.clear();
    const previous = worker;
    worker = null;
    previous?.terminate();
  }

  function open() {
    const reader = new Worker(new URL(entry, import.meta.url), {
      workerData,
    });
    reader.on('message', ({ result, error }) => {
      if (reader !== worker) return;
      const ticket = pending.values().next().value;
      pending.delete(ticket);
      if (error) ticket.reject(error);
      else ticket.resolve(result);
    });
    reader.once('error', error => {
      if (worker === reader) close(error);
    });
    reader.once('exit', code => {
      if (worker === reader) close(new Error(entry + ' exited ' + code));
    });
    return reader;
  }

  // Overlap the first read-only connection with desktop browser startup.
  if (eager && !signal.aborted) worker = open();
  signal.addEventListener('abort', () => close(signal.reason), { once:true });
  return async args => {
    signal.throwIfAborted();
    worker ??= open();
    const ticket = Promise.withResolvers();
    worker.postMessage(args);
    pending.add(ticket);
    return ticket.promise;
  };
}
