import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { validatePrefValue } from '../../../src/server/platform/ui-pref-catalog.js';
// [选择] 偏好设置包的唯一实现落点（本批待建）：settings 域，只依赖注入的 db／prefs／priority。
import { createPreferencePackage } from '../../../src/server/settings/preference-package.js';
import { DEFAULT_BINDINGS } from '../../../src/web/shell/hotkeys.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

const CHOSEN = {
  hd_preview_cache_max_bytes: 2 * 1024 * 1024,
  waterfall_hotkeys: { ...DEFAULT_BINDINGS, 'pageInput.submit': 'Space' },
  waterfall_masonry_layout: 'justified',
  waterfall_justified_base_width: 500,
  waterfall_thumb_sample: true,
  waterfall_show_reso: true,
  waterfall_full_img_preload: true,
  waterfall_preload_num: 3,
};
const REORDERED = {
  image: ['X', 'Y', 'P', 'D'],
  name: ['Y', 'X', 'D', 'P'],
  tag: ['Y', 'P', 'X', 'D'],
};

function environment(t) {
  const env = createWaterfallEnv(t);
  env.priority.registerNewSource('X');
  env.db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const pack = createPreferencePackage({ db: env.db, prefs: env.prefs, priority: env.priority });
  const snapshot = () => ({
    prefs: env.db.prepare('SELECT key, value FROM ui_pref ORDER BY key').all(),
    orders: env.db.prepare('SELECT * FROM source_priority ORDER BY dimension, position').all(),
  });
  return { ...env, pack, snapshot };
}

function save(env, key, value) {
  env.prefs.set(key, validatePrefValue(key, value));
}

// 导出方：写入全部可迁移偏好与一套合法的来源排序；返回经 JSON 往返的包（模拟落盘文件）。
function exported(t) {
  const source = environment(t);
  for (const [key, value] of Object.entries(CHOSEN)) save(source, key, value);
  source.priority.reorderAll(REORDERED);
  return { source, file: JSON.parse(JSON.stringify(source.pack.exportPreferences())) };
}

test('84 导出包带格式识别信息，经预览与明确应用后可迁移偏好和来源排序原样到达新环境', (t) => {
  const { source, file } = exported(t);
  assert.equal(typeof file.format, 'string');
  assert.equal(typeof file.formatVersion, 'number');
  const target = environment(t);
  target.pack.applyImport(file, { overwrite: ['sourcePriorities'] });
  for (const key of Object.keys(CHOSEN)) assert.equal(target.prefs.get(key), source.prefs.get(key), key);
  for (const dimension of ['image', 'name', 'tag']) {
    assert.deepEqual(target.priority.orderFor(dimension), REORDERED[dimension], dimension);
  }
});

test('84 导出排除作品／画师历史、本地原图、图库路径与登录凭据', (t) => {
  const env = environment(t);
  const accounts = createAccountRepository(env.db);
  const accountId = accounts.upsertAccount({
    platform: 'P', accountUid: 'uid-secret-9001', platformUsername: 'name-secret-9001', now: 1,
  });
  accounts.saveCredential(accountId, { cipher: 'CIPHER-SECRET-9001', iv: 'IV-SECRET-9001', now: 1 });
  const artistId = env.seed.artist();
  env.seed.work({ source: 'Y', sourcePid: '778899001', tags: ['secret_work_tag'] });
  env.seed.localFile({ artistId, relPath: 'secret-artist/secret-original.png' });
  env.prefs.set('waterfall_anchor', '778899001555');
  const text = JSON.stringify(env.pack.exportPreferences());
  for (const secret of [
    'uid-secret-9001', 'name-secret-9001', 'CIPHER-SECRET-9001', 'IV-SECRET-9001', '778899001',
    'secret_work_tag', 'secret-original', 'lib-root', 'lib-backup', 'waterfall_anchor',
  ]) {
    assert.ok(!text.includes(secret), secret);
  }
});

test('84 导入前校验格式与版本，不兼容的包预览和应用都拒绝且零写入', (t) => {
  const { file } = exported(t);
  const target = environment(t);
  const before = target.snapshot();
  for (const bad of [null, { ...file, format: 'other-format' }, { ...file, formatVersion: file.formatVersion + 1 }]) {
    assert.throws(() => target.pack.previewImport(bad), { status: 400 });
    assert.throws(() => target.pack.applyImport(bad), { status: 400 });
    assert.deepEqual(target.snapshot(), before);
  }
});

test('84 非法值或破坏固定相对次序的排序整包拒绝，不留部分写入', (t) => {
  const { file } = exported(t);
  const target = environment(t);
  const before = target.snapshot();
  const badValue = { ...file, preferences: { ...file.preferences, waterfall_preload_num: 99 } };
  const badOrder = {
    ...file,
    sourcePriorities: { ...file.sourcePriorities, tag: ['P', 'Y', 'D', 'X'] },
  };
  for (const bad of [badValue, badOrder]) {
    assert.throws(() => target.pack.applyImport(bad, { overwrite: ['sourcePriorities'] }), { status: 400 });
    assert.deepEqual(target.snapshot(), before);
  }
});

test('84 预览只读；冲突项逐项列出，未经明确选择不覆盖', (t) => {
  const { source, file } = exported(t);
  const target = environment(t);
  save(target, 'hd_preview_cache_max_bytes', 1024 * 1024);
  const kept = target.prefs.get('hd_preview_cache_max_bytes');
  const orders = target.priority.orderFor('image');
  const before = target.snapshot();

  const preview = target.pack.previewImport(file);
  assert.deepEqual(target.snapshot(), before);
  assert.deepEqual([...preview.conflicts].sort(), ['hd_preview_cache_max_bytes', 'sourcePriorities']);

  target.pack.applyImport(file);
  assert.equal(target.prefs.get('hd_preview_cache_max_bytes'), kept);
  assert.deepEqual(target.priority.orderFor('image'), orders);
  assert.equal(target.prefs.get('waterfall_hotkeys'), source.prefs.get('waterfall_hotkeys'));

  target.pack.applyImport(file, { overwrite: ['hd_preview_cache_max_bytes'] });
  assert.equal(target.prefs.get('hd_preview_cache_max_bytes'), source.prefs.get('hd_preview_cache_max_bytes'));
  assert.deepEqual(target.priority.orderFor('image'), orders);
});

test('84 包内未知项与非偏好项列为不支持，应用时不写入', (t) => {
  const { file } = exported(t);
  const target = environment(t);
  const tampered = {
    ...file,
    preferences: { ...file.preferences, waterfall_anchor: '123', platform_token: 'x' },
  };
  assert.deepEqual([...target.pack.previewImport(tampered).unsupported].sort(), ['platform_token', 'waterfall_anchor']);
  target.pack.applyImport(tampered, { overwrite: ['waterfall_anchor', 'platform_token'] });
  assert.equal(target.prefs.get('waterfall_anchor'), null);
  assert.equal(target.prefs.get('platform_token'), null);
});
