const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../src/media.js'), 'utf8');

function medium(localName = 'video', attrs = {}) {
  return {
    localName, attrs, paused:true, readyState:4,
    getAttribute(key) { return attrs[key] ?? null; },
    setAttribute(key, value) { attrs[key] = value; },
    removeAttribute(key) { delete attrs[key]; },
    pause() { this.paused = true; },
    closest() { return false; },
    getBoundingClientRect() { return {left:0,right:50,top:0,bottom:50}; }
  };
}

function setup(videoQuality = '720') {
  let clock = 100, notify;
  const observed = new Set(), handlers = new Map();
  const video = medium('video', {preload:'metadata',autoplay:'',src:'fixture.mp4'});
  const img = medium('img', {loading:'eager'});
  const post = {
    nodes:[video, img], contains(node) { return this.nodes.includes(node); },
    querySelectorAll() { return this.nodes; },
    addEventListener(type, fn) { handlers.set(type, fn); },
    removeEventListener(type, fn) { if (handlers.get(type) === fn) handlers.delete(type); }
  };
  const module = vm.runInNewContext(source + '\nmediaModule', {
    document:{hidden:false}, performance:{now:()=>clock}, isProtected: node => node.protected,
    IntersectionObserver:class {
      constructor(fn) { notify = fn; }
      observe(node) { observed.add(node); }
      unobserve(node) { observed.delete(node); }
      disconnect() { observed.clear(); }
    }
  })(post, {videoQuality});
  function emit(type, options = {}) {
    if (type === 'play') video.paused = false;
    handlers.get(type)?.({type, currentTarget:post, target:video, isTrusted:true, ...options});
  }
  return {post, video, img, module, observed, handlers, emit,
    advance:ms=>clock+=ms, visible:flag=>notify([{target:video,isIntersecting:flag}])};
}

test('scans only in-scope media, restores original attributes and preserves site changes', () => {
  const {post, video, img, module, observed, handlers} = setup();
  const chat = medium('video',{autoplay:''});
  chat.protected = true;
  chat.paused = false;
  post.nodes.push(chat);
  video.paused = false;
  module.scan(post);
  module.scan(post);
  assert.deepEqual([...observed], [video]);
  assert.deepEqual(video.attrs, {preload:'none', src:'fixture.mp4'});
  assert.equal(video.paused, true);
  assert.equal(img.attrs.loading, 'lazy');
  assert.equal(chat.paused, false);
  assert.deepEqual(chat.attrs, {autoplay:''});
  video.attrs.preload = 'auto';
  module.stop();
  assert.deepEqual(video.attrs, {autoplay:'', preload:'auto', src:'fixture.mp4'});
  assert.equal(img.attrs.loading, 'eager');
  assert.equal(handlers.size + observed.size, 0);
});

test('blocks spontaneous and synthetic play, honors gestures, pauses without auto-resuming', () => {
  const {module,post,video,emit,visible,advance} = setup();
  module.scan(post);
  const overlay = medium('button');
  emit('click',{target:overlay,clientX:100,clientY:100});
  emit('click',{isTrusted:false});
  emit('play');
  assert.equal(video.paused,true);
  emit('pointerdown',{target:overlay,clientX:20,clientY:20});
  emit('play');
  assert.equal(video.paused,false);
  visible(false);
  visible(true);
  assert.equal(video.paused,true);
  emit('play');
  assert.equal(video.paused,true);
  emit('keydown',{key:' '});
  emit('play');
  assert.equal(video.paused,false);
  module.visibility(true);
  assert.equal(video.paused,true);
  emit('click');
  module.visibility(false);
  emit('play');
  assert.equal(video.paused,true);
  emit('click');
  advance(3000);
  emit('play');
  assert.equal(video.paused,true);
});

test('removing video releases listeners and observation even if post stays mounted', () => {
  const {module,post,video,img,handlers,observed} = setup();
  module.scan(post);
  post.nodes = [img];
  module.scan(post);
  assert.equal(handlers.size + observed.size, 0);
  assert.equal(video.attrs.preload,'metadata');
  assert.equal(img.attrs.loading,'lazy');
  module.remove(post);
  assert.equal(img.attrs.loading,'eager');
});

test('only selects a matching native video track once and respects automatic mode', () => {
  for (const quality of ['720','auto']) {
    const {module, post, video, emit} = setup(quality);
    const tracks = video.videoTracks = [
      {label:'1080p',selected:true,language:'vi'},
      {label:'720p',selected:false,language:'en'},
      {label:'720p',selected:false,language:'vi'}
    ];
    module.scan(post);
    emit('click');
    emit('play');
    assert.equal(tracks[1].selected,false);
    assert.equal(tracks[2].selected,quality === '720');
    tracks[2].selected = false;
    emit('loadedmetadata');
    assert.equal(tracks[2].selected,false);
  }
});

test('releases lazy images on detachment and leaves pre-existing lazy loading intact',()=>{
  const {post,module}=setup();
  const normal=medium('img'), lazy=medium('img',{loading:'lazy'});
  post.nodes=[normal,lazy];
  module.scan(post);
  assert.equal(normal.attrs.loading,'lazy');
  post.nodes=[lazy];
  module.scan(post);
  assert.equal('loading' in normal.attrs,false);
  module.stop();
  assert.equal(lazy.attrs.loading,'lazy');
});

test('async decode is reversible and respects explicit site preferences',()=>{
  const {post,module,img}=setup();
  const explicit=medium('img',{decoding:'sync'});
  const updated=medium('img');
  post.nodes=[img,explicit,updated];
  module.scan(post);
  assert.equal(img.attrs.decoding,'async');
  assert.equal(explicit.attrs.decoding,'sync');
  updated.attrs.decoding='sync';
  module.stop();
  assert.equal(img.attrs.decoding,undefined);
  assert.equal(updated.attrs.decoding,'sync');
});
