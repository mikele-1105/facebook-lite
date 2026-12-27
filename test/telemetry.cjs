const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const {fixture}=require('./browser.cjs');

const html=`<!doctype html>
<head>
  <script type="application/json" id="__eqmc">{}</script>
  <script>
    // A page may capture the function and send its first marker before the feed exists.
    const bound=navigator.sendBeacon.bind(navigator);
    function mark(label,path='/ajax/qm/',body=new Blob(['dummy'],{type:'application/x-www-form-urlencoded'})) {
      return bound(path+'?test='+label,body);
    }
    window.early=mark('early');
  </script>
</head>
<body><main><div role="feed"><div role="article">Post</div></div></main></body>`;

async function verify(browser) {
  const {page,check}=await fixture(browser,{html,prepare:()=>{
    window.originalBeacon=navigator.sendBeacon;
    window.transport=[window.fetch,window.XMLHttpRequest,window.WebSocket];
  }});
  try {
    assert.equal(await page.evaluate(()=>window.early),true);
    check();
    const sent=[];
    await page.route('**/*?test=*',route=>{
      const request=route.request();
      if(request.method()==='POST') sent.push(new URL(request.url()).searchParams.get('test'));
      return route.fulfill({status:204});
    });
    const host=page.locator('#facebook-lite-settings');
    const toggle=host.locator('input[name=telemetry]');
    const send=async label=>assert.equal(await page.evaluate(value=>mark(value),label),true,label);
    const navigate=async path=>page.evaluate(value=>history.pushState({},'',value),path);

    await send('home');
    assert.ok(await page.evaluate(()=>{
      const results=[
        mark('other','/ajax/qm/other/'),
        mark('graphql','/api/graphql/'),
        mark('crossOrigin','https://other.invalid/ajax/qm/'),
        mark('text','/ajax/qm/','dummy'),
        mark('json','/ajax/qm/',new Blob(['{}'],{type:'application/json'}))
      ];
      const marker=document.getElementById('__eqmc');
      marker.remove();
      results.push(mark('unmarked'));
      document.head.append(marker);
      return results.every(result=>result===true);
    }));

    await host.locator('#open').click();
    assert.equal(await toggle.isChecked(),true);
    await host.locator('input[name=debug]').check();
    await host.locator('#read-stats').click();
    assert.match(await host.locator('#debug-stats').textContent(),/Đã chặn 2 beacon/);
    await toggle.uncheck();
    assert.ok(await page.evaluate(()=>navigator.sendBeacon===window.originalBeacon));
    await send('disabled');
    await toggle.check();
    await send('enabled');
    await host.locator('#close').click();

    await navigate('/reel/123/');
    await send('overlay');
    await navigate('/messages/');
    await host.waitFor({state:'detached'});
    assert.ok(await page.evaluate(()=>navigator.sendBeacon===window.originalBeacon));
    await send('messages');
    await navigate('/?sk=h_chr');
    await host.waitFor({state:'attached'});
    await send('homeAgain');
    await host.locator('#power').click();
    assert.ok(await page.evaluate(()=>navigator.sendBeacon===window.originalBeacon));
    await send('liteOff');
    await host.locator('#power').click();
    await send('liteOn');
    await page.waitForTimeout(450);
    assert.deepEqual(sent.sort(),[
      'other','graphql','crossOrigin','text','json','unmarked','disabled','overlay','messages','liteOff'
    ].sort());
    assert.ok(await page.evaluate(()=>window.transport.every((fn,i)=>fn===[window.fetch,window.XMLHttpRequest,window.WebSocket][i])));
    check();
  } finally {await page.close();}
}

(async()=>{
  for(const engine of [chromium,firefox]) {
    const browser=await engine.launch();
    try {
      await verify(browser);
      console.log(engine.name(),'early beacon, matching, unrelated requests, settings and SPA scope OK');
    } finally {await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
