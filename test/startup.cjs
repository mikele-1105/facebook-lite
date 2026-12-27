const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const {source}=require('./browser.cjs');

function layout(){
  const visible=selector=>document.querySelector(selector).checkVisibility({opacityProperty:true,visibilityProperty:true});
  return {
    width:document.querySelector('main').offsetWidth,
    sidebar:visible('nav'),
    content:visible('main > div') && (!document.querySelector('input') || visible('input')),
    banner:visible('header')
  };
}

const native={width:990,sidebar:true,content:true,banner:true};
const lite={...native,width:680,sidebar:false};

async function startup(browser,{name,path='/',prefs={},login=false,late=false,expected=native}){
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const url='https://www.facebook.com'+path;
  // Keep the parser blocked until we inspect the first frame with feed content.
  const gate=Promise.withResolvers();
  const html=`<!doctype html><style>main{width:990px}</style>
    <header role="banner"><button aria-label="Messenger">Chat</button></header>
    <nav role="navigation">Sidebar</nav>
    <main>${login?'<input type="password">':''}
      <div ${late?'':'role="feed"'}><div role="article">Post</div></div>
    </main>
    <script>requestAnimationFrame(()=>{
      window.first={state:document.readyState,layout:(${layout})()};
    });</script>
    <script src="/gate.js"></script>`;
  await page.route('**/*',async route=>{
    const target=route.request().url();
    if(target===url) return route.fulfill({contentType:'text/html',body:html});
    if(target==='https://www.facebook.com/gate.js'){
      await gate.promise;
      return route.fulfill({contentType:'text/javascript',body:'void 0;'});
    }
    return route.abort();
  });
  await page.addInitScript({content:`localStorage.setItem("facebook-lite-settings-v1",JSON.stringify(${JSON.stringify(prefs)}));\n${source}`});
  try {
    await page.goto(url,{waitUntil:'commit'});
    await page.waitForFunction(()=>!!window.first);
    const first=await page.evaluate(()=>window.first);
    gate.resolve();
    await page.waitForLoadState('load');
    assert.equal(first.state,'loading',name);
    assert.deepEqual(first.layout,expected,name+' before DOMContentLoaded');
    assert.deepEqual(await page.evaluate(layout),expected,name+' after load');
    if(late){
      await page.evaluate(()=>{
        const feed=document.createElement('div');
        feed.setAttribute('role','feed');
        feed.append(document.querySelector('main > div > div'));
        document.querySelector('main').replaceChildren(feed);
      });
      await page.waitForFunction(()=>document.querySelector('main').offsetWidth===680);
      assert.deepEqual(await page.evaluate(layout),lite,'late feed recognition');
    }
    if(!expected.sidebar || late){
      await page.evaluate(()=>history.pushState({},'','/groups/example'));
      await page.waitForFunction(()=>document.querySelector('main').offsetWidth===990);
      assert.deepEqual(await page.evaluate(layout),native,'SPA layout cleanup');
    }
    assert.deepEqual(errors,[]);
  } finally {
    gate.resolve();
    await page.close();
  }
}

(async()=>{
  for(const engine of [chromium,firefox]){
    const browser=await engine.launch();
    try {
      await startup(browser,{name:'login',login:true});
      await startup(browser,{name:'group',path:'/groups/example'});
      await startup(browser,{name:'disabled',prefs:{enabled:false}});
      await startup(browser,{name:'layout off',prefs:{layout:false}});
      await startup(browser,{name:'late',late:true});
      await startup(browser,{name:'home',expected:lite});
      await startup(browser,{name:'saved width',path:'/?sk=h_chr',prefs:{width:760},expected:{...lite,width:760}});
      console.log(engine.name(),'early layout, exclusions, late feed and SPA cleanup OK');
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
