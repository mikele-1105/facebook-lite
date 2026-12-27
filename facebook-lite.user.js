// ==UserScript==
// @name         Facebook Lite
// @namespace    local.facebook-lite
// @version      0.1.5
// @description  Bảng tin Facebook một cột, giữ Messenger và các nút tương tác gốc.
// @updateURL    https://raw.githubusercontent.com/mikele-1105/facebook-lite/main/facebook-lite.user.js
// @downloadURL  https://raw.githubusercontent.com/mikele-1105/facebook-lite/main/facebook-lite.user.js
// @match        https://www.facebook.com/*
// @match        https://facebook.com/*
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(() => {
'use strict';
if (window !== top) return;

const SETTINGS_CSS = ":host {\n  all: initial;\n  color-scheme: light dark;\n  --paper: light-dark(#fff, #202327);\n  --ink: light-dark(#19212e, #f1f3f7);\n  --soft: light-dark(#f3f6fa, #303640);\n  --line: light-dark(#d6dde7, #495362);\n  --blue: light-dark(#0958be, #8ec4ff);\n  --accent: #0b60d1;\n  color: var(--ink);\n  font: 14px/1.45 system-ui, sans-serif;\n}\n:host([data-theme=\"dark\"]) { color-scheme: dark }\n:host([hidden]) { display: none !important }\n:host([data-theme=\"light\"]) { color-scheme: light }\n* { box-sizing: border-box }\nbutton, input, select {\n  margin: 0;\n  font: inherit;\n  color: inherit;\n  cursor: pointer;\n  accent-color: var(--accent);\n}\nbutton, select {\n  min-height: 36px;\n  border-radius: 9px;\n  border: 1px solid var(--line);\n  background: var(--paper);\n  padding: 5px 10px;\n}\nbutton {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-weight: 600;\n  gap: 7px;\n}\nbutton:hover, select:hover { background: var(--soft) }\n:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px }\nsvg {\n  width: 19px;\n  height: 19px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n#tools {\n  position: fixed;\n  top: 74px;\n  left: 12px;\n  z-index: 10;\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  background: var(--paper);\n  border: 1px solid var(--line);\n  border-radius: 13px;\n  padding: 3px;\n}\n#tools button, #close { border: 0; padding: 7px; min-width: 36px }\n#open { color: var(--blue) }\n#power:only-child { font-size: 13px }\ndialog {\n  padding: 0;\n  width: min(430px, calc(100vw - 24px));\n  max-height: min(760px, calc(100dvh - 36px));\n  margin: auto;\n  background: var(--paper);\n  color: var(--ink);\n  border: 1px solid var(--line);\n  border-radius: 18px;\n  font: inherit;\n}\ndialog[open] { display: flex; flex-direction: column }\ndialog::backdrop { background: rgb(8 16 30 / 48%) }\nheader, footer, label { display: flex; align-items: center; justify-content: space-between; gap: 10px }\nheader, footer { padding: 14px 20px }\nheader { border-bottom: 1px solid var(--line) }\nfooter { border-top: 1px solid var(--line); flex-wrap: wrap }\nh2, h3, p { margin: 0 }\nh2 { font-size: 19px }\nh3 { font-size: 13px; margin: 14px 0 5px; color: var(--blue) }\n#content { overflow: auto; overscroll-behavior: contain; padding: 0 20px 14px }\nlabel { min-height: 41px; padding: 3px 0; cursor: pointer }\nselect { min-width: 126px; background: var(--soft) }\ninput[type=\"checkbox\"] { width: 19px; height: 19px; flex-shrink: 0 }\ninput[type=\"range\"] { width: 41%; min-width: 60px; margin-left: auto }\n#width-value { width: 52px; text-align: right; font-variant-numeric: tabular-nums }\n#refresh-feed { background: var(--accent); border-color: var(--accent); color: white }\n#refresh-feed:hover { background: #084aa5 }\n#debug-stats { padding: 12px; background: var(--soft); border-radius: 10px; font-size: 13px }\n#debug-stats p { margin-bottom: 8px }\n@media (max-width: 1300px) {\n  #tools:has(#open) > :not(#open) { display: none }\n}\n@media (max-width: 1100px) {\n  #tools { top: auto; bottom: 12px; left: 4px }\n  #open svg { display: none }\n}\n@media (max-width: 405px) {\n  header, footer { padding: 10px 12px }\n  #content { padding: 0 12px 10px }\n  footer button { flex: 1; font-size: 13px }\n}";

const FEED_CSS = "[data-fbl-side]:not(:has([role=dialog],[role=log],[contenteditable=true],[aria-label*=\"Messenger\"],[aria-label*=\"Thông báo\"],[aria-label*=\"Notification\"])),\n[data-fbl-composer]:not(:has([contenteditable=true],textarea)),\n[data-fbl-hidden], [data-fbl-pending], [data-fbl-collapsed] {display:none!important}\n[data-fbl-layout] {\n  --fbl-gap:12px;\n  color-scheme:light dark;\n  width:min(100%,var(--fbl-width))!important;\n  max-width:var(--fbl-width)!important;\n  min-width:0!important;\n  margin-inline:auto!important;\n  font-family:system-ui,sans-serif!important;\n  --paper:light-dark(#fff,#242526);--bg:light-dark(#f0f2f5,#18191a);\n  --ink:light-dark(#18202b,#e4e6eb);--muted:light-dark(#606770,#b0b3b8);\n  --line:light-dark(#d8dce1,#464749);\n  --card-background:var(--paper);--primary-text:var(--ink);--secondary-text:var(--muted);\n  --divider:var(--line);--comment-background:var(--bg);\n  color:var(--ink);\n}\n[data-fbl-layout=light]{color-scheme:light}\n[data-fbl-layout=dark]{color-scheme:dark}\n[data-fbl-center]{min-width:0!important;max-width:100%!important;width:100%!important}\n[data-fbl-density=compact]{--fbl-gap:5px}\n[data-fbl-density=comfortable]{--fbl-gap:21px}\n[data-fbl-layout] [data-fbl-row] {\n  font-family:inherit!important; margin-block-end:var(--fbl-gap)!important;\n  box-shadow:none!important; background-color:var(--paper);border-radius:12px\n}\n[data-fbl-layout] [data-fbl-row] :where([role=article],[role=button],button,a,img,svg){\n  box-shadow:none!important;animation:none!important;transition:none!important\n}\n[data-fbl-virtual] [data-fbl-row]:not([data-virtualized],[data-virtualized] *, :focus-within) {\n  content-visibility:auto;\n  contain-intrinsic-block-size:auto 340px;\n}\n[data-fbl-idle] [data-fbl-row] * {animation-play-state:paused!important}\n[data-fbl-picker]{display:none!important}\n[data-fbl-row] a:not(:focus-within) img[data-fbl-photo-deferred][loading=lazy] {display:none!important}\n[data-fbl-play] {\n  position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);\n  z-index:2;width:60px;height:60px;border-radius:50%;border:2px solid #fff;\n  background:rgba(0,0,0,.76);color:white;font:26px/1 system-ui;cursor:pointer;\n  display:grid;place-items:center;padding:0 0 0 4px;\n}\n[data-fbl-play]:focus-visible {outline:3px solid #2997ff;outline-offset:3px}";

function mountSettings(prefs, onChange, onRefresh, stats) {
  const element = (tag, text, id) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (id) node.id = id;
    return node;
  };
  const button = (id, label, action, icon) => {
    const node = element('button', icon ? '' : label, id);
    node.type = 'button';
    if (icon) {
      node.title = label;
      node.setAttribute('aria-label', label);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', icon);
      svg.append(path);
      node.append(svg);
    }
    node.addEventListener('click', action);
    return node;
  };

  const host = element('div', '', 'facebook-lite-settings');
  host.lang = 'vi';
  const root = host.attachShadow({ mode: 'open' });
  const style = element('style', SETTINGS_CSS);
  const toolbar = element('div', '', 'tools');
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Facebook Lite');
  root.append(style, toolbar);
  document.body.append(host);

  let current = { ...prefs };
  const power = () => onChange({ ...current, enabled: !current.enabled });
  if (!current.enabled) {
    toolbar.append(button('power', 'Bật Lite', power));
    return () => host.remove();
  }

  host.dataset.theme = current.theme;
  let showDialog;
  function refresh() {
    root.querySelector('dialog')?.close();
    onRefresh();
  }
  const open = button('open', 'Cài đặt Facebook Lite', () => {
    showDialog ??= buildDialog();
    showDialog();
  }, 'M3 7h3m4 0h11M3 17h11m4 0h3M6 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0');
  open.append('Lite');
  open.setAttribute('aria-haspopup', 'dialog');
  toolbar.append(open,
    button('refresh', 'Làm mới bảng tin', refresh, 'M20 4v6h-6m6 0a8 8 0 1 0 0 5'),
    button('power', 'Dùng Facebook gốc', power, 'M12 2v9M7 5a9 9 0 1 0 10 0'));

  function buildDialog() {
    const dialog = element('dialog', '', 'settings');
    dialog.setAttribute('aria-labelledby', 'title');
    const title = element('h2', 'Facebook Lite', 'title');
    const header = element('header');
    header.append(title, button('close', 'Đóng cài đặt', () => dialog.close(), 'M6 6l12 12M18 6L6 18'));
    const content = element('div', '', 'content');
    const footer = element('footer');
    footer.append(button('restore', 'Dùng Facebook gốc', power), button('refresh-feed', 'Làm mới bảng tin', refresh));
    dialog.append(header, content, footer);
    root.append(dialog);

    const debug = element('section', '', 'debug-stats');
    const readings = element('div');
    readings.setAttribute('aria-live', 'polite');
    debug.append(readings, button('read-stats', 'Cập nhật số liệu', updateStats));
    function updateStats() {
      if (!current.debug || !dialog.open) return;
      const { posts, rendered, hidden, blocked, skippedHints, errors } = stats();
      const summary = element('p', posts + ' bài · ' + rendered + ' đang hiển thị · ' + hidden + ' đã ẩn');
      readings.replaceChildren(summary,element('p','Đã chặn '+blocked+' beacon đo thời gian trong lần tải trang này.'));
      readings.append(element('p','Đã bỏ qua '+skippedHints+' gợi ý tải trước.'));
      if (errors.length) readings.append(element('p', 'Đã tắt do lỗi (' + errors.join(', ') + ')'));
    }

    function addField(name, label, input) {
      const row = element('label', label);
      input.name = name;
      row.append(input);
      content.append(row);
      return row;
    }
    function select(name, label, options) {
      const input = element('select');
      for (const [value, text] of Object.entries(options)) {
        const option = element('option', text);
        option.value = value;
        input.append(option);
      }
      input.value = current[name];
      addField(name, label, input);
    }
    function toggle(name, label) {
      const input = element('input');
      input.type = 'checkbox';
      input.checked = current[name];
      addField(name, label, input);
    }

    content.append(element('h3', 'Giao diện'));
    select('theme', 'Chủ đề', { system: 'Hệ thống', light: 'Sáng', dark: 'Tối' });
    select('density', 'Mật độ', { compact: 'Gọn', normal: 'Vừa', comfortable: 'Thoáng' });
    const width = element('input');
    width.type = 'range';
    width.min = '500';
    width.max = '900';
    width.step = '10';
    width.value = current.width;
    const widthLabel = addField('width', 'Chiều rộng', width);
    const output = element('span', '', 'width-value');
    output.setAttribute('aria-hidden', 'true');
    widthLabel.append(output);
    function displayWidth() {
      output.textContent = width.value + ' px';
      width.setAttribute('aria-valuetext', output.textContent);
    }
    width.addEventListener('input', displayWidth);
    displayWidth();
    select('videoQuality', 'Video ưu tiên', { auto: 'Tự động', 480: '480p', 720: '720p', 1080: '1080p' });

    content.append(element('h3', 'Bảng tin'));
    toggle('layout', 'Bố cục một cột');
    toggle('filters', 'Lọc nội dung thừa');
    toggle('virtual', 'Chỉ hiển thị bài gần vùng xem');
    toggle('media', 'Tối ưu ảnh và video');
    toggle('comments', 'Thu gọn bình luận');
    toggle('manual', 'Làm mới thủ công');
    toggle('background', 'Giảm hoạt động khi chạy nền');
    toggle('prefetch', 'Hạn chế tải trước khi mở trang');
    toggle('telemetry', 'Chặn beacon đo thời gian trang');
    toggle('debug', 'Chẩn đoán hiệu năng');
    content.append(debug);

    function sync() {
      host.dataset.theme = current.theme;
      debug.hidden = !current.debug;
      updateStats();
    }
    content.addEventListener('change', event => {
      const field = event.target;
      if (!field.name) return;
      const value = field.type === 'checkbox' ? field.checked :
        field.type === 'range' ? field.valueAsNumber : field.value;
      current = { ...current, [field.name]: value };
      onChange(current);
      sync();
    });
    sync();
    return () => {
      dialog.showModal();
      updateStats();
    };
  }
  return () => {
    root.querySelector('dialog')?.close();
    host.remove();
  };
}

const defaults = Object.freeze({
  enabled:true, layout:true, filters:true, virtual:true, media:true, background:true,
  manual:true, comments:true, telemetry:true, prefetch:true, debug:false, width:680, density:'normal', theme:'system', videoQuality:'720'
});
const storageKey = 'facebook-lite-settings-v1';
const options = { density:['compact','normal','comfortable'], theme:['system','light','dark'],
  videoQuality:['480','720','1080','auto'] };

function preferences(input) {
  const result = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const value = input?.[key];
    if (key === 'width') {
      if (Number.isInteger(value)) result.width = Math.max(500,Math.min(900,value));
    } else if (options[key] ? options[key].includes(value) : typeof value === 'boolean') {
      result[key] = value;
    }
  }
  return result;
}

function onFeed(url) {
  return ['https://www.facebook.com','https://facebook.com'].includes(url.origin) &&
    url.pathname === '/' && ['', 'h_chr','h_nor'].includes(url.searchParams.get('sk') ?? '') &&
    [...url.searchParams.keys()].every(key => ['sk','ref','refsrc','_rdr','locale','mibextid','refid'].includes(key));
}

function isDetailRoute(url) {
  if (!['https://www.facebook.com','https://facebook.com'].includes(url.origin)) return false;
  return /^\/(?:[a-zA-Z0-9._-]+\/posts\/[a-zA-Z0-9_-]+|reel\/\d+|groups\/[a-zA-Z0-9._-]+\/permalink\/\d+)\/?$/.test(url.pathname);
}

const dialogSelector = '[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
const protectedArea = '[role="dialog"],[role="alertdialog"],[role="banner"],[role="complementary"],[role="navigation"],[role="menu"],[role="log"],[data-pagelet*="Chat"],[aria-modal="true"]';
const editor = 'textarea,[contenteditable]:not([contenteditable=false]),[role="textbox"]';
const story = '[aria-label="Stories"],[aria-label="Tin"],[data-pagelet^="Stories"]';
const composer = '[aria-label="Tạo bài viết"],[aria-label="Create a post"],[aria-label="Create post"],[data-pagelet^="FeedComposer"]';
const actions = '[data-ad-rendering-role="like_button"],[data-ad-rendering-role="comment_button"]';
const shelf = ['Reels','Thước phim','People you may know','Những người bạn có thể biết','Marketplace'];
const shelfMarkers = shelf.map(label=>'[aria-label="'+label+'"]').join(',');
const adMarkers = ['Sponsored','Được tài trợ'].map(label=>'[aria-label="'+label+'"]').join(',');
const rowSelector = '[data-virtualized],[data-pagelet^="FeedUnit"],[role="feed"] > *';

function isProtected(node) {
  return !!node.closest(protectedArea);
}

function hasDraft(node) {
  return node.contains(document.activeElement) || !!node.querySelector(':is('+editor+',[role="dialog"],[role="menu"]):not([hidden],[hidden] *)');
}

function classify(row) {
  if (isProtected(row) || row.closest(story)) return '';
  if (row.matches(shelfMarkers)) return 'shelf';
  if (row.querySelector(actions)) return 'interactive';
  if (row.querySelector(shelfMarkers)) return 'shelf';
  if (row.matches('[data-pagelet^="FeedUnit"]')) return 'post';
  if (row.parentElement?.matches('[role="feed"]') &&
      (row.matches('[role="article"]') || row.querySelector('[role="article"]'))) return 'post';
  return '';
}

function filterRow(row, type) {
  if (type === 'shelf' || row.matches(adMarkers) || row.querySelector(adMarkers)) return !hasDraft(row);
  if (type === 'interactive') return false;
  const heading = row.querySelector('h2,[role=heading][aria-level="2"]');
  return !!heading && shelf.some(label => heading.matches('[aria-label="'+label+'"]') ||
    (heading.childElementCount === 0 && heading.textContent.trim() === label)) && !hasDraft(row);
}

function decorateLayout(main, prefs) {
  const marked = [];

  function mark(node, name) {
    if (!node || node.hasAttribute(name)) return;
    node.setAttribute(name,'');
    marked.push([new WeakRef(node),name]);
  }
  main.dataset.fblLayout = prefs.theme;
  main.dataset.fblDensity = prefs.density;
  main.style.setProperty('--fbl-width',prefs.width+'px');
  for (const side of document.querySelectorAll('[role=navigation],[role=complementary]')) {
    if (side.closest('[role=banner],[role=main],main,'+dialogSelector) ||
        side.querySelector('[role=dialog],[role=log],[role=main],main,'+editor)) continue;
    mark(side,'data-fbl-side');
  }
  for (const box of main.querySelectorAll(composer)) {
    if (isProtected(box) || box.closest(rowSelector) || hasDraft(box)) continue;
    mark(box,'data-fbl-composer');
  }
  const center = main.firstElementChild;
  if (main.childElementCount===1 && center?.querySelector(rowSelector)) mark(center,'data-fbl-center');
  const banner = [...document.querySelectorAll('[role=banner]')].find(node=>!node.closest(dialogSelector));
  if (banner) {
    const shortcut = ['Video','Watch','Reels','Marketplace','Groups','Nhóm'];
    for (const tab of banner.querySelectorAll('button[aria-label],a[aria-label]')) {
      if (shortcut.includes(tab.getAttribute('aria-label')) && !tab.closest('[role=dialog],[role=menu]')) {
        mark(tab,'data-fbl-side');
      }
    }
    for (const nav of banner.querySelectorAll('[role=navigation]')) {
      if (!nav.querySelector('a[href^="/watch"],a[href^="/marketplace"],a[href^="/reel"]')) continue;
      if (!nav.querySelector('input,[role=search],[role=dialog],[aria-label*="Messenger"],[aria-label*="Thông báo"],[aria-label*="Notification"]')) {
        mark(nav,'data-fbl-side');
      }
    }
  }
  return () => {
    for (const [ref,name] of marked) ref.deref()?.removeAttribute(name);
    main.removeAttribute('data-fbl-layout');
    main.removeAttribute('data-fbl-density');
    main.style.removeProperty('--fbl-width');
  };
}

// Facebook's page timing sender binds sendBeacon while the HTML is still loading.
// Check the marker's presence only. Never read its contents or the beacon payload.
function timingBeaconFilter() {
  let restore;
  let blocked = 0;

  function matches(target, body) {
    if (!prefs.enabled || !prefs.telemetry || typeof target !== 'string' ||
        !(body instanceof Blob) || body.type !== 'application/x-www-form-urlencoded') return false;
    const endpoint = new URL(target, document.baseURI);
    return endpoint.origin === location.origin && endpoint.pathname === '/ajax/qm/' &&
      !endpoint.username && !endpoint.password && onFeed(new URL(location.href)) &&
      !!document.getElementById('__eqmc') && !document.querySelector('input[type=password]');
  }

  function sync(home) {
    if (!home || !prefs.enabled || !prefs.telemetry) {
      restore?.();
      restore = null;
      return;
    }
    if (restore) return;
    const send = navigator.sendBeacon;
    const previous = Object.getOwnPropertyDescriptor(navigator, 'sendBeacon');
    if (typeof send !== 'function' || (previous && (!previous.configurable || !('value' in previous)))) return;
    function sendBeacon(target, body) {
      try {
        if (this === navigator && matches(target,body)) {
          blocked++;
          return true;
        }
      } catch {
        // Preserve native argument validation and behavior for unknown calls.
      }
      return Reflect.apply(send,this,arguments);
    }
    try {
      Object.defineProperty(navigator,'sendBeacon',{
        configurable:true, writable:true, enumerable:previous?.enumerable ?? false, value:sendBeacon
      });
    } catch { return; }
    restore = () => {
      const installed = Object.getOwnPropertyDescriptor(navigator,'sendBeacon');
      if (installed?.value !== sendBeacon || !installed.configurable) return;
      if (previous) Reflect.defineProperty(navigator,'sendBeacon',previous);
      else Reflect.deleteProperty(navigator,'sendBeacon');
    };
  }
  return {sync, count:()=>blocked};
}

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

function virtualModule(main) {
  // Facebook already recycles data-virtualized slots. A second height estimate
  // there can fight the site's scroll anchoring.
  if (!CSS.supports('content-visibility','auto')) throw Error('content-visibility');
  main.setAttribute('data-fbl-virtual','');
  return () => main.removeAttribute('data-fbl-virtual');
}

function renderedRow(row) {
  // Query visibility only for diagnostics, never during scrolling.
  const content = row.firstElementChild || row;
  return !content.checkVisibility || content.checkVisibility({contentVisibilityAuto:true});
}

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

})();
