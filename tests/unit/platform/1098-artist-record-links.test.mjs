import assert from 'node:assert/strict';
import test from 'node:test';
import { externalLinksOfHtml } from '../../../src/server/platform/artist-record-links.js';

const pixiv = 'https://www.pixiv.net/users/610';
const links = (html) => externalLinksOfHtml(html).sort();

test('1098 C28-05 a real anchor href is an external link', () => {
  assert.deepEqual(links(`<a href="${pixiv}">artist</a>`), [pixiv]);
  assert.deepEqual(links(`<A HREF='${pixiv}'>artist</A>`), [pixiv]);
  assert.deepEqual(links(`<a class="x" href=${pixiv} rel="me">artist</a>`), [pixiv]);
});

test('1098 C28-05 only the first href of one start tag is read', () => {
  assert.deepEqual(links('<a href="https://a.example/" href="https://b.example/">x</a>'), ['https://a.example/']);
});

test('1098 C28-05 prefixed attribute names are not hrefs', () => {
  assert.deepEqual(links('<div data-href="https://www.pixiv.net/users/610">Text only</div>'), []);
  assert.deepEqual(links('<div x-href="https://www.pixiv.net/users/610">Text only</div>'), []);
  assert.deepEqual(links('<a data-href="https://www.pixiv.net/users/610">Text only</a>'), []);
});

test('1098 C28-05 an anchor inside an HTML comment is not a link', () => {
  assert.deepEqual(links(`<!-- old profile: <a href="${pixiv}">former</a> -->`), []);
  assert.deepEqual(links(`<!--<a href="${pixiv}">x</a>--><a href="https://b.example/">y</a>`), ['https://b.example/']);
});

test('1098 C28-05 href text inside another attribute value is not a link', () => {
  assert.deepEqual(links(`<div title="see href='${pixiv}'">Text only</div>`), []);
  assert.deepEqual(links(`<div data-note="href=${pixiv}">Text only</div>`), []);
  assert.deepEqual(links(`<img alt="<a href='${pixiv}'>" src="/x.png">`), []);
});

test('1098 C28-05 escaped markup is text, not a link', () => {
  assert.deepEqual(links(`<pre>&lt;a href="${pixiv}"&gt;link&lt;/a&gt;</pre>`), []);
  assert.deepEqual(links(`<p>&amp;lt;a href="${pixiv}"&amp;gt;</p>`), []);
});

test('1098 C28-05 raw text element content is not parsed as markup', () => {
  assert.deepEqual(links(`<script>var s = '<a href="${pixiv}">';</script>`), []);
  assert.deepEqual(links(`<style>/* <a href="${pixiv}"> */</style>`), []);
  assert.deepEqual(links(`<title>&lt;a href="${pixiv}"&gt;</title>`), []);
  assert.deepEqual(links(`<textarea><a href="${pixiv}"></textarea>`), []);
});

test('1098 C28-05 a closing tag and a bare less-than are not start tags', () => {
  assert.deepEqual(links(`</a href="${pixiv}">`), []);
  assert.deepEqual(links(`< 3 and href="${pixiv}"`), []);
});

test('1098 C28-05 an unclosed anchor start tag is not a link', () => {
  assert.deepEqual(links(`<p>Profile</p><a href="${pixiv}"`), []);
  assert.deepEqual(links(`<a href="${pixiv}"`), []);
  assert.deepEqual(links(`<a href=${pixiv}`), []);
});

test('1098 C28-05 non-http hrefs are not identity evidence', () => {
  assert.deepEqual(links('<a href="/users/610">relative</a>'), []);
  assert.deepEqual(links('<a href="//www.pixiv.net/users/610">scheme-relative</a>'), []);
  assert.deepEqual(links('<a href="mailto:artist@example.com">mail</a>'), []);
  assert.deepEqual(links('<a href="ftp://example.com/users/610">ftp</a>'), []);
  assert.deepEqual(links('<a href="javascript:void(0)">js</a>'), []);
});

test('1098 C28-05 credentials and malformed hrefs are not identity evidence', () => {
  assert.deepEqual(links('<a href="https://user:pass@www.pixiv.net/users/610">creds</a>'), []);
  assert.deepEqual(links('<a href="https://www.pixiv.net/users/610%zz">bad percent</a>'), []);
  assert.deepEqual(links('<a href="https://exa mple.com/users/610">space</a>'), []);
  assert.deepEqual(links('<a href="https://">no host</a>'), []);
});

test('1098 C28-05 entities in a real href are decoded and duplicates collapse', () => {
  assert.deepEqual(links('<a href="https://example.com/?a=1&amp;b=2">x</a>'), ['https://example.com/?a=1&b=2']);
  assert.deepEqual(links(`<a href="${pixiv}">a</a><a href="${pixiv}">b</a>`), [pixiv]);
});
