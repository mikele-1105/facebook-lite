const assert = require('node:assert/strict');
const {chromium,firefox} = require('playwright');
const {fixture} = require('./browser.cjs');

async function run(browser) {
  const html = `<!doctype html><style>
    body{margin:0}
    article{display:flex;margin-top:1190px;min-height:1800px}
    a{position:relative;flex-shrink:0;width:240px;height:160px}
    img{position:absolute;width:100%;height:100%}
  </style><main><div role="feed"><article role="article" data-virtualized></article></div></main>`;
  const {page,check} = await fixture(browser,{html});
  const hits = [];
  try {
    await page.route('**/photo-test/*',route=>{
      hits.push(new URL(route.request().url()).pathname.split('/').pop());
      return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"/>'});
    });
    await page.evaluate(()=>{
      const post = document.querySelector('article');
      for (const id of ['regular','responsive','discard','reuse','control','dialog','editor','story','inline','other']) {
        const link = document.createElement('a');
        link.href = id==='control' ? '/profile.php' : '/photo/?example=1';
        const img = document.createElement('img');
        img.id = id;
        if (id==='dialog') link.setAttribute('role','dialog');
        if (id==='editor') link.contentEditable = 'true';
        if (id==='story') link.setAttribute('aria-label','Stories');
        if (id==='inline') img.style.position = 'static';
        if (id==='other') link.href = 'https://example.org/photo/';
        if (id==='responsive') {
          img.loading = 'lazy';
          img.srcset = '/photo-test/small 240w, /photo-test/large 1440w';
        }
        link.append(img);
        post.append(link);
      }
    });
    await page.waitForFunction(()=>document.querySelectorAll('[data-fbl-photo-deferred]').length===4);
    const dimensions = ()=>page.evaluate(()=>[document.body.scrollHeight,document.querySelector('a').offsetHeight]);
    const before = await dimensions();
    await page.evaluate(()=>{
      for (const img of document.querySelectorAll('#regular,#discard,#reuse,#control')) img.src='/photo-test/'+img.id;
    });
    await page.waitForFunction(()=>document.querySelector('#control').naturalWidth>0);
    await page.waitForTimeout(300);
    assert.deepEqual(hits,['control']);
    await page.evaluate(()=>{
      window.removed = document.querySelector('#discard');
      window.removed.remove();
      const reuse = document.querySelector('#reuse');
      reuse.src = '/photo-test/replaced';
      reuse.sizes = '320px';
    });
    await page.waitForFunction(()=>!window.removed.hasAttribute('data-fbl-photo-deferred'));
    await page.evaluate(()=>window.scrollBy(0,200));
    await page.waitForFunction(()=>['regular','responsive','reuse'].every(id=>document.getElementById(id).naturalWidth>0));
    assert.deepEqual([...hits].sort(),['control','regular','replaced','small']);
    assert.deepEqual(await dimensions(),before);
    await page.evaluate(()=>{
      const link = document.createElement('a');
      link.href = '/photo.php?example=1';
      link.style.top = '1200px';
      const img = document.createElement('img');
      img.id = 'far';
      img.loading = 'lazy';
      img.srcset = '/photo-test/far-small 240w, /photo-test/far-large 1440w';
      link.append(img);
      document.querySelector('article').prepend(link);
    });
    await page.waitForFunction(()=>document.querySelector('#far[data-fbl-photo-deferred][sizes=auto]'));
    await page.evaluate(()=>document.querySelector('#far').sizes='320px');
    const host = page.locator('#facebook-lite-settings');
    await host.locator('#open').click();
    await host.locator('[name=media]').uncheck();
    assert.equal(await page.locator('[data-fbl-photo-deferred]').count(),0);
    assert.equal(await page.locator('#responsive').getAttribute('sizes'),null);
    assert.equal(await page.locator('#far').getAttribute('sizes'),'320px');
    assert.equal(await page.locator('#reuse').getAttribute('sizes'),'320px');
    check();
  } finally { await page.close(); }
}

(async()=>{
  for (const engine of [chromium,firefox]) {
    const browser = await engine.launch();
    try {
      await run(browser);
      console.log(engine.name(),'feed photo deferral, size selection, reuse and cleanup OK');
    } finally { await browser.close(); }
  }
})().catch(error=>{console.error(error);process.exitCode=1});
