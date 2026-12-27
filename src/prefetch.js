// On Home the boot loader appends batches of speculative hints to head.
// A MutationObserver runs after the browser has already started those requests.
function optionalHint(link) {
  if (link.localName!=='link' || link.rel!=='prefetch' || link.onload || link.onerror ||
      !link.hasAttribute('href') || link.hasAttribute('media') || link.hasAttribute('integrity')) return false;
  const url = new URL(link.href);
  if (url.protocol!=='https:' || url.username || url.password) return false;
  const kind = link.getAttribute('as');
  if (kind==='document') return url.origin===location.origin && isDetailRoute(url);
  return (!kind || kind==='script') && link.hasAttribute('crossorigin') &&
    /^static\.[a-z0-9-]+\.fbcdn\.net$/.test(url.hostname) &&
    url.pathname.startsWith('/rsrc.php/') && url.pathname.endsWith('.js');
}

function startupHints(main, count) {
  const head = document.head;
  if (document.readyState==='complete' || !head || Object.hasOwn(head,'appendChild') || !onFeed(new URL(location.href))) return;
  const append = head.appendChild;
  let active = true;
  function appendChild(node) {
    if (active && this===head && node?.nodeType===11 && node.firstElementChild?.rel==='prefetch' &&
        main.isConnected && document.readyState!=='complete' && onFeed(new URL(location.href))) {
      try {
        const links = Array.from(node.children);
        if (links.every(optionalHint)) {
          for (const link of links) link.removeAttribute('rel');
          count(links.length);
        }
      } catch {
        // Let the browser handle an unfamiliar resource hint.
      }
    }
    return Reflect.apply(append,this,arguments);
  }
  function stop() {
    active = false;
    window.removeEventListener('load',stop);
    if (head.appendChild===appendChild) Reflect.deleteProperty(head,'appendChild');
  }
  Object.defineProperty(head,'appendChild',{value:appendChild, configurable:true, writable:true});
  window.addEventListener('load',stop,{once:true});
  return stop;
}
