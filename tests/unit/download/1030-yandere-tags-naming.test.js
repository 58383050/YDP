// 1030（G02）：用户 2026-11-25 裁定 Y 站正式下载名为 yande.re <yid> <画师> <tags...>.<ext>。
// P/D 保持现格式；无标签回退不留尾随空格；非法字符经既有 toFolderName 清洗。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFileName, withFreeName } from '../../../src/server/download/naming.js';
import {
  dedupeName, parseImageName, identityOf, replaceArtistName,
} from '../../../src/server/library/naming.js';

test('1030 Y 站命名输出 yande.re <yid> <画师> <tags...>.<ext>', () => {
  assert.equal(
    downloadFileName({
      source: 'y', sourcePid: '1063243',
      tags: ['banana_oekaki', 'blue_archive', 'halo', 'leotard', 'nun', 'thighhighs', 'utazumi_sakurako', 'wet'],
      artistName: 'artist', ext: 'png',
    }),
    'yande.re 1063243 artist banana_oekaki blue_archive halo leotard nun thighhighs utazumi_sakurako wet.png',
  );
});

test('1030 Y 站无标签回退不留尾随空格', () => {
  assert.equal(downloadFileName({ source: 'y', sourcePid: '1063243', tags: [], artistName: 'x', ext: 'png' }), 'yande.re 1063243 x.png');
  assert.equal(downloadFileName({ source: 'y', sourcePid: '1063243', artistName: 'x', ext: 'png' }), 'yande.re 1063243 x.png');
});

test('1030 Y 站标签非法字符经既有清洗', () => {
  assert.equal(
    downloadFileName({ source: 'y', sourcePid: '1063243', tags: ['blue?archive'], artistName: 'x', ext: 'png' }),
    'yande.re 1063243 x blue_archive.png',
  );
});

test('1030 P 使用 gallery-dl 默认页名，原生 D 保留站点格式', () => {
  assert.equal(
    downloadFileName({ source: 'p', sourcePid: '102141408', pageIndex: 0, artistName: 'banana_oekaki', ext: 'png' }),
    '102141408_p0.png',
  );
  assert.equal(
    downloadFileName({ source: 'd', sourcePid: '12195340', artistName: 'bakoko', ext: 'png' }),
    'D_12195340 bakoko.png',
  );
});

test('1030 Y 站冲突去重保留编号与扩展名', () => {
  const taken = new Set(['yande.re 1063243 tags.png']);
  assert.equal(dedupeName('yande.re 1063243 tags.png', taken), 'yande.re 1063243 tags--dup-1.png');
  const dir = 'Audit';
  const free = withFreeName(`${dir}/yande.re 1063243 tags.png`, new Set(['yande.re 1063243 tags.png']));
  assert.equal(free, `${dir}/yande.re 1063243 tags--dup-1.png`);
});

test('1030 图库解析：新 Y 名 identityOf → Y/yid/pageIndex=null', () => {
  const parsed = parseImageName('yande.re 1063243 banana_oekaki blue_archive.png');
  assert.ok(parsed, '新 Y 名可解析');
  assert.equal(parsed.work, '1063243');
  assert.equal(parsed.page, null);
  assert.deepEqual(identityOf(parsed), { source: 'Y', sourcePid: '1063243', pageIndex: null });
});

test('1030 图库解析：冲突后缀 -N 识别为同一身份', () => {
  const parsed = parseImageName('yande.re 1063243 tags--dup-1.png');
  assert.ok(parsed, '冲突名可解析');
  assert.deepEqual(identityOf(parsed), { source: 'Y', sourcePid: '1063243', pageIndex: null });
  const idDedupe = parseImageName('yande.re 910--dup-1.jpg');
  assert.ok(idDedupe, '编号尾冲突名可解析');
  assert.deepEqual(identityOf(idDedupe), { source: 'Y', sourcePid: '910', pageIndex: null });
});

test('1030 旧格式解析不破（Y 旧名/D/P）', () => {
  assert.equal(parseImageName('1063243 Audit.jpg').work, '1063243');
  assert.equal(parseImageName('D_12195340 bakoko.png').work, 'D_12195340');
  assert.equal(parseImageName('102141408 p0 banana_oekaki.png').page, 0);
});

test('1030 replaceArtistName：新 Y 名替换匹配标签、保留前缀与其余标签', () => {
  assert.equal(
    replaceArtistName(
      'yande.re 1063243 old_name blue_archive halo.png',
      { oldNames: ['old_name'], standardName: '标准名' },
    ),
    'yande.re 1063243 标准名 blue_archive halo.png',
  );
});

test('1030 replaceArtistName：新 Y 名无匹配不改名', () => {
  assert.equal(
    replaceArtistName('yande.re 1063243 other_tag.png', { oldNames: ['old_name'], standardName: '标准名' }),
    null,
  );
  assert.equal(
    replaceArtistName('yande.re 1063243.png', { oldNames: ['old_name'], standardName: '标准名' }),
    'yande.re 1063243 标准名.png',
  );
});
