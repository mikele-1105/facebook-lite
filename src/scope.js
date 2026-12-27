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
