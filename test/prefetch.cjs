const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const {source}=require('./browser.cjs');

const base='https://www.facebook.com';
const cdn='https://static.xx.fbcdn.net/rsrc.php/v4/xy/r/';
const html='<!doctype html><main><div role="feed"><div role="article">Post</div></div></main><script src="/gate.js"></script>';

async function scenario(browser,{path='/',prefs={},active=false}={}) {
  const page=await browser.newPage({serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  const gate=Promise.withResolvers();
  const errors=[],requests=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const url=route.request().url();
    if(url===base+path) return route.fulfill({contentType:'text/html',body:html});
    if(url===base+'/gate.js'){
      await gate.promise;
      return route.fulfill({contentType:'text/javascript',body:'void 0;'});
    }
    requests.push(url);
    if(url.startsWith(cdn)){
      return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},
        body:'window.executed=(window.executed||0)+1;'});
    }
    return route.abort();
  });
  await page.addInitScript({content:`
    window.original=[navigator.sendBeacon,window.fetch,window.XMLHttpRequest,window.WebSocket,Node.prototype.appendChild];
    localStorage.setItem('facebook-lite-settings-v1',JSON.stringify(${JSON.stringify({telemetry:false,...prefs})}));
    ${source}`});
  try {
    await page.goto(base+path,{waitUntil:'commit'});
    await page.waitForSelector('[role=feed]');
    if(active) await page.waitForSelector('[data-fbl-layout]');
    const observed=await page.evaluate(cdn=>{
      window.insert=(...specs)=>{
        const fragment=document.createDocumentFragment();
        const links=specs.map(({name,rel='prefetch',as='',href=cdn+name})=>{
          const link=document.createElement('link');
          link.rel=rel;
          link.href=href;
          link.crossOrigin='anonymous';
          if(as) link.as=as;
          fragment.append(link);
          return link;
        });
        const inserted=document.head.appendChild(fragment);
        if(inserted!==fragment || !links.every(link=>link.parentNode===document.head)) throw Error('appendChild contract');
        return links.map(link=>link.rel);
      };
      return {
        state:document.readyState,
        hints:insert({name:'example.js'},{name:'other.js',as:'script'}),
        data:insert({href:'/api/graphql/',as:'fetch'}),
        mixed:insert({name:'mixed.js'},{name:'needed.js',rel:'preload',as:'script'}),
        required:insert({name:'required.js',rel:'preload',as:'script'}),
        foreign:insert({href:'https://static.xx.fbcdn.net.invalid/rsrc.php/v4/xy/r/foreign.js'}),
        image:insert({name:'picture.jpg',as:'image'}),
        details:insert({href:'/someone/posts/123',as:'document'},{href:'/reel/42/',as:'document'}),
        unrelated:insert({href:'/messages/',as:'document'}),
        originals:original.every((fn,i)=>fn===[navigator.sendBeacon,window.fetch,window.XMLHttpRequest,
          window.WebSocket,Node.prototype.appendChild][i])
      };
    },cdn);
    assert.deepEqual(observed,{
      state:'loading', hints:active?['','']:['prefetch','prefetch'], mixed:['prefetch','preload'],
      data:['prefetch'],
      required:['preload'], foreign:['prefetch'], image:['prefetch'], originals:true,
      details:active?['','']:['prefetch','prefetch'], unrelated:['prefetch']
    });
    if(active) {
      assert.ok(!requests.includes(cdn+'example.js'));
      assert.ok(!requests.includes(base+'/reel/42/'));
      // A real script request must still be allowed even for a skipped URL.
      await page.evaluate(url=>{
        const script=document.createElement('script');
        script.src=url;
        const fragment=document.createDocumentFragment();
        fragment.append(script);
        document.head.appendChild(fragment);
      },cdn+'example.js');
      await page.waitForFunction(()=>window.executed===1);
      assert.equal(requests.filter(url=>url===cdn+'example.js').length,1);
    }
    gate.resolve();
    await page.waitForLoadState('load');
    assert.equal(await page.evaluate(()=>Object.hasOwn(document.head,'appendChild')),false);
    assert.deepEqual(await page.evaluate(()=>insert({name:'after-load.js'})),['prefetch']);
    assert.deepEqual(errors,[]);
  } finally {
    gate.resolve();
    await page.close();
  }
}

(async()=>{
  for (const engine of [chromium,firefox]) {
    const browser=await engine.launch();
    try {
      await scenario(browser,{path:'/messages/'});
      await scenario(browser,{prefs:{prefetch:false}});
      await scenario(browser,{prefs:{enabled:false}});
      await scenario(browser,{active:true});
      console.log(engine.name(),'speculative script hints, exclusions and later script execution OK');
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
