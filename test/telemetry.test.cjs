const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=['scope','telemetry'].map(file=>fs.readFileSync('src/'+file+'.js','utf8')).join('\n');
const body=new Blob(['sample'],{type:'application/x-www-form-urlencoded'});

function setup() {
  const calls=[];
  function original(...args) {
    calls.push({receiver:this,args});
    return false;
  }
  const navigator=Object.create({sendBeacon:original});
  const location=new URL('https://www.facebook.com/');
  const document={baseURI:location.href,getElementById:id=>id==='__eqmc',querySelector:()=>null};
  const prefs={enabled:true,telemetry:true};
  const filter=vm.runInNewContext(code+'\ntimingBeaconFilter()', {URL,Blob,document,location,prefs,navigator});
  return {navigator,original,prefs,document,filter,calls};
}

test('disabled filter leaves the inherited function intact and releases cached references',()=>{
  const {navigator,original,filter,prefs,calls}=setup();
  prefs.telemetry=false;
  filter.sync(true);
  assert.equal(navigator.sendBeacon,original);
  prefs.telemetry=true;
  filter.sync(true);
  const cached=navigator.sendBeacon.bind(navigator);
  assert.equal(cached('/ajax/qm/',body),true);
  assert.equal(filter.count(),1);
  assert.equal(calls.length,0);
  prefs.enabled=false;
  filter.sync(true);
  assert.equal(Object.hasOwn(navigator,'sendBeacon'),false);
  assert.equal(cached('/ajax/qm/',body),false);
  assert.equal(calls[0].receiver,navigator);
  assert.equal(calls[0].args[1],body);
});

test('visible password form, unrelated calls and a different base origin pass through',()=>{
  const {navigator,document,filter,calls}=setup();
  filter.sync(true);
  document.querySelector=()=>true;
  assert.equal(navigator.sendBeacon('/ajax/qm/',body),false);
  document.querySelector=()=>null;
  document.baseURI='https://example.org/';
  assert.equal(navigator.sendBeacon('/ajax/qm/',body),false);
  assert.equal(navigator.sendBeacon('https://www.facebook.com/ajax/qm',body),false);
  assert.equal(calls.length,3);
  assert.equal(filter.count(),0);
});

test('a locked function or a later replacement is never overwritten',()=>{
  const {navigator,filter}=setup();
  filter.sync(true);
  const replacement=()=>false;
  navigator.sendBeacon=replacement;
  filter.sync(false);
  assert.equal(navigator.sendBeacon,replacement);
  Object.defineProperty(navigator,'sendBeacon',{configurable:false,writable:false});
  filter.sync(true);
  assert.equal(navigator.sendBeacon,replacement);
});
