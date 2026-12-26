import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';
import { cookie } from './_gallery-accounts.mjs';

test('1097 reopening SQLite preserves paused credentials and deletion never targets Pixiv', context => {
  const directory = mkdtempSync(join(tmpdir(), 'r275-gallery-'));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'account.sqlite');
  const original = openDatabase(path);
  migrate(original);
  const pixiv = createAccountRepository(original).upsertAccount({
    platform: 'P', accountUid: 'alice', platformUsername: 'Alice', now: 10,
  });
  const initial = createGalleryAccounts(original, 'test');
  const { id } = initial.save(cookie);
  initial.enable(id, false);
  original.close();
  const reopened = openDatabase(path);
  try {
    const pool = createGalleryAccounts(reopened, 'test');
    assert.equal(pool.list()[0].enabled, false);
    assert.throws(() => pool.remove(pixiv), { status: 404 });
    assert.throws(() => pool.enable(pixiv, false), { status: 404 });
    pool.enable(id, true);
    const repo = createAccountRepository(reopened);
    assert.equal(repo.findActiveAccount('TWITTER', 'alice'), undefined);
    assert.ok(repo.loadCredential(id));
    pool.remove(id);
    assert.equal(repo.loadCredential(id), undefined);
    assert.equal(repo.findActiveAccount('P', 'alice').id, pixiv);
  } finally {
    reopened.close();
  }
});
