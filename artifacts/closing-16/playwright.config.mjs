import { fileURLToPath } from 'node:url';
import base from '../../playwright.config.js';

// The selected specs start and close their own application servers.
const { webServer, ...config } = base;
export default {
  ...config,
  testDir: fileURLToPath(new URL('../../tests/e2e', import.meta.url)),
};
