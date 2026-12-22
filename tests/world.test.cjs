const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const W=runInNewContext(readFileSync(path.join(__dirname,'../dist/world.js'),'utf8')+'\nWorld');

test('commutes, visits, sleeping and weekends have distinct locations',()=>{
  const s=W.initial();
  const where=(minute,id='tamaki')=>W.at({...s,minute},id).room;
  assert.equal(where(479),'room');
  assert.equal(where(480),'hall');
  assert.equal(where(490),'street');
  assert.equal(where(550),null);
  assert.equal(where(1040),'street');
  assert.equal(where(1080),'hall');
  assert.equal(where(1090),'room');
  assert.equal(where(1320),null);
  assert.equal(where(660,'ritsu'),'hall');
  assert.equal(where(1410,'ritsu'),null);
  s.day=5;
  assert.equal(where(480),'room');
  assert.equal(where(690),'hall');
  assert.equal(where(780,'ritsu'),'hall');
});
test('the day has four periods, and each finds every resident somewhere definite',()=>{
  const s=W.initial();
  assert.equal(W.slots.map(x=>x.name).join(),'朝,昼,夕方,夜');
  assert.equal(W.slot(s).id,'morning');
  const names=[];
  for(let i=0;i<4;i++){names.push(W.slot(s).id);W.pass(s);}
  assert.deepEqual(names,['morning','day','evening','night']);
  assert.deepEqual([s.day,s.minute,W.slot(s).id],[1,475,'morning']);
  // A clock time between two periods belongs to the earlier one.
  assert.equal(W.slot({minute:1049}).id,'day');
  assert.equal(W.nextSlot({minute:1230}),null);
  const rooms=(day,id)=>W.dayPlan({day},id).map(x=>String(x.room)).join();
  assert.equal(rooms(0,'tamaki'),'room,null,street,room');
  assert.equal(rooms(0,'ritsu'),'ritsu,street,null,ritsu');
  assert.equal(rooms(5,'tamaki'),'room,street,room,room');
  assert.equal(rooms(5,'ritsu'),'ritsu,ritsu,street,ritsu');
});
test('both residents can gain affection on the same day, once each',()=>{
  const s=W.initial();
  assert.ok(W.meet(s,'ritsu'));
  assert.ok(W.meet(s,'tamaki'));
  assert.equal(W.meet(s,'ritsu'),false);
  W.sleep(s);
  assert.ok(W.meet(s,'ritsu'));
  assert.equal(s.bonds.ritsu.points,2);
  assert.equal(s.bonds.tamaki.points,1);
});
test('shift pays once, advances time and includes overlapping encounters',()=>{
  const s=W.initial();
  assert.equal(W.unavailable({...s,minute:1050},W.jobs.cafe),'受付時間外');
  assert.ok(W.work(s,W.jobs.cafe));
  assert.equal(s.minute,720);
  assert.equal(s.energy,65);
  assert.equal(s.bonds.tamaki.points,1);
  assert.equal(W.balance(s,48000),83200);
  assert.equal(W.customer(s,W.jobs.mart),'ritsu');
  assert.ok(W.work(s,W.jobs.mart));
  assert.equal(s.wages,10000);
  assert.equal(s.bonds.ritsu.points,1);
  s.energy=29;
  assert.equal(W.work(s,W.jobs.mart),false);
  assert.equal(s.minute,1050);
});
test('midnight shift rolls over the month and preserves principal and earnings',()=>{
  const s=W.initial();
  s.day=29;s.minute=1230;
  assert.ok(W.repay(s,94000,100000));
  assert.equal(W.due(s),0);
  assert.ok(W.work(s,W.jobs.mart));
  assert.equal(W.calendar(s).period,2);
  assert.equal(s.minute,475);
  assert.equal(s.energy,100);
  assert.equal(W.due(s),100000);
  assert.equal(s.debt,2900000);
  assert.equal(W.balance(s,94000),28800);
  assert.equal(W.balance(s,94000+48000),76800);
});
test('repayment cannot overdraw or overpay, payoff caps the monthly goal',()=>{
  const s=W.initial();
  for(const amount of [-1,0,0.1,NaN,30001])assert.equal(W.repay(s,0,amount),false);
  s.debt=5000;s.wages=3000000;
  assert.equal(W.due(s),5000);
  assert.equal(W.repay(s,0,5001),false);
  assert.ok(W.repay(s,0,5000));
  assert.equal(s.debt,0);
  assert.equal(W.due(s),0);
});
test('saves round trip, malformed values fail validation',()=>{
  const s=W.initial();
  W.work(s,W.jobs.mart);
  assert.ok(W.valid(JSON.parse(JSON.stringify(s))));
  for(const bad of [{day:-1},{minute:1440},{energy:102},{debt:null},{wages:-10},{bonds:{}}])
    assert.ok(!W.valid({...s,...bad}));
});
test('both outdoor commutes follow the sidewalks and crosswalks in both directions',()=>{
  const street=runInNewContext(readFileSync(path.join(__dirname,'../dist/street.js'),'utf8')+'\nStreet');
  for(const id of W.people){
    const s=W.initial(), route=W.route(s,id);
    for(const i of [2,4]){
      s.minute=route[i][0];
      const stop=W.at(s,id);
      assert.equal(stop.returning,i===4);
      for(let n=0;n<=1000;n++){
        const {x,y}=street.position(id,stop.returning,n/1000);
        assert.ok(street.walkable(x,y));
      }
    }
  }
  assert.equal(street.walkable(845,705),false);
});
