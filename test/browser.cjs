const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
const source = read('../facebook-lite.user.js');
const base = 'https://www.facebook.com';
async function fixture(browser, {lite=true,route='/',html,prepare}={}) {
  const page = await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  page.setDefaultTimeout(5500);
  const errors = [], external = [];
  page.on('pageerror', error=>errors.push(error.message));
  await page.route('**/*',request=>{
    const url = new URL(request.request().url());
    if (url.origin===base && request.request().isNavigationRequest()) {
      return request.fulfill({contentType:'text/html; charset=utf-8',body:html || read('fixture.html'),
        headers:{'Content-Security-Policy':"require-trusted-types-for 'script'"}});
    }
    if (url.origin===base && url.pathname.endsWith('/fixture.js')) return request.fulfill({contentType:'text/javascript; charset=utf-8',body:read('fixture.js')});
    if (url.pathname!=='/favicon.ico') external.push(url.hostname);
    return request.abort();
  });
  if (prepare) await page.addInitScript(prepare);
  if (lite) await page.addInitScript({content:source});
  await page.goto(base+route);
  await page.waitForTimeout(200);
  return {page,check:()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[]);}};
}
module.exports = {fixture,source};
