// Registers read-only, low-overhead background queue and state providers for
// stall.snapshot diagnostics without bloating main.js or routes.js.

export function attachServerContext(diagnostics, {
  crawlRepo = null,
  coverConnection = null,
  download = null,
  importDomain = null,
  migration = null,
  detailQueue = null,
} = {}) {
  if (!diagnostics?.registerContextProvider) return;

  if (crawlRepo) {
    diagnostics.registerContextProvider('rescanQueue', () => {
      const rows = typeof crawlRepo.listRescanByStatus === 'function'
        ? crawlRepo.listRescanByStatus(['queued', 'running', 'failed_retryable'])
        : [];
      let queued = 0;
      let running = 0;
      let failedRetryable = 0;
      const runningArtistIds = [];
      for (const row of rows) {
        if (row.status === 'queued') queued += 1;
        else if (row.status === 'running') {
          running += 1;
          if (runningArtistIds.length < 8) runningArtistIds.push(row.artist_id);
        } else if (row.status === 'failed_retryable') failedRetryable += 1;
      }
      return { queued, running, failedRetryable, total: rows.length, runningArtistIds };
    });

    diagnostics.registerContextProvider('crawlTasks', () => (
      typeof crawlRepo.countTasksByStatus === 'function'
        ? crawlRepo.countTasksByStatus(['queued', 'running', 'yielding'])
        : null
    ));
  }

  if (coverConnection) {
    diagnostics.registerContextProvider('coverQueue', () => (
      coverConnection.provider?.isConnected?.() ? coverConnection.queueStats() : { connected: false }
    ));
  }

  if (detailQueue && typeof detailQueue.status === 'function') {
    diagnostics.registerContextProvider('detailQueue', () => {
      const state = detailQueue.status();
      return { running: state.running, waiting: state.waiting };
    });
  }

  if (download && typeof download.panel === 'function') {
    diagnostics.registerContextProvider('download', () => {
      const panel = download.panel();
      return {
        running: Array.isArray(panel?.running) ? panel.running.length : 0,
        queued: Array.isArray(panel?.queued) ? panel.queued.length : 0,
      };
    });
  }

  if (importDomain || migration) {
    diagnostics.registerContextProvider('gates', () => ({
      importPending: Boolean(importDomain?.isImportPending?.()),
      saveHeld: Boolean(migration?.isSaveHeld?.()),
    }));
  }
}
