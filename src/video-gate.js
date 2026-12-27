// The DASH worker can fetch segments without consulting HTMLVideoElement.preload.
function videoGate(main, allowPlay) {
  const proto = window.Worker?.prototype;
  const original = proto && Object.getOwnPropertyDescriptor(proto,'postMessage');
  if (!original?.writable || typeof original.value!=='function') return;
  const send = original.value;
  const pending = new Map();
  let active = true;

  function player(video) {
    const box = video.closest('[data-video-id],a[href*="/videos/"]');
    if (!box || !main.contains(box) || isProtected(video) || video.closest(story+','+editor)) return;
    const row = box.closest(rowSelector);
    if (!row || !classify(row)) return;
    return box;
  }

  function matches(box,id) {
    return box.localName==='a' ? box.origin===location.origin &&
      box.pathname.includes('/videos/') && box.pathname.split('/').includes(id) : box.dataset.videoId===id;
  }

  function unlock(video) {
    const item = pending.get(video);
    if (!item) return;
    pending.delete(video);
    item.button.remove();
    if (item.box.isConnected && item.box.contains(video) && matches(item.box,item.id)) {
      send.call(item.worker,item.message);
      return true;
    }
  }

  function hold(worker, message, event) {
    const id = event.videoFBID;
    if (typeof id!=='string' || !/^\d+$/.test(id) || event.prefetchKey!==id ||
        typeof event.playerInstanceKey!=='string' || !event.playerStateFromMain?.configFromMain ||
        event.playerStateFromMain.configFromMain.isLivePlayback) return false;
    const video = main.querySelector('[data-video-id="'+id+'"] video, a[href*="/videos/"][href*="/'+id+'"] video');
    const box = video && player(video);
    if (!box || video.readyState || !matches(box,id)) return false;
    // A row can disappear before the next feed scan registers its video.
    for (const prior of pending.keys()) if (!prior.isConnected) unlock(prior);
    const copy = structuredClone(message);
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-fbl-play','');
    button.setAttribute('aria-label','Tải và phát video');
    button.textContent = '▶';
    function start(event) {
      if (event.type==='keydown' && !['Enter',' '].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.isTrusted || document.hidden || !onFeed(new URL(location.href)) ||
          player(video)!==box || pending.get(video)?.button!==button) return;
      if (!unlock(video)) return;
      allowPlay(video);
      video.play().catch(()=>{});
    }
    button.addEventListener('keydown',start);
    button.addEventListener('click',start);
    box.append(button);
    pending.get(video)?.button.remove();
    pending.set(video,{worker,message:copy,button,box,id});
    return true;
  }

  function speculative(event) {
    const info = event?.prefetchInfo;
    return event?.type==='from_main_to_worker_prefetch' && event.groupId===undefined &&
      typeof info?.prefetchKey==='string' && /^\d+$/.test(info.prefetchKey) &&
      Array.isArray(info.representations) && info.representations.length>0 &&
      info.representations.every(rep=>rep?.mimeType==='video/mp4' || rep?.mimeType==='audio/mp4');
  }

  function postMessage(message, transfer) {
    try {
      if (active && message?.type==='comet_video_player_nextgendash__main_to_worker' &&
          Array.isArray(message.events) && message.events.length &&
          (transfer===undefined || (Array.isArray(transfer) && !transfer.length)) &&
          main.isConnected && onFeed(new URL(location.href)) && !document.querySelector(dialogSelector)) {
        const events = message.events;
        if (events.every(speculative) && !document.activeElement?.closest(protectedArea+','+editor+','+story)) return;
        if (events.length===1 && events[0]?.type==='from_main_to_worker_link_player' &&
            hold(this,message,events[0])) return;
      }
    } catch {
      // Preserve the native call for unfamiliar messages and unsupported players.
    }
    return Reflect.apply(send,this,arguments);
  }

  Object.defineProperty(proto,'postMessage',{...original,value:postMessage});
  function stop() {
    active = false;
    if (proto.postMessage===postMessage) Reflect.defineProperty(proto,'postMessage',original);
    for (const video of pending.keys()) unlock(video);
  }
  return {stop,remove:unlock};
}
