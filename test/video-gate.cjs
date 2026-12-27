const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const {fixture}=require('./browser.cjs');

const player=id=>`<div data-video-id="${id}" style="position:relative;width:320px;height:180px">
  <video width="320" height="180" preload="auto"></video></div>`;
const html=`<!doctype html><main><div role="feed"><article role="article" data-virtualized>
  ${player(123)}${player(456)}<button data-ad-rendering-role="like_button">Like</button>
  <a style="display:block;position:relative;width:320px" href="/example/videos/title/901/"><video></video></a>
  <div role="log">${player(789)}</div>
</article></div></main><div style="height:1500px"></div>`;

function prepare() {
  const channel='comet_video_player_nextgendash__main_to_worker';
  window.delivered=[];
  window.Worker=class {
    postMessage(message) {
      delivered.push(message.events.map(e=>e.videoFBID||e.type).join(','));
    }
  };
  window.original=Worker.prototype.postMessage;
  const worker=new Worker();
  window.send=(events,transfer=[],type=channel)=>worker.postMessage({type,events},transfer);
  window.hint={type:'from_main_to_worker_prefetch',prefetchInfo:{
    prefetchKey:'123',representations:[{mimeType:'video/mp4'}]
  }};
  window.link=id=>({type:'from_main_to_worker_link_player',playerInstanceKey:'key'+id,
    playerSubOrigin:'fb_shorts_creation_feed_unit',videoFBID:id,prefetchKey:id,
    playerStateFromMain:{configFromMain:{}}});
  window.take=()=>delivered.splice(0);
}

async function run(browser) {
  const {page,check}=await fixture(browser,{html,prepare});
  const host=page.locator('#facebook-lite-settings');
  const play=page.locator('button[data-fbl-play]');
  const first=page.locator('[data-video-id="123"] button[data-fbl-play]');
  try {
    assert.deepEqual(await page.evaluate(()=>{
      send([hint,hint]);
      return take();
    }),[]);
    const passthrough=await page.evaluate(()=>{
      send([hint],[],'other_worker');
      send([{...hint,groupId:'group'}]);
      send([hint,{type:'unknown'}]);
      send([hint],[new ArrayBuffer(8)]);
      send([link('789')]);
      send([{...link('456'),playerStateFromMain:{configFromMain:{isLivePlayback:true}}}]);
      const dialog=document.createElement('div');
      dialog.setAttribute('role','dialog');
      document.body.append(dialog);
      send([hint]);
      dialog.remove();
      return take();
    });
    const prefetch='from_main_to_worker_prefetch';
    assert.deepEqual(passthrough,[prefetch,prefetch,prefetch+',unknown',prefetch,'789','456',prefetch]);
    await page.evaluate(()=>{
      send([link('123')]);
      send([link('456')]);
      scrollTo(0,950);
    });
    await page.waitForFunction(()=>scrollY>900);
    await page.evaluate(()=>scrollTo(0,0));
    await first.waitFor();
    assert.equal(await play.count(),2);
    await first.evaluate(button=>button.click());
    await page.getByRole('button',{name:'Like'}).click();
    assert.deepEqual(await page.evaluate(()=>take()),[]);
    await first.click();
    assert.deepEqual(await page.evaluate(()=>take()),['123']);
    assert.equal(await play.count(),1);

    await host.locator('#open').click();
    await host.locator('[name=videoQuality]').selectOption('480');
    assert.equal(await play.count(),1);
    assert.deepEqual(await page.evaluate(()=>take()),[]);
    await host.locator('[name=media]').uncheck();
    assert.equal(await play.count(),0);
    assert.deepEqual(await page.evaluate(()=>{
      send([hint]);
      return [Worker.prototype.postMessage===original,take()];
    }),[true,['456',prefetch]]);
    await host.locator('[name=media]').check();
    await host.locator('#close').click();
    await page.evaluate(()=>{
      send([{...link('901'),playerSubOrigin:'media_collage'}]);
      send([link('123')]);
    });
    assert.deepEqual(await page.evaluate(()=>take()),[]);
    await page.locator('a button[data-fbl-play]').press('Enter');
    assert.deepEqual(await page.evaluate(()=>[location.pathname,take()]),['/',['901']]);
    await page.evaluate(()=>{
      send([link('456')]);
      document.querySelector('[data-video-id="456"]').dataset.videoId='654';
    });
    await page.locator('[data-video-id="654"] button[data-fbl-play]').click();
    assert.deepEqual(await page.evaluate(()=>take()),[]);
    await page.evaluate(()=>{
      window.discarded=document.querySelector('[data-video-id="123"]');
      discarded.remove();
    });
    await page.waitForFunction(()=>!discarded.querySelector('[data-fbl-play]'));
    assert.deepEqual(await page.evaluate(()=>take()),[]);
    await page.evaluate(()=>{
      history.pushState({},'','/messages/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await host.waitFor({state:'detached'});
    assert.deepEqual(await page.evaluate(()=>{
      send([hint]);
      send([link('123')]);
      return [Worker.prototype.postMessage===original,take()];
    }),[true,[prefetch,'123']]);
    check();
  } finally {await page.close();}
}

(async()=>{
  for(const engine of [chromium,firefox]) {
    const browser=await engine.launch();
    try {
      await run(browser);
      console.log(engine.name(),'video worker prefetch, trusted play, exclusions and cleanup OK');
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
