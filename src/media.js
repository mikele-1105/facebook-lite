function mediaModule(feed, prefs, run = (_,task)=>task(), photos, gateFactory) {
  const posts = new Map();
  const videos = new Map();
  const asyncImages = new WeakSet();
  let hidden = document.hidden;

  function pause(video) {
    const state = videos.get(video);
    if (!state || !state.post.contains(video) || isProtected(video)) return;
    state.intentUntil = 0;
    if (!video.paused) video.pause();
  }

  const observer = new IntersectionObserver(entries => run('media',()=>{
    for (const {target, isIntersecting} of entries) {
      const state = videos.get(target);
      if (!state) continue;
      state.visible = isIntersecting;
      if (!isIntersecting) pause(target);
    }
  }));

  const gate = gateFactory?.(feed,video=>{
    const state = videos.get(video);
    if (state) state.intentUntil = performance.now()+10000;
  });

  // Only choose an unambiguous alternate resolution of the same track.
  function preferQuality(video, state) {
    if (state.checked || prefs.videoQuality === 'auto' || !video.readyState) return;
    state.checked = true;
    try {
      const tracks = Array.from(video.videoTracks || []);
      const current = tracks.find(track => track.selected);
      if (!current || !/^\d+p$/.test(current.label)) return;
      const matches = tracks.filter(track => track.kind === current.kind &&
        track.language === current.language && track.label === prefs.videoQuality + 'p');
      if (matches.length !== 1 || matches[0] === current) return;
      matches[0].selected = true;
      state.restoreQuality = () => {
        if (matches[0].selected && Array.from(video.videoTracks || []).includes(current)) current.selected = true;
      };
    } catch {
      // Adaptive players may expose no selectable video tracks.
    }
  }

  // A site's play button may be a sibling overlay instead of a child of the video.
  function intent(event) {
    if (hidden || !event.isTrusted || isProtected(event.target)) return;
    if (event.type === 'keydown' && !['Enter',' '].includes(event.key)) return;
    if (event.target.closest('input,textarea,select,[contenteditable]')) return;
    const post = event.currentTarget;
    for (const node of posts.get(post).media.keys()) {
      const state = videos.get(node);
      if (!state || !state.visible || isProtected(node)) continue;
      if (node !== event.target) {
        if (!event.clientX && !event.clientY) {
          const parent = event.target.parentElement;
          if (!parent || parent === post || !parent.contains(node)) continue;
        } else {
          const box = node.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right ||
              event.clientY < box.top || event.clientY > box.bottom) continue;
        }
      }
      state.intentUntil = performance.now() + 2500;
    }
  }

  function playback({ target, type }) {
    const state = videos.get(target);
    if (!state || target.paused || isProtected(target)) return;
    if (hidden || !state.visible || (type === 'play' && performance.now() >= state.intentUntil)) {
      pause(target);
      return;
    }
    preferQuality(target, state);
  }

  function manage(post, node) {
    if (node.localName !== 'video') {
      if (node.localName==='img' && node.getAttribute('decoding')===null) {
        node.setAttribute('decoding','async');
        asyncImages.add(node);
      }
      const loading = node.getAttribute('loading');
      if (loading !== 'lazy') node.setAttribute('loading','lazy');
      if (node.localName==='img') photos?.add(node);
      return loading;
    }
    const restore = [];
    function change(name, value) {
      const before = node.getAttribute(name);
      if (before === value) return;
      const set = v => v === null ? node.removeAttribute(name) : node.setAttribute(name, v);
      set(value);
      restore.push(() => {
        if (node.getAttribute(name) === value) set(before);
      });
    }

    const state = {post, visible:true, intentUntil:0};
    videos.set(node, state);
    change('autoplay', null);
    change('preload', 'none');
    pause(node);
    observer.observe(node);
    restore.push(() => {
      gate?.remove(node);
      observer.unobserve(node);
      videos.delete(node);
      try { state.restoreQuality?.(); } catch { /* Track removed during a stream change. */ }
    });
    return () => {
      for (const undo of restore.reverse()) undo();
    };
  }

  function restoreMedium(node, original) {
    if (node.localName === 'video') return original();
    photos?.remove(node);
    if (asyncImages.delete(node) && node.getAttribute('decoding')==='async') node.removeAttribute('decoding');
    // Restoring eager loading can start a request for a discarded image.
    if (node.localName==='img' && node.isConnected===false && node.complete===false) return;
    if (original === 'lazy' || node.getAttribute('loading') !== 'lazy') return;
    if (original === null) node.removeAttribute('loading');
    else node.setAttribute('loading',original);
  }

  const handleIntent = event=>run('media',()=>intent(event));
  const handlePlayback = event=>run('media',()=>playback(event));
  const events = {pointerdown:handleIntent, click:handleIntent, keydown:handleIntent,
    play:handlePlayback, loadedmetadata:handlePlayback};
  function listen(post, enabled) {
    for (const [type, handler] of Object.entries(events)) {
      if (enabled) post.addEventListener(type, handler, true);
      else post.removeEventListener(type, handler, true);
    }
  }
  function scan(post) {
    if (isProtected(post)) return remove(post);
    const next = post.querySelectorAll('video,img,iframe');
    if (!next.length) return remove(post);
    const entry = posts.get(post) || { media:new Map(), listening:false };
    posts.set(post, entry);
    const {media} = entry;
    for (const [node, original] of media) {
      if (!post.contains(node) || isProtected(node)) {
        restoreMedium(node, original);
        media.delete(node);
      }
    }
    let hasVideo = false;
    for (const node of next) {
      if (!media.has(node)) {
        if (isProtected(node)) continue;
        if (node.localName==='iframe' && (!node.hasAttribute('src') || node.hasAttribute('srcdoc') ||
            node.getAttribute('loading')==='eager' || node.hidden)) continue;
        media.set(node, manage(post, node));
      }
      if (node.localName === 'video') hasVideo = true;
    }
    if (hasVideo !== entry.listening) listen(post, hasVideo);
    entry.listening = hasVideo;
  }

  function remove(post) {
    const entry = posts.get(post);
    if (!entry) return;
    if (entry.listening) listen(post, false);
    for (const [node, original] of entry.media) restoreMedium(node, original);
    posts.delete(post);
  }

  function visibility(value) {
    hidden = value;
    if (hidden) for (const video of videos.keys()) pause(video);
  }
  function stop() {
    gate?.stop();
    photos?.stop();
    observer.disconnect();
    for (const post of posts.keys()) remove(post);
  }

  function quality(value) {
    prefs = {...prefs,videoQuality:value};
    for (const [video,state] of videos) {
      state.checked = false;
      try { state.restoreQuality?.(); } catch { /* The original track may be gone. */ }
      state.restoreQuality = null;
      if (!video.paused) preferQuality(video,state);
    }
  }
  return {scan, remove, visibility, quality, stop};
}

// Only regions hidden by Lite are eligible. Do not cancel in-flight requests
// or replace URLs that React may reuse in a visible part of the page.
function hiddenMedia() {
  const originals = new WeakMap();
  const regions = [];
  const selector = '[data-fbl-side],[data-fbl-composer]';
  const relevant = 'img,video,textarea,[contenteditable=true],[role=log],'+dialogSelector;
  const observer = new MutationObserver(records=>{
    const changed = new Set();
    for (const record of records) {
      const region = record.target.closest(selector);
      for (const node of record.removedNodes) {
        if (node.nodeType!==1) continue;
        restoreTree(node);
        if (region && (node.matches(relevant) || node.querySelector(relevant))) changed.add(region);
      }
      if (!region || changed.has(region)) continue;
      for (const node of record.addedNodes) {
        if (node.nodeType===1 && (node.matches(relevant) || node.querySelector(relevant))) {
          changed.add(region);
          break;
        }
      }
    }
    for (const region of changed) scan(region);
  });

  function restore(node) {
    const attrs = originals.get(node);
    if (!attrs) return;
    for (const [key,before,applied] of attrs) {
      if (node.getAttribute(key)!==applied) continue;
      if (before===null) node.removeAttribute(key);
      else node.setAttribute(key,before);
    }
    originals.delete(node);
  }
  function restoreTree(root) {
    restore(root);
    for (const node of root.querySelectorAll('img,video')) restore(node);
  }
  function scan(region) {
    const nodes = region.querySelectorAll('img,video');
    if (!nodes.length) return;
    const hidden = region.isConnected && getComputedStyle(region).display==='none';
    for (const node of nodes) {
      if (!hidden || node.closest(dialogSelector+',[role=log],[role=menu],[data-pagelet*="Chat"]')) {
        restore(node);
        continue;
      }
      if (originals.has(node)) continue;
      const saved = [];
      function change(key,value) {
        const before = node.getAttribute(key);
        if (before===value) return;
        saved.push([key,before,value]);
        if (value===null) node.removeAttribute(key);
        else node.setAttribute(key,value);
      }
      if (node.localName==='img') change('loading','lazy');
      else {
        change('autoplay',null);
        change('preload','none');
      }
      originals.set(node,saved);
    }
  }
  function sync() {
    observer.disconnect();
    for (const ref of regions) {
      const region = ref.deref();
      if (region && (!region.isConnected || !region.matches(selector))) restoreTree(region);
    }
    regions.length=0;
    for (const region of document.querySelectorAll(selector)) {
      if (region.closest('[role=banner],'+dialogSelector)) continue;
      regions.push(new WeakRef(region));
      scan(region);
      observer.observe(region,{childList:true,subtree:true});
    }
  }
  function stop() {
    observer.disconnect();
    for (const ref of regions) {
      const region = ref.deref();
      if (region) restoreTree(region);
    }
    regions.length=0;
  }
  return {sync,stop};
}
