import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './_refresh-helpers.js';

test('594 one pages/detail request per distinct PID preserves 203 page order and fresh revisits', async t => {
  const page = (width) => ({ urls: { original: 'https://i.pximg.net/a.jpg' }, width, height: 10 });
  const { records, fakeP, pool } = await setup(t, { illustPages: { 7: [page(20), page(30)] } });
  const read = ids => records.fetchIllustRecords('P', '777', ids, '777');
  const rows = await read([7, '7', 7]);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].pages.map(p => p.resolution), ['20x10', '30x10']);
  assert.equal(fakeP.requests.length, 2);
  assert.deepEqual(pool.calls.map(task => task.batchCount), [1, 1]);
  fakeP.state.illustPages[7] = [page(50)];
  assert.equal((await read(['7']))[0].pages[0].resolution, '50x10');
});
