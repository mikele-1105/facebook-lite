let prefs = preferences();
try { prefs = preferences(JSON.parse(localStorage.getItem(storageKey))); } catch {}
const telemetry = timingBeaconFilter();
let current, url = '', scheduled = false, waitingForDetail = false;
const mainSelector = 'main,[role="main"]';

function activate(main) {
  const errors = new Set();
  const rows = new Set();
  const pending = new Set();
  const expanded = new WeakSet();
  const changed = new Set();
  let removed = false, storiesChanged = false;
  const cleaners = new Map();
  const style = document.createElement('style');
  style.textContent = FEED_CSS;
  document.head.append(style);
  let virtual, media, deferred, sidebar, frame = 0, toolbar, mounted = false;
  let first, paused = false, covered = false, stopHints, skippedHints = 0;

  const edited = new WeakSet();
  function trackInput(event) {
    const field = event.target.closest?.(editor);
    if (field) edited.add(field);
  }
  function run(name, task) {
    if (errors.has(name) || !prefs[name]) return;
    try { return task(); }
    catch {
      errors.add(name);
      try { cleaners.get(name)?.(); } catch {}
      if (prefs.debug) console.warn('[Facebook Lite] Đã tắt module',name);
    }
  }
  function stats() {
    let hidden = 0, rendered = 0;
    for (const row of rows) {
      if (row.hasAttribute('data-fbl-hidden') || pending.has(row)) hidden++;
      else if (renderedRow(row)) rendered++;
    }
    return { posts:rows.size, hidden, rendered, blocked:telemetry.count(), skippedHints, errors:[...errors] };
  }
  function refresh() {
    if (pending.size) {
      release();
      scrollTo(0,0);
      return;
    }
    // Never inspect editor contents or discard open drafts on a page reload.
    const editors = [...document.querySelectorAll(editor)];
    if (editors.some(field=>edited.has(field))) {
      window.alert('Có trình soạn thảo đã được sử dụng. Hãy lưu bản nháp và đóng trình soạn thảo trước khi tải lại.');
      return;
    }
    if (editors.length && !window.confirm('Trang có trình soạn thảo. Chỉ tải lại nếu bạn đã lưu các bản nháp. Tiếp tục?')) return;
    location.reload();
  }
  function release() {
    for (const row of pending) row.removeAttribute('data-fbl-pending');
    pending.clear();
  }
  function update(next) {
    const prev = prefs;
    prefs = preferences(next);
    telemetry.sync(onFeed(new URL(location.href)));
    try { localStorage.setItem(storageKey,JSON.stringify(prefs)); } catch {}
    if (prev.enabled !== prefs.enabled) {
      current.stop();
      current = activate(main);
      return;
    }
    const changedKeys = Object.keys(prefs).filter(k=>prefs[k] !== prev[k]);
    if (changedKeys.some(key=>['layout','width','theme','density'].includes(key))) {
      cleaners.get('layout')();
      errors.delete('layout');
      run('layout',layout);
      if (!prefs.layout) deferred?.stop();
    }
    if (changedKeys.includes('videoQuality')) run('media',()=>media?.quality(prefs.videoQuality));
    for (const key of ['media','comments','filters','virtual','manual','background','prefetch']) {
      if (!changedKeys.includes(key)) continue;
      cleaners.get(key)();
      errors.delete(key);
      if (!prefs[key]) continue;
      if (key==='prefetch') run(key,startHints);
      if (key==='media') run(key,()=>{
        startMedia();
        for (const row of rows) media.scan(row);
        scanStories();
      });
      if (key==='comments') run(key,()=>{
        main.addEventListener('click',showComments,true);
        for (const row of rows) comments(row);
      });
      if (key==='filters') run(key,()=>{
        for (const row of rows) row.toggleAttribute('data-fbl-hidden',filterRow(row,classify(row)));
      });
      if (key==='virtual') run(key,()=>{virtual=virtualModule(main);});
      if (key==='background') visibility();
    }
  }
  function hold(row) {
    if (hasDraft(row)) return;
    row.setAttribute('data-fbl-pending','');
    pending.add(row);
  }
  function startHints() {
    stopHints = startupHints(main,n=>{skippedHints+=n;});
  }
  function startMedia() {
    media = mediaModule(main,prefs,run,createPhotoManager(),videoGate);
    if (covered) media.visibility(true);
    deferred = hiddenMedia();
    if (prefs.layout) deferred.sync();
  }
  function layout() {
    sidebar?.();
    sidebar = decorateLayout(main,prefs);
    run('media',()=>deferred?.sync());
  }
  function showComments(event) {
    run('comments',()=>expand(event.target));
  }
  function expand(target) {
    const control = target.closest('[data-ad-rendering-role=comment_button],[aria-label="Comment"],[aria-label="Bình luận"]');
    const row = control?.closest('[data-fbl-row]');
    if (!row) return;
    expanded.add(row);
    for (const section of row.querySelectorAll('[data-fbl-collapsed]')) section.removeAttribute('data-fbl-collapsed');
  }
  const picker = ['GIF','Sticker','Stickers','Nhãn dán','Comment with a GIF','Comment with a sticker','Bình luận bằng nhãn dán','Bình luận bằng file GIF'];
  function comments(row) {
    for (const button of row.querySelectorAll('button[aria-label],[role=button][aria-label]')) {
      if (picker.includes(button.getAttribute('aria-label')) && !isProtected(button) &&
          button.closest('[role=region],[role=article],[aria-label*="omment"],[aria-label*="ình luận"]')) button.setAttribute('data-fbl-picker','');
    }
    const sections = row.querySelectorAll('[role=region][aria-label="Comments"],[role=region][aria-label="Bình luận"]');
    if (!sections.length) return;
    const toggle = row.querySelector('[data-ad-rendering-role=comment_button],[aria-label="Comment"],[aria-label="Bình luận"]');
    const collapse = toggle && !expanded.has(row) && toggle.getAttribute('aria-expanded') !== 'true';
    for (const section of sections) {
      section.toggleAttribute('data-fbl-collapsed',!!collapse && !section.hidden && !hasDraft(section) && !section.contains(toggle));
    }
  }
  function clearComments(row) {
    for (const item of row.querySelectorAll('[data-fbl-picker],[data-fbl-collapsed]')) {
      item.removeAttribute('data-fbl-picker');
      item.removeAttribute('data-fbl-collapsed');
    }
  }
  function forget(row) {
    if (!rows.delete(row)) return;
    pending.delete(row);
    run('media',()=>media?.remove(row));
    clearComments(row);
    for (const name of ['row','hidden','pending']) row.removeAttribute('data-fbl-'+name);
  }
  // An item inserted above the first retained item is new. Older slots
  // restored by Facebook's own virtualization must remain scrollable.
  function prepended(row) {
    if (!first?.isConnected || row === first) return false;
    if (!(row.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
    if (first.parentElement === row.parentElement) return true;
    return first.matches('[data-virtualized]') && row.matches('[data-virtualized]') &&
      scrollY === 0 && first.getBoundingClientRect().top >= 0;
  }
  function inspect(row,initial) {
    if (!main.contains(row) || row.parentElement?.closest('[data-fbl-row]')) return forget(row);
    const type = classify(row);
    if (!type) return forget(row);
    if (!rows.has(row)) {
      rows.add(row);
      row.setAttribute('data-fbl-row','');
      if (!initial) run('manual',()=>{if (prepended(row)) hold(row);});
    }
    run('filters',()=>row.toggleAttribute('data-fbl-hidden',filterRow(row,type)));
    run('media',()=>media.scan(row));
    run('comments',()=>comments(row));
  }
  const tracked = new Set();
  function scanStories() {
    for (const node of tracked) {
      if (main.contains(node)) continue;
      media.remove(node);
      tracked.delete(node);
    }
    for (const node of main.querySelectorAll(story)) {
      if (node.closest('[data-fbl-row]') || isProtected(node)) continue;
      tracked.add(node);
      media.scan(node);
    }
  }
  function flush(initial = false) {
    frame = 0;
    if (!mounted || paused) return;
    const candidates = new Set();
    for (const node of changed) {
      if (!main.contains(node)) continue;
      const parent = rows.has(node) ? node : node.closest('[data-fbl-row]') || node.closest(rowSelector);
      if (parent && main.contains(parent)) candidates.add(parent);
      else for (const row of node.querySelectorAll(rowSelector)) candidates.add(row);
    }
    changed.clear();
    if (removed || initial) {
      for (const row of rows) if (!main.contains(row)) forget(row);
      removed = false;
    }
    for (const row of candidates) inspect(row,initial);
    if (!first || !rows.has(first)) first = rows.values().next().value;
    if (initial || storiesChanged) run('media',scanStories);
    storiesChanged = false;
  }
  function schedule(node) {
    if (paused) return;
    changed.add(node);
    if (!frame) frame = requestAnimationFrame(()=>flush());
  }
  // Plain presentation wrappers around counters do not change filters, controls or media.
  const rowSignals = 'img,video,iframe,a,button,h2,[role],[aria-label],[data-ad-rendering-role],'+
    '[data-pagelet],[data-virtualized],[contenteditable],textarea,[aria-modal]';
  function affectsRow(nodes) {
    for (const node of nodes) {
      if (node.nodeType===1 && (node.matches(rowSignals) || node.querySelector(rowSignals))) return true;
    }
    return false;
  }
  const observer = new MutationObserver(records=>{
    let layoutChanged = false;
    for (const record of records) {
      const target = record.target;
      if (record.type==='attributes' && (!prefs.comments || !target.matches('[data-ad-rendering-role=comment_button],[aria-label="Comment"],[aria-label="Bình luận"]'))) continue;
      if (record.type==='childList' && record.addedNodes.length<=1 && record.removedNodes.length<=1 &&
          record.addedNodes[0]?.nodeType!==1 && record.removedNodes[0]?.nodeType!==1 &&
          !target.matches('h2,[role=heading]')) continue;
      const known = target.closest('[data-fbl-row]');
      if (known && changed.has(known)) continue;
      if (known && record.type==='childList' && !target.matches('h2,[role=heading]') &&
          !affectsRow(record.addedNodes) && !affectsRow(record.removedNodes)) continue;
      if (target.closest(protectedArea)) continue;
      const row = known || target.closest(rowSelector);
      if (!row && target.closest(story)) storiesChanged = true;
      if (record.removedNodes.length && tracked.size && !storiesChanged) {
        for (const node of tracked) if (!main.contains(node)) storiesChanged = true;
      }
      if (row) schedule(row);
      else {
        for (const node of record.addedNodes) if (node.nodeType===1) {
          schedule(node);
          if (node.matches(story) || node.querySelector(story)) storiesChanged = true;
          if (node.matches(composer) || node.querySelector(composer)) layoutChanged = true;
        }
        if (record.removedNodes.length) {
          removed = true;
          if (!frame) frame = requestAnimationFrame(()=>flush());
        }
      }
    }
    if (layoutChanged) run('layout',layout);
  });
  function observe() {
    observer.observe(main,{childList:true, subtree:true, attributeFilter:['aria-expanded']});
  }
  function visibility() {
    const inactive = document.hidden || covered;
    run('media',()=>media.visibility(inactive));
    run('background',()=>{
      if (paused===inactive) return;
      paused = inactive;
      main.toggleAttribute('data-fbl-idle',paused);
      if (paused) {
        observer.disconnect();
        cancelAnimationFrame(frame);
        frame = 0;
        changed.clear();
      } else {
        observe();
        removed = storiesChanged = true;
        schedule(main);
      }
    });
  }
  cleaners.set('layout',()=>{sidebar?.();sidebar=null;});
  cleaners.set('filters',()=>{for (const row of rows.values()) row.removeAttribute('data-fbl-hidden');});
  cleaners.set('comments',()=>{
    main.removeEventListener('click',showComments,true);
    for (const row of rows) clearComments(row);
  });
  cleaners.set('prefetch',()=>stopHints?.());
  cleaners.set('manual',release);
  cleaners.set('virtual',()=>{virtual?.();virtual=null;});
  cleaners.set('media',()=>{deferred?.stop();deferred=null;media?.stop();media=null;tracked.clear();});
  cleaners.set('background',()=>{
    main.removeAttribute('data-fbl-idle');
    paused = false;
    if (mounted) { observe(); removed = storiesChanged = true; schedule(main); }
  });
  function mount() {
    mounted = true;
    run('prefetch',startHints);
    run('layout',layout);
    run('virtual',()=>{virtual=virtualModule(main);});
    run('media',startMedia);
    run('comments',()=>main.addEventListener('click',showComments,true));
    changed.add(main);
    flush(true);
    observe();
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('input',trackInput,true);
    if (document.hidden) visibility();
  }
  function teardown() {
    mounted = false;
    document.removeEventListener('visibilitychange',visibility);
    document.removeEventListener('input',trackInput,true);
    observer.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    changed.clear();
    for (const dispose of cleaners.values()) dispose();
    for (const row of rows) forget(row);
    first = null;
  }
  toolbar = mountSettings(prefs,update,refresh,stats);
  if (prefs.enabled) mount();
  return {
    main,
    detail(value) {
      const host = document.getElementById('facebook-lite-settings');
      if (host) host.hidden = value;
      if (covered===value) return;
      covered=value;
      if (mounted) visibility();
    },
    refreshLayout() { if (mounted) run('layout',layout); },
    stop() { teardown(); toolbar(); style.remove(); }
  };
}

const feedSelector = '[role=feed],'+rowSelector+','+composer+','+story;
const shellSelector = '[role=navigation],[role=complementary],[role=banner]';

function findFeed(detail) {
  if (!document.body) return;
  // The URL can change a frame before Facebook mounts the detail dialog.
  if (current?.main.isConnected && !current.main.closest(dialogSelector) &&
      (!detail || current.main.querySelector(feedSelector))) return current.main;
  for (const main of document.body.querySelectorAll(mainSelector)) {
    if (main.closest(dialogSelector) || !main.querySelector(feedSelector)) continue;
    if (!detail) return main;
    // A standalone post or group feed can have the same article controls.
    if (main.querySelector(story) && (main.querySelector(composer) ||
        (main.querySelector('[role=feed],'+rowSelector) && document.querySelector(dialogSelector)))) return main;
  }
}

function sync() {
  scheduled = false;
  url = location.href;
  const locationURL = new URL(url);
  const detail = isDetailRoute(locationURL);
  const home = onFeed(locationURL);
  telemetry.sync(home);
  const eligible = detail || home;
  waitingForDetail = false;
  const main = eligible && findFeed(detail);
  rootObserver.disconnect();
  if (current && current.main !== main) {
    current.stop();
    current = null;
  }
  if (!eligible) return;
  if (main && (current || !document.querySelector('input[type=password]'))) {
    current ??= activate(main);
    current.detail(detail);
    // Watch the path to the feed for replacement, not every post and chat mutation.
    for (let node = main.parentNode; node; node = node.parentNode) {
      rootObserver.observe(node,{childList:true});
    }
    if (detail) rootObserver.observe(main,{childList:true});
  } else {
    waitingForDetail = detail;
    rootObserver.observe(document,{subtree:true,childList:true,attributeFilter:['role','data-virtualized','data-pagelet','aria-modal','aria-label']});
  }
}

function deferSync() {
  if (!scheduled) {
    scheduled = true;
    queueMicrotask(sync);
  }
}

const detailSignals = [mainSelector,story,composer,dialogSelector,'[role=feed]','[data-virtualized]'].join(',');
const rootObserver = new MutationObserver(records => {
  if (url !== location.href) return deferSync();
  if (waitingForDetail) {
    // Standalone players can mutate continuously without ever mounting a feed.
    for (const record of records) {
      if (record.type==='attributes' && record.target.matches(detailSignals)) return deferSync();
      for (const node of record.addedNodes) {
        if (node.nodeType===1 && (node.matches(detailSignals) || node.querySelector(detailSignals))) return deferSync();
      }
    }
    return;
  }
  if (!current?.main.isConnected) return deferSync();
  for (const record of records) {
    if (record.target === current.main && record.removedNodes.length && !current.main.querySelector(feedSelector)) return deferSync();
    for (const node of record.addedNodes) {
      if (node.nodeType===1 && (node.matches(shellSelector) || node.querySelector(shellSelector))) {
        current.refreshLayout();
        return;
      }
    }
  }
});

window.addEventListener('popstate',deferSync);
window.navigation?.addEventListener('currententrychange',deferSync);
if (!window.navigation) setInterval(()=>{if (!document.hidden && url!==location.href) sync();},600);
// Streaming HTML can paint before DOMContentLoaded. Start as soon as the feed exists.
sync();
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>{
  if (current) current.refreshLayout();
  else sync();
},{once:true});
