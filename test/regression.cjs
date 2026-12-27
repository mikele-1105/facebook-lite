const {chromium,firefox}=require('playwright');
const {fixture}=require('./browser.cjs');
const assert=require('node:assert/strict');

async function mutationCases(browser) {
  const {page,check}=await fixture(browser);
  const host=page.locator('#facebook-lite-settings');
  const slot='[data-index="0"]';
  await page.waitForSelector('[data-fbl-row]');
  await page.evaluate(()=>{
    const outer=document.querySelector('[data-index="0"]');
    const wrapper=document.createElement('section');
    wrapper.setAttribute('data-virtualized','');
    outer.firstElementChild.append(wrapper);
    const region=document.createElement('div');
    region.setAttribute('role','region');
    region.setAttribute('aria-label','Bình luận');
    wrapper.append(region);
    const chat=document.createElement('div');
    chat.setAttribute('role','dialog');
    const image=document.createElement('img');
    image.loading='eager';
    chat.append(image);
    outer.firstElementChild.append(chat);
    for (const id of ['embedded','eager','dialog-frame','invisible']) {
      const frame=document.createElement('iframe');
      frame.id=id;
      frame.src='about:blank';
      if (id==='eager') frame.loading='eager';
      if (id==='invisible') frame.hidden=true;
      (id==='dialog-frame'?chat:outer.firstElementChild).append(frame);
    }
  });
  await page.waitForSelector('[data-fbl-collapsed]',{state:'attached'});
  await page.waitForSelector('#embedded[loading=lazy]',{state:'attached'});
  assert.equal(await page.locator('#eager').getAttribute('loading'),'eager');
  assert.equal(await page.locator('#dialog-frame').getAttribute('loading'),null);
  assert.equal(await page.locator('#invisible').getAttribute('loading'),null);
  assert.equal(await page.locator(slot+' [role=dialog] img').getAttribute('loading'),'eager');
  await page.evaluate(()=>{
    const box=document.querySelector('[data-index="0"] [data-virtualized]');
    const img=document.createElement('img');
    img.id='nested-media';
    img.loading='eager';
    box.append(img);
    document.querySelector('[data-index="0"] .comment-toggle').setAttribute('aria-expanded','true');
  });
  await page.waitForSelector('#nested-media[loading=lazy]',{state:'attached'});
  assert.equal(await page.locator('[data-fbl-collapsed]').count(),0);
  await page.evaluate(()=>{
    window.detached=document.querySelector('#nested-media');
    window.detached.remove();
  });
  await page.waitForFunction(()=>window.detached.loading==='eager');
  await page.locator('#chat-draft').fill('Nội dung thử');
  await page.evaluate(()=>document.querySelector('#chat').hidden=true);
  const [dialog]=await Promise.all([
    new Promise(resolve=>page.once('dialog',async d=>{await d.dismiss();resolve(d.type());})),
    host.locator('#refresh').click()
  ]);
  assert.equal(dialog,'alert');
  assert.equal(await page.locator('#chat-draft').textContent(),'Nội dung thử');
  await host.locator('#open').click();
  await host.locator('input[name=comments]').uncheck();
  assert.equal(await page.locator('[data-fbl-picker]').count(),0);
  await host.locator('input[name=comments]').check();
  assert.ok(await page.locator('[data-fbl-picker]').count()>0);
  await host.locator('input[name=media]').uncheck();
  assert.equal(await page.locator('#embedded').getAttribute('loading'),null);
  assert.equal(await page.locator('video').getAttribute('preload'),'auto');
  await host.locator('input[name=media]').check();
  assert.equal(await page.locator('video').getAttribute('preload'),'none');
  await host.locator('input[name=virtual]').uncheck();
  assert.equal(await page.locator('[data-fbl-virtual]').count(),0);
  await host.locator('input[name=virtual]').check();
  assert.equal(await page.locator('[data-fbl-virtual]').count(),1);
  await host.locator('#close').click();
  await page.evaluate(()=>window.fixture.route('/messages/t/42'));
  await host.waitFor({state:'detached'});
  assert.equal(await page.locator('[data-fbl-collapsed],[data-fbl-picker],[data-fbl-row],[data-fbl-virtual]').count(),0);
  check();
  await page.close();
}

async function shellChanges(browser) {
  const {page,check}=await fixture(browser);
  const host=page.locator('#facebook-lite-settings');
  await host.waitFor({state:'attached'});
  assert.equal(await host.locator('dialog').count(),0);
  await host.locator('#open').click();
  await host.locator('#close').click();
  await host.locator('#open').click();
  assert.equal(await host.locator('dialog').count(),1);
  await host.locator('#close').click();

  await page.evaluate(()=>{
    const side=document.createElement('aside');
    side.id='late-side';
    side.setAttribute('role','complementary');
    side.textContent='Sidebar';
    document.querySelector('main').after(side);
  });
  await page.waitForSelector('#late-side[data-fbl-side]',{state:'attached'});
  await page.evaluate(()=>{
    window.previousMain=document.querySelector('main');
    const main=document.createElement('main');
    const feed=document.createElement('section');
    feed.setAttribute('role','feed');
    main.append(feed);
    previousMain.replaceWith(main);
  });
  await page.waitForSelector('main[data-fbl-layout]',{state:'attached'});
  assert.equal(await page.evaluate(()=>previousMain.hasAttribute('data-fbl-layout')),false);
  assert.equal(await host.count(),1);
  await page.evaluate(()=>window.fixture.route('/messages/'));
  await host.waitFor({state:'detached'});
  assert.ok(await page.locator('#late-side').isVisible());
  check();
  await page.close();
}

async function failureCase(browser) {
  const {page,check}=await fixture(browser,{prepare:()=>{
    window.IntersectionObserver=class {constructor(){throw Error('fixture only')}};
    window.orig=[window.WebSocket,window.fetch,window.XMLHttpRequest,window.setInterval,window.history.pushState];
  }});
  assert.equal(await page.locator('[data-fbl-hidden]').count(),4);
  assert.equal(await page.locator('video').getAttribute('preload'),'auto');
  assert.ok(await page.evaluate(()=>window.orig.every((fn,i)=>fn===[window.WebSocket,window.fetch,window.XMLHttpRequest,window.setInterval,window.history.pushState][i])));
  await page.locator('#facebook-lite-settings #open').click();
  await page.locator('#facebook-lite-settings [name=debug]').check();
  assert.match(await page.locator('#facebook-lite-settings #debug-stats').textContent(),/media/);
  check();
  await page.close();
}

async function routeCases(browser) {
  const {page,check}=await fixture(browser,{route:'/groups/example'});
  const host=page.locator('#facebook-lite-settings');
  assert.equal(await host.count(),0);
  for(let i=0;i<6;i++) {
    await page.evaluate(()=>window.fixture.route('/?sk=h_nor'));
    await host.waitFor({state:'attached'});
    assert.equal(await host.count(),1);
    await page.evaluate(()=>window.fixture.route('/profile.php?id=42'));
    await host.waitFor({state:'detached'});
    assert.equal(await page.locator('[data-fbl-layout], [data-fbl-row], [data-fbl-side]').count(),0);
    assert.equal(await page.locator('video').getAttribute('preload'),'auto');
  }
  check();
  await page.close();
  const login=await fixture(browser,{html:'<body><main><div role="feed"><div role="article">test</div></div></main><input type="password"></body>'});
  assert.equal(await login.page.locator('#facebook-lite-settings').count(),0);
  login.check();
  await login.page.close();
}
(async()=>{
  for(const engine of [chromium,firefox]) {
    const browser=await engine.launch();
    try {
      await mutationCases(browser);await shellChanges(browser);await failureCase(browser);await routeCases(browser);
      console.log(engine.name(),'nested DOM, draft guard, failure isolation, SPA cleanup OK');
    } finally {await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
