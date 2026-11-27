import assert from 'node:assert/strict';
import test from 'node:test';
import { importControls } from '../../../src/web/settings/import-model.js';

test('only the prepared preview offers confirmation; queued and running show progress', () => {
  assert.deepEqual(importControls({ state: 'prepared', file: 'A.sqlite' }, 'A.sqlite'), { confirm: true, cancel: true, prepare: true });
  assert.deepEqual(importControls({ state: 'queued' }, 'A.sqlite'), { confirm: false, cancel: true, prepare: false });
  assert.deepEqual(importControls({ state: 'running' }, 'A.sqlite'), { confirm: false, cancel: false, prepare: false });
});

test('editing the file leaves the old preview cancellable but blocks its confirmation', () => {
  const status = { state: 'prepared', file: 'A.sqlite' };
  assert.equal(importControls(status, 'B.sqlite').confirm, false);
  assert.equal(importControls(status, 'B.sqlite').cancel, true);
  assert.equal(importControls(status, 'A.sqlite').confirm, true);
});
