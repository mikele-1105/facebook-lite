function mediaModule(feed, prefs, run = (_,task)=>task()) {
  const posts = new Map();
  const videos = new Map();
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
    if (node.localName === 'img') {
      const loading = node.getAttribute('loading');
      if (loading !== 'lazy') node.setAttribute('loading','lazy');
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
    const next = post.querySelectorAll('video,img');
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
    observer.disconnect();
    for (const post of posts.keys()) remove(post);
  }

  return {scan, remove, visibility, stop};
}
