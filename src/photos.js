function createPhotoManager() {
  const pending = new Set();
  const frames = new Map();
  const images = new Map();
  const sized = new Set();
  const marker = 'data-fbl-photo-deferred';
  const observer = new IntersectionObserver(entries=>{
    for (const {target,isIntersecting,boundingClientRect:box} of entries) {
      const img = frames.get(target);
      if (!img) continue;
      if (isIntersecting || box.width<160 || box.height<100 || img.parentElement!==target) release(img);
      else img.setAttribute(marker,'');
    }
  },{rootMargin:'240px'});

  function release(img) {
    const frame = images.get(img);
    if (!frame) return;
    observer.unobserve(frame);
    frames.delete(frame);
    images.delete(img);
    img.removeAttribute(marker);
  }

  function prepare() {
    // Read position in one batch. Hiding in-flow images would collapse the post.
    const photos = [...pending].filter(img=>img.isConnected && img.loading==='lazy' &&
      getComputedStyle(img).position==='absolute');
    pending.clear();
    for (const img of photos) {
      const frame = img.parentElement;
      if (!frame || frames.has(frame)) continue;
      if (!img.currentSrc && !img.hasAttribute('sizes') && /\s\d+w(?:\s*,|\s*$)/.test(img.srcset)) {
        img.sizes = 'auto';
        sized.add(img);
      }
      frames.set(frame,img);
      images.set(img,frame);
      // Keep existing pictures visible until the first observation.
      if (!img.currentSrc) img.setAttribute(marker,'');
      observer.observe(frame);
    }
  }

  function add(img) {
    const link = img.closest('a[href]');
    if (!link || link.origin!==location.origin || !/^\/photo(?:\.php)?\/?$/.test(link.pathname)) return;
    if (!img.closest('[data-fbl-row]') || img.closest(story+','+editor+',picture,'+protectedArea)) return;
    if (!pending.size) queueMicrotask(prepare);
    pending.add(img);
  }

  function remove(img) {
    pending.delete(img);
    release(img);
    if (sized.delete(img) && img.sizes==='auto') img.removeAttribute('sizes');
  }

  function stop() {
    pending.clear();
    observer.disconnect();
    for (const img of images.keys()) remove(img);
    for (const img of sized) remove(img);
  }

  return {add,remove,stop};
}
