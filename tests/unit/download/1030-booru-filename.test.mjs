import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFileName } from '../../../src/server/download/naming.js';
import { parseFileWork } from '../../../src/server/library/naming.js';

const sites = [
  ['Y', 'yande.re', 'yandere'], ['D', 'danbooru', 'danbooru'],
  ['G', 'gelbooru', 'gelbooru'], ['R34', 'rule34', 'rule34'], ['S', 'sakugabooru', 'sakugabooru'],
];

for (const [source, prefix, legacy] of sites) {
  const identity = { source, sourcePid: '731', pageIndex: null };
  const old = legacy + '_731_0123456789abcdef0123456789abcdef.png';
  const expected = prefix + ' 731 a+b artist_name series_(ver.2) z-2.png';
  for (const gallery of [true, false]) {
    test('71/1030 ' + source + ' 未分类全留、合法字符与排序，gallery=' + gallery, () => {
      const name = downloadFileName({
        source: source.toLowerCase(), sourcePid: '731', ext: 'png', artistName: 'artist_name',
        tags: ['z-2', 'series (ver.2)', 'artist_name', 'a+b'],
        galleryName: gallery ? [old] : undefined,
      });
      assert.equal(name, expected);
    });
  }
  test('1030 ' + source + ' 新名独立解析，不把同号作品归给 Y', () => {
    assert.deepEqual(parseFileWork(expected), identity);
  });
  test('1030 ' + source + ' 旧 gallery 名仅作身份依据', () => {
    assert.deepEqual(parseFileWork(old), identity);
  });
}

for (const source of ['D', 'G', 'S', 'R34']) {
  test('1030 旧短前缀 ' + source + ' 保留原站与编号', () => {
    assert.deepEqual(parseFileWork(source + '_731 Artist.jpg'),
      { source, sourcePid: '731', pageIndex: null });
  });
}

for (const extra of [0, 1]) {
  test('1030 UTF-8 全名 ' + (240 + extra) + ' 字节，含分隔符与扩展名', () => {
    const stem = 'yande.re 731 A';
    const tag = '画'.repeat(70) + 'x'.repeat(240 - Buffer.byteLength(stem + ' .webp') - 210 + extra);
    const full = stem + ' ' + tag + '.webp';
    assert.equal(Buffer.byteLength(full), 240 + extra);
    assert.equal(downloadFileName({ source: 'y', sourcePid: '731', artistName: 'A',
      tags: [tag], ext: 'webp' }), extra ? stem + '.webp' : full);
  });
}

test('1030 首个标签本身超限也不能切开字符或突破上限', () => {
  const name = downloadFileName({ source: 'y', sourcePid: '731', artistName: '画'.repeat(80),
    tags: [], ext: 'png' });
  assert.equal(name, 'yande.re 731.png');
});
