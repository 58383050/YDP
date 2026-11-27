import './r30-revert-hook.mjs';
import { pathToFileURL } from 'node:url';
await import(pathToFileURL('tests/unit/waterfall/1041-verify-retry.test.js').href);
