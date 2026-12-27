const {chromium} = require('playwright');
const {strict:assert}=require('node:assert');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {fixture,source}=require('./browser.cjs');
async function measure(browser,lite){
  const {page,check}=await fixture(browser,{lite});
  try {
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const results=[];
    for(let cycle=1;cycle<=6;cycle++){
      await page.evaluate(()=>{
        const feed=document.querySelector('#feed');
        feed.replaceChildren();
        window.fixture.add(100);
        scrollTo(0,document.body.scrollHeight);
      });
      await page.waitForTimeout(300);
      await page.evaluate(()=>scrollTo(0,0));
      await page.waitForTimeout(300);
      await cdp.send('HeapProfiler.collectGarbage');
      const {metrics}=await cdp.send('Performance.getMetrics');
      const counters=Object.fromEntries(metrics.map(({name,value})=>[name,value]));
      const row={lite,cycle,dom:await page.locator('*').count(),nodes:counters.Nodes,
        heap:counters.JSHeapUsedSize,listeners:counters.JSEventListeners};
      assert.equal(await page.locator('[data-fbl-row]').count(),lite?100:0);
      assert.equal(await page.locator('[data-fbl-pending]').count(),0);
      console.log(row);
      results.push(row);
    }
    check();
    return results;
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch();
  try {
    const samples=[...await measure(browser,false),...await measure(browser,true)];
    fs.mkdirSync('test-results',{recursive:true});
    const sha256=createHash('sha256').update(source).digest('hex');
    fs.writeFileSync('test-results/recycle.json',JSON.stringify({sha256,browser:browser.version(),samples},null,2));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
