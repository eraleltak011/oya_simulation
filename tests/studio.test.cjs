const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const load=name=>readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8');
const {World:W,Studio:S}=runInNewContext(load('studio')+'\n'+load('world')+'\n({World,Studio})');
const start=()=>{const s=W.initial();S.apply(s,0,'clean');S.apply(s,0,'repair');return s;};

test('old saves retain prior wages, rent, payments and bonds when opening a studio',()=>{
  const s=W.initial();
  W.work(s,W.jobs.mart);
  W.meet(s,'tamaki');
  W.repay(s,48000,10000);
  assert.ok(W.valid(s));
  assert.equal(s.studio,undefined);
  const cash=W.balance(s,48000), bonds=JSON.stringify(s.bonds);
  assert.ok(S.apply(s,48000,'clean'));
  assert.ok(S.apply(s,48000,'repair'));
  assert.equal(W.balance(s,48000),cash-6000);
  assert.equal(JSON.stringify(s.bonds),bonds);
  assert.equal(s.energy,35);
  assert.equal(s.minute,895);
  assert.ok(W.valid(JSON.parse(JSON.stringify(s))));
});
test('blocked upgrades do not change the clock, wallet or booking',()=>{
  const s=W.initial();
  function blocked(id){
    const old=JSON.stringify(s);
    assert.equal(S.apply(s,0,id),false);
    assert.equal(JSON.stringify(s),old);
  }
  for(const id of ['constructor','repair','table','music','photo','collect'])blocked(id);
  s.energy=14;blocked('clean');
  s.energy=100;s.minute=1381;blocked('clean');
  s.minute=1380;S.apply(s,0,'clean');
  assert.equal(s.day,1);
  blocked('clean');
  W.repay(s,0,26000);blocked('repair');
  assert.ok(S.apply(s,48000,'repair'));
  assert.equal(W.balance(s,48000),46000);
});
test('one reservation at a time, settlement once after month rollover, even after reload',()=>{
  let s=start();
  s.day=29;
  assert.ok(S.apply(s,0,'photo'));
  assert.equal(S.apply(s,0,'collect'),false);
  assert.equal(S.apply(s,0,'table'),false);
  assert.equal(W.balance(s,0),24000);
  W.sleep(s);
  assert.equal(W.calendar(s).period,2);
  s=JSON.parse(JSON.stringify(s));
  assert.ok(W.valid(s));
  assert.ok(S.due(s));
  assert.equal(S.apply(s,0,'photo'),false);
  assert.ok(S.apply(s,0,'collect'));
  assert.equal(S.apply(s,0,'collect'),false);
  assert.equal(W.balance(s,0),26400);
  assert.ok(W.repay(s,0,26400));
  assert.equal(W.balance(s,0),0);
});
test('equipment unlocks separate offers and multi-day jobs survive sleep and work',()=>{
  const s=start();
  assert.ok(S.apply(s,0,'table'));
  assert.ok(S.apply(s,0,'books'));
  W.sleep(s);assert.equal(S.due(s),false);
  s.minute=1200;
  W.work(s,W.jobs.mart);
  assert.ok(S.apply(s,0,'collect'));
  assert.ok(S.apply(s,0,'piano'));
  assert.ok(S.apply(s,0,'music'));
  for(let i=0;i<3;i++){assert.equal(S.due(s),false);W.sleep(s);}
  W.sleep(s);
  assert.ok(S.apply(s,0,'collect'));
  assert.equal(s.studio.count,2);
  assert.equal(W.balance(s,0),22800);
  assert.ok(W.valid(s));
});
test('invalid studio saves are rejected',()=>{
  const s=start();
  S.apply(s,0,'photo');
  for(const fields of [{done:['repair']},{done:['clean','clean']},{income:-1},{spent:NaN},{count:1},{booking:{id:'music',start:0}},{booking:{id:'photo',start:1}}]){
    assert.ok(!W.valid({...s,studio:{...s.studio,...fields}}));
  }
});
test('reservations from noon onward begin the next day',()=>{
  const s=start();
  s.minute=720;
  assert.ok(S.apply(s,0,'photo'));
  assert.ok(W.valid(s));
  W.sleep(s);
  assert.equal(S.apply(s,0,'collect'),false);
  W.sleep(s);
  assert.ok(S.apply(s,0,'collect'));
  assert.equal(s.studio.income,2400);
});
