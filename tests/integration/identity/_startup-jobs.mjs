import { startStartupJobs } from '../../../src/server/wiring/startup-jobs.js';

export function start(f, publishIdentity, jobs = {}) {
  const idle = () => {};
  const resume = { resume: idle };
  startStartupJobs({
    db: f.db, library: f.services, identityRepo: f.repo, platformClient: f.clientFor,
    migration: { startupReady: Promise.resolve(true) },
    download: { start: idle }, backupDomain: { daily: { start: idle } },
    cacheGovernor: { sweep: idle, compress: idle },
    health: { runDueProbes: async () => {}, startProbeScheduler: idle },
    authorization: { prepareStartupPorts: async () => {}, pixivAuthorization: () => null },
    portObserver: {}, platformPool: { acquire: () => ({ wait: Promise.resolve(), hasEligible: false }) },
    publishPanel: idle, publishIdentity,
    startupRefresh: { startRound: idle }, crawlStartup: { register: idle }, crawlWiring: { runTasks: idle },
    dpyFoundation: { computation: resume }, similarityDomain: { drive: resume },
    ...jobs,
  });
}
