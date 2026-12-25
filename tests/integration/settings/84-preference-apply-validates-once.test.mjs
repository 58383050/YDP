// seq 84（F04）：偏好包应用前完成校验且零部分写入；排序写入与其他偏好在同一事务内同进同退。
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import {
  clearPrefs, createSharedApp, restorePriorities, seedSource, snapshotPrefsAndOrders,
} from './_app-process.mjs';

const PACKAGE = '/api/settings/preference-package';
const PRIORITIES = '/api/settings/source-priorities';
const NAME = ['X', 'Y', 'D', 'P', 'G', 'R34'];

let initialOrders;
const getApp = createSharedApp(before, after, {
  prefix: 'r275-84-once-',
  setup: ({ db }) => {
    seedSource(db, 'X', { state: 'active' });
    initialOrders = snapshotPrefsAndOrders(db).orders;
  },
});

beforeEach(() => {
  const { db } = getApp();
  clearPrefs(db);
  restorePriorities(db, initialOrders);
});

async function incomingOf(request) {
  const base = (await request('GET', PACKAGE)).body;
  return {
    ...base,
    preferences: { waterfall_columns: 6 },
    sourcePriorities: { ...base.sourcePriorities, name: NAME },
  };
}

test('84 应用与直接保存均在校验后一次提交并可回读', async () => {
  const { request } = getApp();
  const incoming = await incomingOf(request);
  const applied = await request('POST', `${PACKAGE}/apply`, {
    package: incoming,
    overwrite: ['sourcePriorities'],
  });
  assert.equal(applied.status, 200);
  assert.deepEqual(applied.body.applied, ['waterfall_columns', 'sourcePriorities']);
  assert.equal((await request('GET', '/api/ui-prefs/waterfall_columns')).body.value, '6');
  assert.deepEqual((await request('GET', PRIORITIES)).body.name, NAME);

  const saved = await request('PUT', PRIORITIES, incoming.sourcePriorities);
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.name, NAME);
});

test('84 非法排序在任何偏好写入前整批拒绝', async () => {
  const { db, request } = getApp();
  const incoming = await incomingOf(request);
  const beforeSnap = snapshotPrefsAndOrders(db);
  const invalid = {
    ...incoming,
    sourcePriorities: { ...incoming.sourcePriorities, tag: ['P', 'Y', 'D', 'G', 'R34', 'X'] },
  };
  const rejected = await request('POST', `${PACKAGE}/apply`, {
    package: invalid,
    overwrite: ['sourcePriorities'],
  });
  assert.equal(rejected.status, 400);
  assert.deepEqual(snapshotPrefsAndOrders(db), beforeSnap);
});

test('84 排序写入失败时同批偏好一并回滚', async () => {
  const { db, request } = getApp();
  const incoming = await incomingOf(request);
  const beforeOrders = (await request('GET', PRIORITIES)).body.name;
  db.exec(`CREATE TRIGGER reject_order BEFORE UPDATE ON source_priority
    WHEN NEW.dimension = 'name' BEGIN SELECT RAISE(ABORT, 'order write failed'); END`);
  try {
    const failed = await request('POST', `${PACKAGE}/apply`, {
      package: incoming,
      overwrite: ['sourcePriorities'],
    });
    assert.equal(failed.status, 500);
  } finally {
    db.exec('DROP TRIGGER IF EXISTS reject_order');
  }
  assert.equal(db.prepare("SELECT value FROM ui_pref WHERE key = 'waterfall_columns'").get(), undefined);
  assert.deepEqual((await request('GET', PRIORITIES)).body.name, beforeOrders);
});
