// 719：移除画师文件夹时终止该画师有关的未完成下载任务（抓取任务终止见报告待依赖）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFixture, request, tick } from './_fixture.js';

test('719 终止该画师未完成任务，其他画师不受影响，已成任务不落历史', async (t) => {
  const f = downloadFixture(t);
  f.service.start();
  const own = await f.controls.request(request());
  const other = await f.controls.request(
    request({ artistId: 2, workId: 150385156, targetRelPath: '画师乙/150385156 p0 画师乙.jpg' }),
  );
  await tick();
  assert.equal(f.repo.getTask(own.task.id).status, 'running');
  const aborted = f.service.abortForArtist(1);
  assert.equal(aborted.aborted, 1);
  assert.equal(f.repo.getTask(own.task.id).status, 'aborted');
  assert.equal(f.repo.getTask(other.task.id).status, 'running', '其他画师任务继续');

  const pending = f.transfers.find((x) => x.task.id === own.task.id);
  pending.resolve({ bytes: Buffer.from([1]) });
  await tick();
  assert.equal(f.repo.getTask(own.task.id).status, 'aborted', '终止后迟到的结果不复活任务');
  assert.equal(f.service.history().length, 0);
});
