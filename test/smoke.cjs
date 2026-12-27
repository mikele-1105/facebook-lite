const {chromium,firefox}=require('playwright');
const assert = require('node:assert/strict');
const fs=require('node:fs');
const {fixture}=require('./browser.cjs');
const host='#facebook-lite-settings';
const row=i=>'[data-index="'+i+'"]';
async function test(browser,name) {
  const {page,check}=await fixture(browser);
  const ui = page.locator(host);
  await ui.waitFor({state:'attached'});
  const show = selector=>page.locator(selector).isVisible();
  const change = async (field,value)=>{
    await ui.locator('#open').click();
    const input=ui.locator('[name="'+field+'"]');
    if (typeof value==='boolean') await input.setChecked(value);
    else await input.selectOption(value);
    await ui.locator('#close').click();
  };
  for(const selector of ['#composer','[role=navigation]','[role=complementary]',...[2,3,4,5].map(row)]) {
    assert.equal(await show(selector),false,selector);
  }
  for(const selector of ['#stories','#chat','[aria-label=Messenger]','[aria-label="Thông báo"]',...[0,1,6,7].map(row)]) {
    assert.equal(await show(selector),true,selector);
  }
  assert.equal(await page.locator('[data-fbl-row]').count(),20);
  assert.equal(await page.locator('video').getAttribute('preload'),'none');
  await page.screenshot({path:'test-results/'+name+'-feed.png'});
  await ui.locator('#open').click();
  await page.screenshot({path:'test-results/'+name+'-settings.png'});
  await ui.locator('input[name=width]').fill('760');
  await ui.locator('input[name=width]').dispatchEvent('change');
  await ui.locator('#close').click();
  assert.equal(await page.locator('main').evaluate(el=>el.offsetWidth),760);
  await change('theme','dark');
  await page.screenshot({path:'test-results/'+name+'-dark.png'});
  await change('filters',false);
  assert.ok(await show(row(2)));
  await change('filters',true);
  assert.ok(!await show(row(2)));
  await page.locator(row(0)+' .like').click();
  assert.equal(await page.locator(row(0)+' .like').getAttribute('aria-pressed'),'true');
  await page.locator(row(0)+' .comment-toggle').click();
  await page.locator(row(0)+' .reply').click();
  await page.locator(row(0)+' .draft').fill('Bình luận thử');
  await page.locator('#chat-draft').fill('Bản nháp thử');
  await page.locator(row(0)+' .share').click();
  assert.ok(await show(row(0)+' .send'));
  await page.locator(row(0)+' .share').click();
  await page.evaluate(()=>window.fixture.add(80));
  await page.waitForFunction(()=>document.querySelectorAll('[data-fbl-row]').length===100);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await page.waitForTimeout(350);
  const far=await page.locator('[data-fbl-row]:not([data-fbl-hidden]) > [role=article]')
    .evaluateAll(nodes=>nodes.filter(n=>!n.checkVisibility({contentVisibilityAuto:true})).length);
  assert.ok(far>70, 'Distant cards: '+far);
  assert.ok(await page.locator('[data-fbl-virtual]').count());
  await page.evaluate(()=>window.fixture.route('/groups/example'));
  await ui.waitFor({state:'detached'});
  assert.equal(await page.locator('[data-fbl-row],[data-fbl-virtual],[data-fbl-side],[data-fbl-hidden]').count(),0);
  assert.equal(await page.locator('video').getAttribute('preload'),'auto');
  await page.evaluate(()=>window.fixture.route('/?sk=h_chr'));
  await ui.waitFor({state:'attached'});
  assert.equal(await page.locator(row(0)+' .draft').textContent(),'Bình luận thử');
  assert.equal(await page.locator('#chat-draft').textContent(),'Bản nháp thử');
  await page.evaluate(()=>{
    const n=document.querySelector('[data-index="1"]').cloneNode(true);
    n.dataset.index='new'; n.removeAttribute('data-fbl-row');
    document.querySelector('#feed').prepend(n);
  });
  await page.waitForSelector('[data-fbl-pending]',{state:'attached'});
  await ui.locator('#refresh').click();
  assert.equal(await page.locator('[data-fbl-pending]').count(),0);
  assert.equal(await page.locator('#chat-draft').textContent(),'Bản nháp thử');
  await ui.locator('#power').click();
  assert.equal(await page.locator('[data-fbl-layout],[data-fbl-side],[data-fbl-row]').count(),0);
  assert.equal(await show('#composer'),true);
  await ui.locator('#power').click();
  assert.ok(!await show('#composer'));
  await page.reload();
  await page.waitForSelector('[data-fbl-layout=dark]');
  assert.equal(await page.locator('main').evaluate(el=>el.offsetWidth),760);
  await page.setViewportSize({width:410,height:830});
  await ui.locator('#open').click();
  assert.ok(await ui.locator('dialog').evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
  check();
  await page.close();
  console.log(name,'feed, interactions, drafts, restoration, pagination, preferences OK');
}

async function nativeShape(browser) {
  const html='<body><div role="main"><div aria-label="Tin"></div><section><div data-virtualized><div data-ad-rendering-role="like_button"></div><div role="article">reply</div></div></section></div></body>';
  const {page,check}=await fixture(browser,{html,route:'/?sk=h_nor'});
  assert.equal(await page.locator('[data-fbl-row]').count(),1);
  assert.equal(await page.locator('[role=article][data-fbl-row]').count(),0);
  await page.evaluate(()=>document.querySelector('section').replaceChildren());
  await page.waitForTimeout(100);
  assert.equal(await page.locator('[data-fbl-row]').count(),0);
  check();
  await page.close();
}
(async()=>{
  fs.mkdirSync('test-results',{recursive:true});
  for(const engine of [chromium,firefox]) {
    const browser=await engine.launch();
    try {await test(browser,engine.name());await nativeShape(browser);}
    finally {await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
