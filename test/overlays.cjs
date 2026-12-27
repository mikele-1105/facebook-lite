const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const {fixture}=require('./browser.cjs');
const fs=require('node:fs');

const routes=['/some.user/posts/pfbidExample','/reel/123/','/groups/456/permalink/789/'];
const host='#facebook-lite-settings';
const detail=`<section id="detail" role="dialog" aria-modal="true" style="position:fixed;inset:0">
  <div role="main"><div role="feed"><div role="article">
    <video autoplay preload="auto"></video><img loading="eager">
    <button data-ad-rendering-role="like_button">Like</button>
  </div></div></div>
</section>`;

async function checkDetail(page) {
  const dialog=page.locator('#detail');
  assert.ok(await dialog.isVisible());
  assert.equal(await dialog.locator('[data-fbl-layout],[data-fbl-row],[data-fbl-hidden]').count(),0);
  assert.equal(await dialog.locator('video').getAttribute('preload'),'auto');
  assert.ok(await dialog.locator('video').evaluate(video=>video.autoplay));
  assert.equal(await dialog.locator('img').getAttribute('loading'),'eager');
}

async function navigation(browser) {
  const html=fs.readFileSync(require.resolve('./fixture.html'),'utf8')
    .replace('</body>','<template id="detail-template">'+detail+'</template></body>');
  const {page,check}=await fixture(browser,{html});
  try {
    await page.locator('[data-index="0"] .comment-toggle').click();
    await page.locator('[data-index="0"] .draft').fill('Draft comment');
    await page.locator('#chat-draft').fill('Draft chat');
    const toolbar=await page.locator(host).elementHandle();
    const y=await page.evaluate(async()=>{
      scrollTo(0,600);
      await new Promise(requestAnimationFrame);
      return scrollY;
    });
    assert.ok(y>0);
    const intact=async route=>{
      assert.equal(await toolbar.evaluate(node=>node===document.getElementById('facebook-lite-settings')),true,route);
      assert.equal(await page.locator('main[data-fbl-layout]').count(),1,route);
      assert.equal(await page.locator('nav').isVisible(),false,route);
      assert.equal(await page.evaluate(()=>scrollY),y,route);
      assert.equal(await page.locator('[data-index="0"] .draft').textContent(),'Draft comment');
      assert.equal(await page.locator('#chat-draft').textContent(),'Draft chat');
    };
    for (const route of routes) {
      // The URL can change before Facebook inserts the portal for the detail view.
      await page.evaluate(path=>window.fixture.route(path),route);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await intact(route);
      await page.evaluate(()=>{
        window.addEventListener('popstate',()=>document.querySelector('#detail').remove(),{once:true});
        document.body.append(document.querySelector('#detail-template').content.cloneNode(true));
      });
      await checkDetail(page);
      assert.equal(await page.locator('main[data-fbl-idle]').count(),1);
      assert.equal(await page.locator(host+' #open').isVisible(),false);
      await intact(route);
      await page.goBack();
      await page.locator('#detail').waitFor({state:'detached'});
      await intact('/');
      assert.equal(await page.locator('[data-fbl-idle]').count(),0);
      assert.equal(await page.locator(host+' #open').isVisible(),true);
    }
    await page.evaluate(()=>window.fixture.route('/groups/456/'));
    await page.locator(host).waitFor({state:'detached'});
    assert.equal(await page.locator('[data-fbl-layout],[data-fbl-row],[data-fbl-side]').count(),0);
    assert.ok(await page.locator('nav').isVisible());
    check();
  } finally {await page.close();}
}

async function direct(browser) {
  const posts='<div id="feed" role="feed"><div role="article">Post</div></div>';
  const home='<main><section aria-label="Stories"></section>'+posts+'</main>';
  const group='<main><h1>Group</h1>'+posts+'</main>';
  for (const route of routes) {
    const {page,check}=await fixture(browser,{route,html:'<body>'+detail+home});
    try {
      await page.waitForSelector('main[data-fbl-layout]');
      assert.equal(await page.locator(host).count(),1);
      await checkDetail(page);
      await page.evaluate(()=>document.querySelector('main').remove());
      await page.locator(host).waitFor({state:'detached'});
      await checkDetail(page);
      check();
    } finally {await page.close();}
  }
  for (const [route,html] of [[routes[0],detail],[routes[1],'<main><video autoplay></video></main>'],
    [routes[2],group+detail],['/groups/456/',home+detail],['/messages/',home+detail]]) {
    const {page,check}=await fixture(browser,{route,html:'<body>'+html});
    try {
      assert.equal(await page.locator(host+',[data-fbl-layout],[data-fbl-row]').count(),0,route);
      check();
    } finally {await page.close();}
  }
}

(async()=>{
  for (const engine of [chromium,firefox]) {
    const browser=await engine.launch();
    try {
      await navigation(browser);
      await direct(browser);
      console.log(engine.name(),'post, Reel and group overlays, Back, drafts, scroll and detail exclusions OK');
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
