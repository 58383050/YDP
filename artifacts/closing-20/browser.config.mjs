import project from '../../playwright.config.js';
const { webServer, ...config } = project;
export default { ...config, testDir: '../../tests/e2e', reporter: 'list' };
