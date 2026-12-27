const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {source}=require('./browser.cjs');
const helpers=vm.runInNewContext(fs.readFileSync('src/scope.js','utf8')+'\n({preferences,onFeed,isDetailRoute})');

test('only desktop Home, chronological and default feeds are in scope',()=>{
  for (const path of ['/','/?sk=h_chr','/?sk=h_nor','/?ref=logo','/?sk=h_chr&ref=bookmarks']) {
    assert.equal(helpers.onFeed(new URL(path,'https://www.facebook.com')),true,path);
  }
  for (const path of ['/groups/4','/posts/3','/messages/','/profile.php','/reel/1','/watch/','/marketplace/',
    '/settings','/?story_fbid=34','/?sk=groups','/?v=1','/search/?q=test','/login/','/photo/']) {
    assert.equal(helpers.onFeed(new URL(path,'https://www.facebook.com')),false,path);
  }
  for (const origin of ['http://www.facebook.com','https://facebook.com.example.org','https://m.facebook.com','https://messenger.com']) {
    assert.equal(helpers.onFeed(new URL(origin)),false,origin);
  }
});

test('settings use an allowlist and clamp width',()=>{
  const input={width:320,density:'dense',theme:'dark',media:0,manual:false,comments:'yes',videoQuality:'auto',extra:1};
  const result=helpers.preferences(input);
  assert.deepEqual({...result},{enabled:true,layout:true,filters:true,virtual:true,background:true,telemetry:true,prefetch:true,debug:false,
    media:true,manual:false,comments:true,width:500,density:'normal',theme:'dark',videoQuality:'auto'});
  assert.equal(helpers.preferences({width:1200}).width,900);
  assert.equal(helpers.preferences(null).width,680);
});

test('build keeps the manager update URLs, version, no grants and no frames',()=>{
  const meta=source.split('// ==/UserScript==')[0];
  const expected='https://raw.githubusercontent.com/mikele-1105/facebook-lite/main/facebook-lite.user.js';
  assert.equal(meta.match(/@version\s+(\S+)/)[1],require('../package.json').version);
  assert.equal(meta.match(/@updateURL\s+(\S+)/)[1],expected);
  assert.equal(meta.match(/@downloadURL\s+(\S+)/)[1],expected);
  assert.match(meta,/@grant\s+none/);
  assert.match(meta,/@noframes/);
  assert.doesNotMatch(source,/document\.cookie|XMLHttpRequest|\bfetch\s*\(|new WebSocket|\.innerHTML\s*=/);
});

test('detail routes allow a background feed without becoming Home routes',()=>{
  for(const path of ['/name.id/posts/pfbidABC?x=1','/reel/123/','/groups/g.name/permalink/123/']) {
    const url=new URL(path,'https://www.facebook.com');
    assert.ok(helpers.isDetailRoute(url));
    assert.ok(!helpers.onFeed(url));
  }
  for(const path of ['/posts/2','/reels/1','/reel/1/watch','/groups/123/','/messages/t/123','https://example.com/reel/1/']) {
    assert.ok(!helpers.isDetailRoute(new URL(path,'https://www.facebook.com')));
  }
});
