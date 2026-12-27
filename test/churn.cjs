const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');
const {fixture, source} = require('./browser.cjs');

async function measure(browser, script) {
  const {page, check} = await fixture(browser, {lite:false, prepare:script});
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    async function metrics() {
      const {metrics} = await cdp.send('Performance.getMetrics');
      return Object.fromEntries(metrics.map(({name,value}) => [name,value]));
    }
    await page.evaluate(()=>{
      window.fixture.add(80);
      for (const slot of document.querySelectorAll('.slot')) {
        const group=document.createElement('div');
        for (let i=0;i<10;i++) group.append(document.createElement('img'));
        slot.append(group);
      }
    });
    await page.waitForFunction(()=>document.querySelectorAll('.slot img[loading=lazy]').length >= 1000);
    await page.waitForTimeout(250);
    await cdp.send('HeapProfiler.collectGarbage');
    const start = await metrics();
    await page.evaluate(async()=>{
      const counters=document.querySelectorAll('.stats .grow');
      for (let i=0;i<60;i++) {
        for (const item of counters) item.textContent=String(200+i);
        await new Promise(requestAnimationFrame);
      }
      await new Promise(requestAnimationFrame);
    });
    const end = await metrics();
    assert.equal(await page.locator('[data-fbl-row]').count(),100);
    check();
    return {
      sha256:createHash('sha256').update(script).digest('hex'),
      heapAfterGCBytes:start.JSHeapUsedSize,
      listeners:start.JSEventListeners,
      nodes:start.Nodes,
      mainMs:Math.round((end.TaskDuration-start.TaskDuration)*1000),
      scriptMs:Math.round((end.ScriptDuration-start.ScriptDuration)*1000)
    };
  } finally {
    await page.close();
  }
}

(async()=>{
  const scripts=[source];
  if (process.argv[2]) scripts.unshift(fs.readFileSync(process.argv[2],'utf8'));
  const browser=await chromium.launch();
  try {
    const samples=[];
    for(let round=0;round<3;round++){
      for(const script of scripts) {
        const result=await measure(browser,script);
        samples.push(result);
        console.log(result);
      }
      scripts.reverse();
    }
    fs.mkdirSync('test-results',{recursive:true});
    fs.writeFileSync('test-results/churn.json',JSON.stringify({browser:browser.version(),samples},null,2)+'\n');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
