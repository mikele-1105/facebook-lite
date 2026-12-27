const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const {fixture}=require('./browser.cjs');

async function run(browser,lite) {
  const {page,check}=await fixture(browser,{lite,prepare:()=>{
    window.transport=[navigator.sendBeacon,window.fetch,window.XMLHttpRequest,window.WebSocket];
  }});
  const hits=new Set();
  try {
    await page.route('**/lite-test/**',route=>{
      hits.add(new URL(route.request().url()).pathname.split('/').pop());
      return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>'});
    });
    await page.evaluate(()=>{
      for (const [id,selector] of Object.entries({left:'nav',right:'aside',composer:'#composer',chat:'#chat',header:'header'})) {
        const img=document.createElement('img');
        img.id=id+'-probe';
        img.loading='eager';
        document.querySelector(selector).append(img);
      }
      const video=document.createElement('video');
      video.autoplay=true;
      video.preload='auto';
      document.querySelector('nav').append(video);
    });
    const hidden=['left','right','composer'];
    // Model a later source assignment, after the regions are mounted.
    await page.evaluate(()=>{
      for(const img of document.querySelectorAll('img[id$="-probe"]')) {
        img.src='/lite-test/'+img.id.split('-')[0];
      }
    });
    await page.waitForFunction(()=>document.querySelector('#chat-probe').naturalWidth>0 &&
      document.querySelector('#header-probe').naturalWidth>0);
    await page.waitForTimeout(450);
    const initial=hits.size;
    assert.deepEqual([...hits].sort(),(lite?['chat','header']:['chat','header',...hidden]).sort());
    if (lite) {
      const video=page.locator('nav video');
      assert.equal(await video.getAttribute('preload'),'none');
      assert.equal(await video.evaluate(el=>el.autoplay),false);
      await page.evaluate(()=>{
        document.querySelector('#chat').append(document.querySelector('#right-probe'));
        document.querySelector('#left-probe').loading='eager';
      });
      await page.waitForFunction(()=>document.querySelector('#right-probe').loading==='eager');
      const host=page.locator('#facebook-lite-settings');
      await host.locator('#open').click();
      await host.locator('[name=media]').uncheck();
      assert.equal(await video.getAttribute('preload'),'auto');
      assert.equal(await video.evaluate(el=>el.autoplay),true);
      assert.equal(await page.locator('#composer-probe').getAttribute('loading'),'eager');
      await host.locator('[name=layout]').uncheck();
      await page.waitForFunction(()=>[...document.querySelectorAll('img[id$="-probe"]')].every(el=>el.naturalWidth>0));
      assert.equal(hits.size,5);
    }
    assert.ok(await page.evaluate(()=>window.transport.every((fn,i)=>fn===[navigator.sendBeacon,window.fetch,window.XMLHttpRequest,window.WebSocket][i])));
    check();
    return initial;
  } finally {await page.close();}
}

(async()=>{
  for (const engine of [chromium,firefox]) {
    const browser=await engine.launch();
    try {
      const native=await run(browser,false);
      const lite=await run(browser,true);
      console.log(engine.name(),{native,lite},'hidden media deferred, chat and header loaded, restoration OK');
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
