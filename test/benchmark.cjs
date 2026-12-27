const fs=require('node:fs');
const { chromium } = require('playwright');
const { fixture,source }=require('./browser.cjs');
const { createHash }=require('node:crypto');
const { strict:assert }=require('node:assert');

async function run(browser,lite) {
  const {page,check}=await fixture(browser,{lite});
  try {
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
    const samples=[];
    for (const count of [100,300,500]) {
      await page.evaluate(count=>window.fixture.add(count-document.querySelectorAll('.slot').length),count);
      await page.waitForTimeout(450);
      const start=await metrics();
      const timing=await page.evaluate(async()=>{
        const tasks=[];
        const observer=new PerformanceObserver(entries=>tasks.push(...entries.getEntries().map(x=>x.duration)));
        observer.observe({type:'longtask'});
        const gaps=[];
        let last;
        const end=document.documentElement.scrollHeight-innerHeight;
        for(let y=scrollY;y<end+580;y+=580) {
          const now=await new Promise(resolve=>requestAnimationFrame(resolve));
          if(last) gaps.push(now-last);
          last=now;
          scrollTo(0,Math.min(y,end));
        }
        await new Promise(resolve=>setTimeout(resolve,200));
        observer.disconnect();
        const hidden=document.querySelectorAll('[data-fbl-hidden]').length;
        const far=[...document.querySelectorAll('[data-fbl-row]:not([data-fbl-hidden]) > [role=article]')]
          .filter(node=>!node.checkVisibility({contentVisibilityAuto:true})).length;
        return {frames:gaps.length,slowFrames:gaps.filter(g=>g>33.4).length,
          longTasks:tasks.length,longTaskMs:Math.round(tasks.reduce((a,b)=>a+b,0)),
          dom:document.querySelectorAll('*').length,hidden,far,rendered:document.querySelectorAll('.slot').length-far-hidden,
          scroll:Math.round(scrollY)};
      });
      const stop=await metrics();
      await page.waitForTimeout(2000);
      const idle=await metrics();
      await cdp.send('HeapProfiler.collectGarbage');
      const gc=await metrics();
      if (lite) assert.ok(timing.far>count-25);
      const sample={lite,count,...timing,heapMiB:+(stop.JSHeapUsedSize/1048576).toFixed(2),
        heapAfterGCMiB:+(gc.JSHeapUsedSize/1048576).toFixed(2),
        scrollMainMs:Math.round((stop.TaskDuration-start.TaskDuration)*1000),
        scrollScriptMs:Math.round((stop.ScriptDuration-start.ScriptDuration)*1000),
        idleMainMsPerSec:+((idle.TaskDuration-stop.TaskDuration)*1000/(idle.Timestamp-stop.Timestamp)).toFixed(2)};
      samples.push(sample);
      console.log(JSON.stringify(sample));
    }
    check();
    return samples;
  } finally { await page.close(); }
}

(async()=>{
  const browser=await chromium.launch();
  try {
    const samples=[...await run(browser,false),...await run(browser,true)];
    fs.mkdirSync('test-results',{recursive:true});
    const sha256=createHash('sha256').update(source).digest('hex');
    fs.writeFileSync('test-results/benchmark.json',JSON.stringify({sha256,browser:browser.version(),samples},null,2));
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
