import test from 'node:test';
import assert from 'node:assert/strict';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';
import { artistUrl } from '../../../src/server/platform/firstparty.js';
import { parseHomepageUrl } from '../../../src/server/platform/profile.js';
import { workLinkOf } from '../../../src/server/platform/source-url.js';
import { resolveStandardName } from '../../../src/server/identity/names.js';

test('835 alias normalization and scoped work identity', () => {
  assert.deepEqual(workLinkOf('twitter.com/user/status/123'),workLinkOf('https://x.com/i/web/status/123'));
  assert.notDeepEqual(workLinkOf('skeb.jp/@a/works/1'),workLinkOf('skeb.jp/@b/works/1'));
  assert.equal(workLinkOf('https://x.com@other.test/a/status/123'),null);
  assert.equal(parseHomepageUrl('https://bsky.app/profile/art.test/post/abc','https://bsky.app'),null);
  assert.equal(parseHomepageUrl('https://x.com:8888/art','https://x.com'),null);
  assert.equal(resolveStandardName({twitter:'X',y:'Y'},['TWITTER']).name,'Y');
  assert.equal(resolveStandardName({twitter:'X'}).name,'X');
});

test('835 reject marked previews, non-originals and video poster frames', async () => {
  const catalog = createGalleryCatalog(async function* () {
    for (const flags of [{is_preview:true},{is_original:false},{type:'video'},{media:{type:'gifv'}},
      {content_category:'thumb'},{original:{is_movie:true}},{extension:'mp4'}]) {
      yield {index:73,username:'art',file_url:'https://cdn.test/frame.jpg',...flags};
    }
  },'DEVIANTART');
  assert.deepEqual((await catalog('art')).works,[]);
});

test('835 Newgrounds excludes author comment embeds and Lofter excludes video posts', async () => {
  const gallery = createGalleryCatalog(async function* () {
    const post = {user:'art',slug:'sky',comment_html:'<img src=https://cdn.test/embed.jpg>'};
    yield {...post,num:0,file_url:'https://cdn.test/main.png'};
    const image = 'https://cdn.test/page.jpg';
    yield {...post,num:1,image,file_url:image};
    yield {...post,num:2,image,file_url:'https://cdn.test/embed.jpg'};
  },'NEWGROUNDS');
  assert.deepEqual((await gallery('art')).works.map(work=>work.sourcePid),['art~sky!0','art~sky!1']);
  const blog = createGalleryCatalog(async function* () {
    yield {blogInfo:{blogId:10},blog_name:'art',id:255,type:4,file_url:'https://cdn.test/frame.jpg'};
  },'LOFTER');
  assert.deepEqual((await blog('art')).works,[]);
});

test('835 malformed work keys never leave the site and a mismatched post is not an empty success', async () => {
  let count = 0;
  const catalog = createGalleryCatalog(async function* () {
    count++;
    yield {id:'12',user_id:31,num:1,file_url:'https://cdn.test/a.png'};
  },'BILIBILI');
  for (const target of ['id:../12','id:https://fanbox.cc','31/../other','id:31!1!2']) {
    assert.equal((await catalog(target)).ok,false);
  }
  assert.equal(count,0);
  assert.equal((await catalog('id:31')).ok,false);
  assert.equal(count,1);
});

test('835 blocks non-personal danboorubot twitter handle', () => {
  assert.equal(artistUrl('TWITTER', 'danboorubot'), null);
  assert.equal(artistUrl('TWITTER', 'DanbooruBot'), null);
  assert.equal(parseHomepageUrl('https://twitter.com/danboorubot', 'https://x.com'), null);
  assert.equal(parseHomepageUrl('https://x.com/DanbooruBot/media', 'https://x.com'), null);
  assert.deepEqual(parseHomepageUrl('https://x.com/lynnlansu40', 'https://x.com'), {
    platform: 'TWITTER',
    stableUid: 'lynnlansu40',
  });
});
