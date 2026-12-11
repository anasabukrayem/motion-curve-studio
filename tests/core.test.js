const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../src/core');
test('inverse time solving and derivative agree with independent finite differences',()=>{
 const curves=C.presets.map(p=>p.curve).concat([[.99,-.8,.01,1.8],[.01,1.8,.99,-.8]]);
 for(const c of curves)for(let i=1;i<100;i++){
  const x=i/100,u=C.parameter(c,x);assert.ok(Math.abs(C.bez(u,c[0],c[2])-x)<1e-11);
  const h=1e-6,numerical=(C.sample(c,x+h)-C.sample(c,x-h))/(2*h);
  assert.ok(Math.abs(numerical-C.velocity(c,x))<.001);
 }
});
test('curves hold endpoints, stay finite and preserve overshoot intent',()=>{
 for(const {curve:c} of C.presets){assert.equal(C.sample(c,-1),0);assert.equal(C.sample(c,2),1);for(let i=0;i<=1000;i++)assert.ok(Number.isFinite(C.sample(c,i/1000)));}
 assert.ok(Math.min(...Array.from({length:101},(_,i)=>C.sample(C.presets[5].curve,i/100)))<0);
 assert.ok(Math.max(...Array.from({length:101},(_,i)=>C.sample(C.presets[6].curve,i/100)))>1);
});
test('native ease handles represent the same control geometry for ascending, descending and stationary intervals',()=>{
 for(const {curve:c} of C.presets)for(const delta of [-300,0,450])for(const seconds of [.25,1,4]){
  const e=C.ease(c,delta,seconds);assert.ok(e.outInfluence>=1&&e.outInfluence<=99);assert.ok(e.inInfluence>=1&&e.inInfluence<=99);
  assert.ok(Math.abs(e.outSpeed*seconds*c[0]-delta*c[1])<1e-9);
  assert.ok(Math.abs(e.inSpeed*seconds*(1-c[2])-delta*(1-c[3]))<1e-9);
 }
});
test('strict interchange and preset library validation reject corrupt or executable data',()=>{
 for(const p of C.presets)assert.deepEqual(C.parse(C.code(p.curve)),p.curve);
 const library=[{name:'إيقاع / Timing',curve:[.3,0,.7,1]}];assert.deepEqual(C.decode(C.encode(library)),library);
 for(const x of ['mcs:0,0,1,1','mcs:.4,0,.6,1junk','mcs: ,0,.6,1','eval(alert(1))','mcs:NaN,0,.6,1'])assert.throws(()=>C.parse(x));
 assert.throws(()=>C.decode('MCS1\na|mcs:.4,0,.6,1\na|mcs:.4,0,.6,1'));
 assert.throws(()=>C.encode(Array.from({length:21},(_,i)=>({name:'P'+i,curve:[.4,0,.6,1]}))));
 assert.throws(()=>C.name('bad|name'));assert.throws(()=>C.ease([.4,0,.6,1],2,0));
 assert.equal(C.spatialSafe([.4,-.1,.6,1]),false);
});
test('generated panel and browser core match source, and JSX parses',()=>{
 const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const expected='/* Motion Curve Studio 1.0.0 | Anas Abukrayem | MIT */\n'+read('src/host.jsx').replace('    // @CORE@',()=>read('src/core.js')).replace('    // @UI@',()=>read('src/ui.jsx'));
 assert.equal(read('dist/MotionCurveStudio.jsx'),expected);assert.equal(read('docs/core.js'),read('src/core.js'));new vm.Script(expected);
});
