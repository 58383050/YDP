// 纯函数单元测试（§9.1 唯一例外：纯函数直接传参）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ILLEGAL_CHAR_MAP,
  toFolderName,
  parseImageName,
  isRotationSidecar,
  rotationSidecarOf,
  isImageFileName,
  dedupeName,
  replaceArtistName,
} from '../../../src/server/library/naming.js';

test('592 界面显示来源原名，本地目录名替换非法字符，替换表可核、映射可追溯', () => {
  const source = 'A<B>C:D"E/F\\G|H?I*J';
  const r = toFolderName(source);
  assert.equal(r.sourceName, source, '界面展示来源原名，不被改写');
  assert.equal(r.localName, 'A_B_C_D_E_F_G_H_I_J');
  assert.equal(r.replacements.length, 9);
  for (const rep of r.replacements) {
    assert.equal(ILLEGAL_CHAR_MAP[rep.from], rep.to, '替换表是唯一出处，可核');
  }
  // 原名与本地名映射可追溯：逐项位置 + 字符 + 目标。
  assert.equal(r.replacements[0].from, '<');
  assert.equal(r.replacements[0].at, 1);
  assert.equal(toFolderName('正常画师').localName, '正常画师');
  assert.equal(toFolderName('正常画师').replacements.length, 0);
});

test('566 文件名含旧名或已知旧别名时更新为标准名；无画师名则追加', () => {
  // (1) 含旧名 / 已知旧别名 → 标准名
  assert.equal(
    replaceArtistName('144510338 p0 OldName.jpg', { oldNames: ['OldName'], standardName: '标准名' }),
    '144510338 p0 标准名.jpg',
  );
  assert.equal(
    replaceArtistName('D_10704654 OldAlias.png', { oldNames: ['OldAlias'], standardName: '标准名' }),
    'D_10704654 标准名.png',
  );
  for (const name of ['555 p0 artist-2.jpg', '555 p0 artist-2-1.jpg', 'D_888 artist-2.jpg']) {
    assert.equal(
      replaceArtistName(name, { oldNames: ['artist-2'], standardName: 'new-name' }),
      name.replace(/artist-2(?:-1)?/, 'new-name'),
    );
  }
  // (2) 无画师名 → 追加标准名
  assert.equal(
    replaceArtistName('144510338 p0.jpg', { oldNames: [], standardName: '标准名' }),
    '144510338 p0 标准名.jpg',
  );
  // 已是标准名 / 归属不确定 → 返回 null（调用方不动）
  assert.equal(
    replaceArtistName('144510338 p0 标准名.jpg', { oldNames: [], standardName: '标准名' }),
    null,
  );
  assert.equal(
    replaceArtistName('99999 p0 别的画师.jpg', { oldNames: ['OldName'], standardName: '标准名' }),
    null,
  );
});

test('566 旋转记录随改名同步更新，其他文件字节不变', () => {
  const img = '150385156 p0 OldName.jpg';
  assert.equal(isRotationSidecar(rotationSidecarOf(img)), true);
  assert.equal(rotationSidecarOf(img), '150385156 p0 OldName.jpg.rot');
  const newImg = replaceArtistName(img, { oldNames: ['OldName'], standardName: '标准名' });
  // 旋转记录随主文件改名同步：新名 + 同一 .rot 边车。
  assert.equal(rotationSidecarOf(newImg), '150385156 p0 标准名.jpg.rot');
  // (4) 非图片元数据文件不参与改名（返回 null）。
  assert.equal(replaceArtistName('_name_history.md', { oldNames: [], standardName: '标准名' }), null);
  assert.equal(isImageFileName('_name_history.md'), false);
});

test('572/573 文件名解析：可解析且可靠匹配的作品标识，无法归属的图片列为待人工核对', () => {
  const good = parseImageName('144510338 p0 1s44c.jpg');
  assert.equal(good.work, '144510338');
  assert.equal(good.page, 0);
  assert.equal(good.artist, '1s44c');
  assert.equal(good.ext, 'jpg');
  const danbooru = parseImageName('D_10704654 2gong_(9ujin_).png');
  assert.equal(danbooru.work, 'D_10704654');
  assert.equal(danbooru.artist, '2gong_(9ujin_)');
  // 无法可靠解析的图片：parse 为 null，但仍被识别为图片（573 人工核对清单）。
  assert.equal(parseImageName('乱码.jpg'), null);
  assert.equal(isImageFileName('乱码.jpg'), true);
  // 旋转记录边车不是图片。
  assert.equal(parseImageName('150385156 p0 1s44c.jpg.rot'), null);
});

test('565/593 同名冲突按原始编号＋页码＋格式构造唯一名，不覆盖既有文件', () => {
  const taken = new Set(['150385156 p0 标准名.jpg', '150385156 p0 标准名-1.jpg']);
  const unique = dedupeName('150385156 p0 标准名.jpg', taken);
  assert.equal(taken.has(unique), false, '不覆盖既有文件');
  assert.match(unique, /^150385156 p0 标准名-2\.jpg$/, '保留编号/页码/格式与新画师名');
  assert.equal(dedupeName('a.jpg', new Set()), 'a.jpg');
  assert.equal(dedupeName('a.jpg', new Set(['a.jpg'])), 'a-1.jpg');
});

test('1030 Y 站多标签画师改名：替换匹配标签、保留前缀与其余标签', () => {
  // (1) 多标签替换匹配标签，保留 yande.re <yid> 前缀与其余标签
  assert.equal(
    replaceArtistName(
      'yande.re 1063243 utazumi_sakurako blue_archive halo.png',
      { oldNames: ['utazumi_sakurako'], standardName: '标准名' },
    ),
    'yande.re 1063243 标准名 blue_archive halo.png',
  );
  // (2) 旧别名命中
  assert.equal(
    replaceArtistName(
      'yande.re 1063243 old_alias blue_archive.png',
      { oldNames: ['old_alias'], standardName: '标准名' },
    ),
    'yande.re 1063243 标准名 blue_archive.png',
  );
  // (3) 无匹配标签返回 null（不改名）
  assert.equal(
    replaceArtistName(
      'yande.re 1063243 other_tag blue_archive.png',
      { oldNames: ['old_name'], standardName: '标准名' },
    ),
    null,
  );
  // (4) 无标签 Y 名追加标准名
  assert.equal(
    replaceArtistName('yande.re 1063243.png', { oldNames: ['old_name'], standardName: '标准名' }),
    'yande.re 1063243 标准名.png',
  );
  // (5) 合法独立标签即使带 -N 也不按去重后缀猜身份；没有精确画师标签就不改名。
  assert.equal(
    replaceArtistName(
      'yande.re 1063243 blue_archive utazumi_sakurako-1.png',
      { oldNames: ['utazumi_sakurako'], standardName: '标准名' },
    ),
    null,
  );
  // (6) 已是标准名不重复改
  assert.equal(
    replaceArtistName(
      'yande.re 1063243 标准名 blue_archive.png',
      { oldNames: ['old_name'], standardName: '标准名' },
    ),
    null,
  );
});

test('1030 Y 站解析：<rest> 拆为标签表，artist 为 null', () => {
  const parsed = parseImageName('yande.re 1063243 utazumi_sakurako blue_archive halo.png');
  assert.equal(parsed.host, 'yande.re');
  assert.equal(parsed.work, '1063243');
  assert.equal(parsed.artist, null, 'Y 文法画师名是标签之一，artist 段为 null');
  assert.deepEqual(parsed.tags, ['utazumi_sakurako', 'blue_archive', 'halo']);
  const noRest = parseImageName('yande.re 1063243.png');
  assert.equal(noRest.artist, null);
  assert.deepEqual(noRest.tags, []);
});
