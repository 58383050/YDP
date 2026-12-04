import { randomUUID } from 'node:crypto';
import { conflict, notFound } from '../errors.js';

// @state-holder import-request — scoped to the server instance and discarded on exit.
export function createImportQueue({ plan, hash, isBusy, snapshot, merge, complete, resume }) {
  let request;
  let running;
  let closing = false;
  const isImportPending = () => request?.state === 'queued' || request?.state === 'running';
  const isCurrent = preview => hash() === preview.previewHash;

  function prepareImport({ file }) {
    if (closing || isImportPending()) throw conflict('already_running');
    const { preview, ...input } = plan({ file });
    const requestId = randomUUID();
    request = { requestId, state: 'prepared', file, preview, input };
    return { requestId, preview };
  }

  function confirmImport({ requestId }) {
    if (!request || request.requestId !== requestId) throw notFound('request_not_found');
    if (closing || isImportPending()) throw conflict('already_running');
    if (request.state !== 'prepared') throw notFound('request_not_found');
    if (!isCurrent(request.preview)) {
      request = undefined;
      throw conflict('preview_stale');
    }
    request.state = 'queued';
    return { requestId, status: 'queued' };
  }

  function cancelImport({ requestId }) {
    if (!request || request.requestId !== requestId) throw notFound('request_not_found');
    if (request.state === 'running') throw conflict('import_running');
    const wasQueued = request.state === 'queued';
    if (!wasQueued && request.state !== 'prepared') throw notFound('request_not_found');
    request = { requestId, state: 'cancelled' };
    if (wasQueued) resume();
    return { status: 'cancelled' };
  }

  async function execute(current) {
    const { requestId } = current;
    let failure = 'import_write_failed';
    try {
      if (!isCurrent(current.preview)) {
        request = { requestId, state: 'failed', error: 'preview_stale' };
        return;
      }
      failure = 'import_snapshot_failed';
      snapshot();
      failure = 'import_write_failed';
      await merge(current.input);
      await complete();
      request = { requestId, state: 'done' };
    } catch (err) {
      request = {
        requestId,
        state: 'failed',
        error: err.message === 'import_conflict' ? 'import_conflict' : err.badRecord ? 'import_bad_record' : failure,
        detail: err.message,
        ...(err.badRecord && { badRecord: err.badRecord }),
      };
    } finally {
      if (!closing) resume();
    }
  }

  function drain() {
    if (closing || request?.state !== 'queued' || isBusy()) return running;
    request.state = 'running';
    running = execute(request).finally(() => { running = undefined; });
    return running;
  }

  function shutdown() {
    closing = true;
    if (request?.state === 'queued' || request?.state === 'prepared') {
      request = { requestId: request.requestId, state: 'cancelled' };
    }
    return running;
  }

  function importStatus() {
    if (!request) return { state: 'idle' };
    const { input: _input, ...status } = request;
    return structuredClone(status);
  }

  return { prepareImport, confirmImport, cancelImport, importStatus, isImportPending, drain, shutdown };
}
