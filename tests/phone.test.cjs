const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const load=name=>readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8');
const {Phone:P,World:W}=runInNewContext(load('world')+'\n'+load('phone')+'\n({Phone,World})');
function start(day=0,minute=475){
  const s={...W.initial(),day,minute};
  s.phone=P.initial(s);
  return s;
}
const reload=s=>JSON.parse(JSON.stringify(s));
test('first use preserves old saves and reads individual threads, even in the same minute',()=>{
  const s=W.initial();
  W.repay(s,0,10000);
  assert.equal(P.valid(s.phone),false);
  s.phone=P.initial(s);
  for(const id of P.ids)assert.equal(P.unread(s.phone[id]),1);
  P.read(s,'tamaki');
  assert.equal(P.unread(s.phone.tamaki),0);
  assert.equal(P.unread(s.phone.ritsu),1);
  assert.ok(P.send(s,'tamaki','small'));
  assert.equal(P.unread(s.phone.tamaki),1);
  assert.ok(!P.send(s,'tamaki','small'));
  assert.ok(!P.send(s,'other','small'));
  assert.ok(!P.send(s,'tamaki','first'));
  assert.equal(s.bonds.tamaki.points,0);
  assert.equal(s.debt,2990000);
  assert.ok(W.valid(s)&&P.valid(reload(s).phone));
});
test('delayed response survives reload, arrives once after a shift and enables a meeting',()=>{
  let s=start(0,801);
  P.read(s,'tamaki');
  P.send(s,'tamaki','invite');
  assert.equal(P.unread(s.phone.tamaki),0);
  assert.ok(!P.send(s,'tamaki','schedule'));
  s=reload(s);
  assert.ok(W.work(s,W.jobs.cafe));
  P.sync(s);P.sync(s);
  assert.equal(P.unread(s.phone.tamaki),1);
  assert.ok(P.here(s,'tamaki'));
  assert.equal(W.at(s,'tamaki').room,'street');
  assert.ok(P.complete(s,'tamaki'));
  assert.ok(!P.complete(s,'tamaki'));
  assert.equal(P.unread(s.phone.tamaki),2);
  assert.equal(s.bonds.tamaki.points,1);
});
test('concurrent plans follow both weekday and weekend routes, then expire separately',()=>{
  for(const day of [0,5]){
    const s=start(day);
    for(const id of P.ids){
      P.send(s,id,'invite');P.read(s,id);
      const start=s.phone[id].plan.start;
      assert.equal(start%1440,W.route(s,id)[4][0]);
    }
    s.minute=s.phone.tamaki.plan.start%1440;
    P.sync(s);
    assert.ok(P.here(s,'tamaki'));
    assert.equal(P.unread(s.phone.tamaki),1);
    assert.ok(!P.here(s,'ritsu'));
    W.advance(s,30);P.sync(s);
    assert.equal(s.phone.tamaki.plan,null);
    assert.equal(s.phone.tamaki.log.at(-1).text,P.contacts.tamaki.missed);
    assert.ok(s.phone.ritsu.plan);
    W.sleep(s);P.sync(s);
    assert.equal(s.phone.ritsu.plan,null);
    assert.equal(P.unread(s.phone.ritsu),1);
  }
});
test('late invitations use tomorrow’s route and sleeping residents answer the next morning',()=>{
  const s=start(4,1260);
  P.send(s,'tamaki','invite');
  assert.equal(s.phone.tamaki.plan.start,5*1440+920);
  W.advance(s,160);
  P.send(s,'ritsu','schedule');
  assert.ok(s.phone.ritsu.pending);
  W.sleep(s);P.sync(s);
  assert.equal(s.phone.ritsu.pending,null);
  assert.match(s.phone.ritsu.log.at(-1).text,/12:00/);
  assert.ok(!P.send(s,'tamaki','invite'));
});
test('a prior meeting unlocks one spontaneous conversation and mutually exclusive answers',()=>{
  let s=start();
  W.meet(s,'ritsu');
  W.sleep(s);P.sync(s);
  s=reload(s);P.sync(s);
  assert.equal(s.phone.ritsu.log.length,2);
  assert.equal(s.phone.tamaki.log.length,1);
  assert.ok(P.send(s,'ritsu','first'));
  assert.ok(!P.send(s,'ritsu','second'));
  assert.equal(s.phone.ritsu.log.at(-1).text,P.contacts.ritsu.first[1]);
  W.meet(s,'ritsu');W.sleep(s);P.sync(s);
  assert.equal(s.phone.ritsu.log.length,4);
});
test('history is bounded, read offsets survive trimming, malformed threads fail validation',()=>{
  const s=start();
  for(let n=0;n<30;n++){
    P.read(s,'tamaki');
    P.send(s,'tamaki','schedule');
    W.sleep(s);P.sync(s);
  }
  assert.equal(s.phone.tamaki.log.length,40);
  assert.equal(P.unread(s.phone.tamaki),1);
  assert.ok(P.valid(s.phone));
  s.phone.ritsu.pending={at:0,topic:'constructor'};
  assert.ok(!P.valid(s.phone));
});
