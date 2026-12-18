import { openDatabase, migrate } from '../../../src/server/db.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';

export function fixture(context, probe = async () => 'valid') {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const load = check => createGalleryAccounts(db, 'test-key', check);
  return { db, pool: load(probe), load };
}

export const cookie = { platform: 'TWITTER', accountUid: 'alice', credential: '# Netscape HTTP Cookie File\n' +
  '.example.com\tTRUE\t/\tTRUE\t0\tother\tleak\n#HttpOnly_.x.com\tTRUE\t/\tTRUE\t0\tauth_token\tsecret' };
