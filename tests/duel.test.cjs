const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const source=name=>readFileSync(path.join(__dirname,'../dist',name),'utf8');
const {W,R,E,D,voices}=runInNewContext(
  ['studio.js','world.js','relationships.js','events.js','duel.js','duel-scenes.js'].map(source).join('\n')+
  '\n({W:World,R:Relationships,E:Events,D:Duel,voices:duelVoices})');
// The sale has come up already, so she has started working on him.
function fresh(day=5){const s=W.initial();s.day=day;s.minute=1230;s.relations=R.initial(W.people);s.relations.seen.tamaki_sale_rumor={count:1,last:2};return s;}
const night=s=>({day:s.day,minute:1230,trigger:'talk',location:'room',who:'tamaki',name:'環'});
const evening=s=>({day:s.day,minute:1050,trigger:'talk',location:'room',who:'tamaki',name:'環'});
// Plays a scene, answering each choice with the next key. Returns the lines and what was reported.
function play(def,s,ctx,keys){
  const run=E.begin(def,s,ctx), lines=[], told=[];
  for(let guard=0;guard<60;guard++){
    const b=E.beat(run);
    lines.push(Array.isArray(b)?b[1]:b.text);
    const options=E.pending(run);
    if(options){
      const key=keys.shift(), i=options.findIndex(o=>o.key===key);
      assert.ok(i>=0,'no choice '+key+' among '+options.map(o=>o.key));
      const r=E.choose(run,s,i);
      assert.ok(r,'could not choose '+key);
      told.push(...r.filter(x=>x.type==='duel').map(x=>x.text));
    }
    if(!E.advance(run))break;
  }
  assert.ok(E.finish(run,s));
  return {lines,told,run};
}
const meet=(s,keys,ctx=night(s))=>play(D.encounter(s,'tamaki',ctx,voices),s,ctx,keys);

test('she works on him at night in her room, once a day, from the second day',()=>{
  const s=fresh();
  assert.equal(D.encounter(fresh(1),'tamaki',night(fresh(1)),voices),null);
  assert.equal(D.encounter(s,'tamaki',{...night(s),minute:720},voices),null);
  assert.equal(D.encounter(s,'tamaki',{...night(s),location:'hall'},voices),null);
  assert.equal(D.encounter(s,'ritsu',{...night(s),who:'ritsu',location:'ritsu'},voices),null);
  assert.equal(D.encounter(s,'tamaki',{...night(s),trigger:'leave'},voices),null);
  const unaware=fresh();delete unaware.relations.seen.tamaki_sale_rumor;
  assert.equal(D.encounter(unaware,'tamaki',night(unaware),voices),null);
  assert.equal(D.encounter(s,'tamaki',night(s),voices).title,'誘惑');
  meet(s,['dodge']);
  assert.equal(D.reason(s),90);
  assert.equal(D.encounter(s,'tamaki',night(s),voices),null);
});
test('enduring costs reason; holding out through the night shakes her poise instead',()=>{
  const s=fresh();
  const {told}=meet(s,['endure','endure','endure']);
  assert.equal(D.reason(s),40);
  assert.equal(D.of(s,'tamaki').poise,80);
  assert.match(told.join(),/耐えきった/);
  assert.deepEqual([D.of(s,'tamaki').credit,D.of(s,'tamaki').pace],[0,0]);
  // Reason comes back overnight, but not all of it; below half he can no longer slip away.
  s.day++;
  assert.equal(D.reason(s),80);
  D.of(s,'tamaki');
  s.duel.reason=45;
  const run=E.begin(D.encounter(s,'tamaki',night(s),voices),s,night(s));
  while(!E.pending(run))E.advance(run); // the lines that lead up to her first move
  const dodge=E.pending(run).findIndex(o=>o.key==='dodge');
  assert.equal(E.pending(run)[dodge].locked,true);
  assert.equal(E.choose(run,s,dodge),null);
});
test('at zero reason he gives in: she takes a right, he gains a credit, and the scene fades at a cut',()=>{
  const s=fresh();
  s.duel={reason:35,day:s.day,people:{}};
  const {lines,told,run}=meet(s,['endure','endure']);
  assert.ok(lines.some(t=>t.includes('何も考えられない')));
  assert.ok(lines.at(-1).includes('灯りが落ちる'));
  assert.equal(run.beats.find(b=>b.cut).cut,'tamaki_attack_1');
  const p=D.of(s,'tamaki');
  assert.deepEqual([p.pace,p.credit,p.rights,D.reason(s)],[1,1,1,100]);
  assert.match(told.join(),/押し切られた。環に「家賃の猶予」を渡した。貸し ＋1/);
  assert.ok(D.slots(s,'tamaki').find(x=>x.cut==='tamaki_attack_1').seen);
  // He can also choose to go along. Each stage costs him more reason per line.
  s.day++;
  assert.equal(D.drain(p),26);
  const again=meet(s,['give']);
  assert.equal(again.run.beats.find(b=>b.cut).cut,'tamaki_attack_2');
  assert.match(again.told.join(),/誘いに乗った。環に「家賃の値下げ」を渡した/);
  // Once she has started, she also stops him on his way home.
  s.day++;
  assert.equal(D.encounter(s,'tamaki',{...night(s),trigger:'leave',location:'hall'},voices).title,'誘惑');
});
test('credits let him press her; at zero poise she yields in her own words and a right comes back',()=>{
  const s=fresh();
  assert.equal(D.encounter(s,'tamaki',evening(s),voices),null);
  Object.assign(D.of(s,'tamaki'),{credit:3,pace:3,rights:3});
  const {lines,told,run}=meet(s,['push','push','push'],evening(s));
  assert.ok(lines.some(t=>t.includes('払うって決めたのは、私')));
  assert.ok(lines.some(t=>t.includes('お茶にしましょう')));
  assert.equal(run.beats.find(b=>b.cut).cut,'tamaki_press_1');
  const p=D.of(s,'tamaki');
  assert.deepEqual([p.credit,p.obey,p.rights,p.poise],[0,1,2,100]);
  assert.match(told.join(),/環が折れた。「合鍵」を取り返した。服従 ＋1/);
  assert.equal(D.encounter(s,'tamaki',evening(s),voices),null);
  // Too few credits: her poise stays worn for next time, and she does not yield.
  const few=fresh();
  D.of(few,'tamaki').credit=1;
  const short=meet(few,['push'],evening(few));
  assert.deepEqual([D.of(few,'tamaki').poise,D.of(few,'tamaki').obey,D.of(few,'tamaki').credit],[60,0,0]);
  assert.ok(!short.run.beats.some(b=>b.cut));
  // He can turn the tables in the middle of her own scene.
  const turn=fresh();
  Object.assign(D.of(turn,'tamaki'),{credit:1,poise:30,obey:1});
  const turned=meet(turn,['turn','push']);
  assert.equal(turned.run.beats.find(b=>b.cut).cut,'tamaki_press_2');
  assert.ok(!turned.lines.some(t=>t.includes('払うって決めたのは、私')));
});
test('all thirteen cuts are listed, and lines registered for one continue its scene',()=>{
  const s=fresh();
  const slots=D.slots(s,'tamaki');
  assert.equal(slots.length,13);
  assert.equal(new Set(slots.map(x=>x.cut)).size,13);
  E.extend({tamaki_attack_1:['続きの一行']});
  const {lines}=meet(s,['give']);
  assert.equal(lines[lines.indexOf('続きの一行')+1].includes('灯りが落ちる'),true);
  assert.equal(E.ready('tamaki_attack_1'),true);
  E.extend(null);
  // A save without the trial numbers gains them, and they survive a round trip.
  const old=fresh();
  assert.equal(D.reason(old),100);
  assert.equal(W.valid(JSON.parse(JSON.stringify(old))),true);
});
test('a drink together lowers his reason and her poise without using up the night',()=>{
  const s=fresh();
  D.view(s,'tamaki');
  const told=D.apply(s,'tamaki',{type:'drink',amount:15},'環');
  assert.equal(D.view(s,'tamaki').poise,85);
  assert.equal(s.duel.reason,85);
  assert.match(told[0].text,/理性 −15/);
  assert.ok(D.encounter(s,'tamaki',night(s),voices));
});
