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
      const feed = document.querySelector('#feed');
      const first = feed.childElementCount;
      window.fixture.add(40);
      const rows = [...feed.children].slice(first);
      let scans = 0;
      // Count full-row media queries only on the synthetic posts.
      for (const row of rows) {
        const query = row.querySelectorAll;
        row.querySelectorAll = function(selector) {
          if (/\bvideo\b/.test(selector) && /\bimg\b/.test(selector)) scans++;
          return query.call(this,selector);
        };
      }
      window.measureRows = async () => {
        const initialScans = scans;
        const counters = rows.map(row=>row.querySelector('.stats .grow'));
        const images = [];
        const updates = 24;
        for (let i=0;i<updates;i++) {
          for (const counter of counters) {
            const box = document.createElement('div');
            const value = document.createElement('span');
            value.textContent = String(100+i);
            const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
            icon.setAttribute('width','12');
            icon.setAttribute('height','12');
            box.append(value,icon);
            counter.replaceChildren(box);
          }
          if (i%4===0) {
            const img = document.createElement('img');
            img.loading = 'eager';
            const wrapper = document.createElement('div');
            wrapper.append(img);
            counters[i].append(wrapper);
            images.push(img);
          }
          // Allow both the MutationObserver and its queued rendering work to run.
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          if (i%4===0 && images.at(-1).loading!=='lazy') throw Error('Missed inserted image');
        }
        return {
          rows:rows.length, updates, counterReplacements:rows.length*updates,
          imagesInserted:images.length, imagesRestored:images.filter(img=>img.loading==='eager').length,
          initialScans, fullMediaScans:scans-initialScans
        };
      };
    });
    await page.waitForFunction(()=>document.querySelectorAll('#feed [data-fbl-row]').length===60);
    await cdp.send('HeapProfiler.collectGarbage');
    const start = await metrics();
    const counts = await page.evaluate(()=>window.measureRows());
    const end = await metrics();
    assert.equal(counts.initialScans,counts.rows,'Media scan counter did not match initial scan');
    if (script===source) assert.ok(counts.fullMediaScans<=counts.imagesInserted*2,'Rescanned decorative updates');
    assert.equal(counts.imagesRestored,counts.imagesInserted,'Removed image retained Lite settings');
    check();
    return {
      sha256:createHash('sha256').update(script).digest('hex'), ...counts,
      mainMs:Math.round((end.TaskDuration-start.TaskDuration)*1000),
      scriptMs:Math.round((end.ScriptDuration-start.ScriptDuration)*1000)
    };
  } finally { await page.close(); }
}

(async()=>{
  const scripts = [source];
  if (process.argv[2]) scripts.unshift(fs.readFileSync(process.argv[2],'utf8'));
  const browser = await chromium.launch();
  try {
    const samples = [];
    for (let round=0;round<3;round++) {
      for (const script of scripts) {
        const result = await measure(browser,script);
        samples.push(result);
        console.log(result);
      }
      scripts.reverse();
    }
    fs.mkdirSync('test-results',{recursive:true});
    fs.writeFileSync('test-results/mutations.json',JSON.stringify({browser:browser.version(),samples},null,2)+'\n');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
