import config from '../../playwright.config.js';

export default {
  testDir: '../../tests/e2e',
  projects: config.projects,
  workers: 1,
};
