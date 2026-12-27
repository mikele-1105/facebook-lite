const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { setTimeout: wait } = require('node:timers/promises');

// Use Chrome's own tab visibility. Automation frameworks can emulate focus in every tab.
const script = fs.readFileSync('facebook-lite.user.js','utf8');
const sha256 = require('node:crypto').createHash('sha256').update(script).digest('hex');
const profile = fs.mkdtempSync(path.join(os.tmpdir(),'fb-lite-idle-'));
const browser = spawn(chromium.executablePath(), [
  '--headless=new','--remote-debugging-pipe','--no-first-run','--no-default-browser-check',
  '--disable-background-networking','--disable-component-update','--disable-sync',
  '--user-data-dir='+profile,'about:blank'
],{stdio:['ignore','ignore','ignore','pipe','pipe']});
const replies = new Map();
let sequence = 0, buffer = '';
function send(method, params={}, sessionId) {
  return new Promise((resolve,reject)=>{
    const id = ++sequence;
    replies.set(id,{resolve,reject});
    browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
  });
}
const files = {
  '/':['text/html',fs.readFileSync('test/fixture.html','base64')],
  '/fixture.js':['text/javascript',fs.readFileSync('test/fixture.js','base64')]
};
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data',part=>{
  buffer += part;
  const messages = buffer.split('\0');
  buffer = messages.pop();
  for (const line of messages) {
    const {id,error,result,method,params,sessionId} = JSON.parse(line);
    if (method === 'Fetch.requestPaused') {
      const url = new URL(params.request.url);
      const asset = url.origin==='https://www.facebook.com' && files[url.pathname];
      send('Fetch.fulfillRequest',{requestId:params.requestId,responseCode:asset?200:404,
        responseHeaders:[{name:'Content-Type',value:(asset?.[0]||'text/plain')+'; charset=utf-8'}],
        body:asset?.[1]||''},sessionId);
    }
    if (!replies.has(id)) continue;
    const pending = replies.get(id);
    replies.delete(id);
    if (error) pending.reject(Error(error.message));
    else pending.resolve(result);
  }
});
async function setup(lite) {
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const call=(method,params)=>send(method,params,sessionId);
  const evaluate=async expression=>{
    const response=await call('Runtime.evaluate',{expression,returnByValue:true});
    if (response.exceptionDetails) throw Error(response.exceptionDetails.text);
    return response.result.value;
  };
  await call('Page.enable');
  await call('Performance.enable');
  await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
  if (lite) await call('Page.addScriptToEvaluateOnNewDocument',{source:script});
  await call('Page.navigate',{url:'https://www.facebook.com/'});
  for (let i=0;i<100 && !await evaluate('!!window.fixture');i++) await wait(50);
  assert.equal(await evaluate('!!window.fixture'),true);
  await evaluate('window.fixture.add(80)');
  await wait(500);
  assert.equal(await evaluate('!!document.getElementById("facebook-lite-settings")'),lite);
  await evaluate('document.querySelector("#chat-draft").textContent="draft";scrollTo(0,800);void 0');
  await wait(300);
  await evaluate('window.visibilityLog=[]; document.addEventListener("visibilitychange",()=>visibilityLog.push(document.hidden)); void 0');
  const y = await evaluate('scrollY');
  async function restore() {
    await send('Target.activateTarget',{targetId});
    await wait(350);
    assert.equal(await evaluate('!document.hidden && !document.querySelector("[data-fbl-idle]")'),true);
    assert.equal(await evaluate('document.querySelector("#chat-draft").textContent==="draft"'),true);
    assert.equal(await evaluate('scrollY'),y);
    return {lite,restored:true};
  }
  async function snapshot(){
    const state=await evaluate('({hidden:document.hidden, liteIdle:!!document.querySelector("[data-fbl-idle]"), becameVisible:visibilityLog.includes(false), chat:!!document.querySelector("#chat-draft"),posts:document.querySelectorAll(".slot").length})');
    const {metrics}=await call('Performance.getMetrics');
    const values=Object.fromEntries(metrics.map(x=>[x.name,x.value]));
    return {...state,lite,heap:values.JSHeapUsedSize,taskSeconds:values.TaskDuration,scriptSeconds:values.ScriptDuration};
  }
  return {snapshot,restore};
}
async function main() {
  const runs=[await setup(false),await setup(true)];
  const blank=await send('Target.createTarget',{url:'about:blank'});
  await send('Target.activateTarget',blank);
  await wait(1000);
  const seconds=Number(process.env.SECONDS_IDLE||1800);
  const samples=[];
  const start=performance.now();
  do {
    const rows=await Promise.all(runs.map(run=>run.snapshot()));
    const elapsed=(performance.now()-start)/1000;
    console.log(elapsed.toFixed(1),JSON.stringify(rows));
    assert.ok(rows.every(row=>row.hidden && !row.becameVisible && row.liteIdle===row.lite && row.posts===100 && row.chat));
    samples.push({elapsed,rows});
    fs.mkdirSync('test-results',{recursive:true});
    fs.writeFileSync('test-results/idle.json',JSON.stringify({sha256,samples},null,2));
    if (elapsed>=seconds) break;
    await wait(Math.min(60000,Math.ceil((seconds-elapsed)*1000)));
  } while (true);
  const restored=[];
  for (const run of runs) restored.push(await run.restore());
  fs.writeFileSync('test-results/idle.json',JSON.stringify({sha256,samples,restored},null,2));
  console.log('Restored both tabs with draft and scroll position');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
  browser.once('exit',()=>fs.rmSync(profile,{recursive:true,force:true,maxRetries:3}));
  await send('Browser.close');
});
