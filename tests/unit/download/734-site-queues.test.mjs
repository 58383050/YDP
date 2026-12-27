import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, tick } from './_fixture.js';

test('734 P at capacity does not hold Y or D, same-site FIFO stays intact', async t => {
  const f = downloadFixture(t, { concurrency: 1 });
  for (const [i, host] of ['i.pximg.net','i.pximg.net','files.yande.re','cdn.donmai.us'].entries()) {
    f.repo.createTask({ artistId: 1, workId: i+1, pageIndex: 0, url: 'https://' + host + '/' + i + '.jpg',
      ext: 'jpg', targetRelPath: '画师甲/' + i + '.jpg', runEpoch: 1, now: 1 });
  }
  f.service.start();
  try {
    assert.deepEqual(f.transfers.map(x => x.task.id), [1,3,4]);
  } finally {
    for (const transfer of f.transfers) { transfer.reject(new Error('offline')); await tick(); }
  }
  assert.equal(f.schedule.size, 4);
});
