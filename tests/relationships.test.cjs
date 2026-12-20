const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const source=name=>readFileSync(path.join(__dirname,'../dist',name),'utf8');
const {W,R}=runInNewContext(source('studio.js')+source('world.js')+source('relationships.js')+'\n({W:World,R:Relationships})');
const plain=value=>JSON.parse(JSON.stringify(value));
// Five provisional residents. They exist only in tests and use the default persona.
const five=['a','b','c','d','e'];
function save(ids=W.people,points=0){
  return {day:0,minute:480,bonds:Object.fromEntries(ids.map(id=>[id,{points,last:-1}])),relations:R.initial(ids)};
}
const at=(day,minute=600)=>({day,minute});

test('an old save without relationships is completed and keeps everything else',()=>{
  const old={...W.initial(),day:40,minute:900,energy:55,debt:2800000,paid:20000,wages:90000};
  old.bonds.tamaki={points:12,last:39};
  const before=JSON.stringify(old);
  assert.ok(W.valid(old));
  const game={...plain(old)};
  game.relations=R.load(game.relations,W.people,game.day);
  assert.equal(game.relations.day,40);
  assert.equal(R.daily(game).length,0);
  assert.equal(game.relations.people.ritsu.trust,10);
  const {relations,...rest}=game;
  assert.equal(JSON.stringify(rest),before);
  assert.ok(W.valid(plain(game)));
});
test('damaged fields fall back and residents added later start fresh',()=>{
  const s=save();
  R.happen(s,{type:'moment',who:'tamaki'},at(0));
  const saved=plain(s.relations);
  saved.people.tamaki.trust='lots';
  saved.people.ritsu=null;
  saved.facts={broken:{day:'x'},__proto__:{day:1,who:[],known:[]}};
  saved.promises=[{id:'p',who:['ghost'],due:1,state:'open'},{id:'q',who:['ritsu'],due:2,state:'open'}];
  const r=R.load(saved,['tamaki','ritsu','newcomer'],3);
  assert.equal(r.people.tamaki.trust,10);
  assert.equal(r.people.tamaki.love,saved.people.tamaki.love);
  assert.equal(r.people.newcomer.trust,10);
  assert.equal(r.ties['newcomer|tamaki'],0);
  assert.equal(Object.keys(r.facts).length,0);
  assert.deepEqual(plain(r.promises.map(p=>p.id)),['q']);
  assert.equal(R.load({v:99},W.people,7).day,7);
});
test('memories, promises and knowledge survive a reload',()=>{
  const s=save();
  R.happen(s,{type:'served',who:'tamaki'},at(0));
  R.happen(s,{type:'fact',id:'favorite',who:'ritsu',value:'いちごタルト'},at(1));
  R.happen(s,{type:'promise',id:'live',who:'ritsu',in:30,by:'her',what:'来月のライブ'},at(1));
  R.happen(s,{type:'date_start',who:'ritsu'},at(2));
  s.day=2;
  const again=plain(s);
  again.relations=R.load(again.relations,W.people,again.day);
  assert.deepEqual(plain(again.relations),plain(s.relations));
  assert.ok(R.knows(again,'ritsu','favorite','いちごタルト'));
  assert.equal(R.knows(again,'tamaki','favorite'),false);
  assert.equal(R.promises(again)[0].due,31);
  assert.equal(again.relations.tally.tamaki.served.n,1);
});
test('frequent occurrences are counted, and closeness at its limit still leaves a memory',()=>{
  const s=save(W.people,100);
  for(const day of [0,1,5])R.happen(s,{type:'served',who:'tamaki'},at(day));
  assert.deepEqual(plain(s.relations.tally.tamaki.served),{n:3,first:0,last:5});
  assert.equal(R.meet(s,'tamaki',5),false);
  assert.equal(s.bonds.tamaki.points,100);
  assert.equal(R.lastSeen(s,'tamaki'),5);
});
test('the same occurrence lands differently on each personality',()=>{
  const s=save();
  const [t]=R.happen(s,{type:'promise_broken',who:'tamaki'},at(0));
  const [r]=R.happen(s,{type:'promise_broken',who:'ritsu'},at(0));
  assert.ok(t.changes.trust<r.changes.trust);
  assert.equal(t.tone,'pointed');
  assert.equal(r.tone,'laugh_off');
  // Ritsu minds far more when the promise was her own idea.
  const own=save();
  const [mine]=R.happen(own,{type:'promise_broken',who:'ritsu',by:'her'},at(0));
  assert.ok(mine.changes.trust<r.changes.trust);
  assert.equal(mine.tone,'hurt');
  // Adjusting the data changes the reaction.
  R.personas.tamaki.on.promise_broken.trust=-1;
  const [mild]=R.happen(save(),{type:'promise_broken',who:'tamaki'},at(0));
  assert.equal(mild.changes.trust,-1);
  R.personas.tamaki.on.promise_broken.trust=-14;
});
test('seeing the landlord with someone else hurts more the day after a date',()=>{
  const cold=save(), warm=save();
  for(const s of [cold,warm])s.relations.people.ritsu.love=50;
  R.happen(warm,{type:'date',who:'ritsu'},at(3));
  const [plainly]=R.happen(cold,{type:'seen_with',who:'ritsu',with:'tamaki'},at(4));
  const [after]=R.happen(warm,{type:'seen_with',who:'ritsu',with:'tamaki'},at(4));
  assert.ok(after.changes.jealousy>plainly.changes.jealousy);
  assert.ok(after.tags.includes('after_date'));
  assert.equal(after.tone,'sulk');
  assert.ok(after.changes.trust<0);
  // Someone who is not in love yet barely minds.
  const [stranger]=R.happen(save(),{type:'seen_with',who:'ritsu',with:'tamaki'},at(4));
  assert.ok(stranger.changes.jealousy<plainly.changes.jealousy);
});
test('a remembered detail means more when it was mentioned long ago',()=>{
  const s=save();
  assert.equal(R.happen(s,{type:'remembered',who:'ritsu',fact:'favorite'},at(1)).length,0);
  R.happen(s,{type:'fact',id:'favorite',who:'ritsu',value:'いちごタルト'},at(1));
  const [soon]=R.happen(s,{type:'remembered',who:'ritsu',fact:'favorite'},at(2));
  const [late]=R.happen(s,{type:'remembered',who:'ritsu',fact:'favorite'},at(9));
  assert.ok(late.changes.trust>soon.changes.trust);
  assert.equal(late.tone,'delighted');
});
test('only residents who witnessed something react to it or remember it',()=>{
  const s=save(five,30);
  for(const id of five)s.relations.people[id].love=50;
  const reactions=R.happen(s,{type:'date',who:'a',witnesses:['b']},at(2));
  assert.deepEqual(plain(reactions.map(r=>[r.who,r.type])),[['a','date'],['b','seen_with']]);
  assert.ok(s.relations.people.b.jealousy>0);
  assert.equal(s.relations.tally.b.seen_with.with,'a');
  for(const id of ['c','d','e']){
    assert.equal(s.relations.people[id].jealousy,0);
    assert.equal(Object.keys(s.relations.tally[id]).length,0);
  }
  assert.throws(()=>R.happen(s,{type:'seen_with',who:'a'},at(2)),{name:'RangeError'});
  assert.throws(()=>R.happen(s,{type:'date',who:'nobody'},at(2)),{name:'RangeError'});
});
test('one long sleep gives the same result as single nights',()=>{
  const build=()=>{
    const s=save(W.people,40);
    Object.assign(s.relations.people.ritsu,{jealousy:70,stress:60,love:45,trust:50});
    Object.assign(s.relations.people.tamaki,{jealousy:70,stress:60});
    s.bonds.ritsu.last=0;
    s.bonds.tamaki.last=0;
    R.happen(s,{type:'date',who:'ritsu'},at(0));
    R.happen(s,{type:'promise',id:'tea',who:'tamaki',in:2},at(0));
    return s;
  };
  const step=build(), jump=build();
  for(let day=1;day<=12;day++){step.day=day;R.daily(step);}
  jump.day=12;
  R.daily(jump);
  assert.deepEqual(plain(jump.relations),plain(step.relations));
  assert.equal(R.daily(jump).length,0);
  // Moods moved, the lasting relationship moved only through what happened.
  const {ritsu,tamaki}=jump.relations.people;
  assert.equal(ritsu.jealousy,0);
  assert.ok(tamaki.jealousy>ritsu.jealousy);
  assert.ok(ritsu.clingy>tamaki.clingy&&tamaki.clingy>0);
  assert.equal(ritsu.love,build().relations.people.ritsu.love);
  assert.equal(jump.relations.promises[0].state,'broken');
  assert.ok(tamaki.trust<10);
  // Ritsu mentioned the date to her friend; it stays a rumor, not knowledge.
  assert.equal(jump.relations.tally.tamaki.rumor.with,'ritsu');
  assert.equal(R.knows(jump,'tamaki','dating:ritsu'),false);
});
test('dating starts only by an explicit step and others keep their own progress',()=>{
  const s=save(five,100);
  for(const id of five)Object.assign(s.relations.people[id],{love:100,trust:100});
  R.daily(s,30);
  assert.equal(R.route(s).kind,'none');
  assert.equal(R.stage(s,'a'),'crush');
  const others=plain(['b','c','d','e'].map(id=>s.relations.people[id]));
  R.happen(s,{type:'date_start',who:'a'},at(30));
  assert.equal(R.stage(s,'a'),'dating');
  assert.deepEqual(plain(R.route(s)),{kind:'single',partners:['a']});
  assert.deepEqual(plain(['b','c','d','e'].map(id=>s.relations.people[id])),others);
  assert.equal(R.happen(s,{type:'date_start',who:'a'},at(31)).length,0);
});
test('several partners move from secret to known to an agreed harem',()=>{
  const s=save(five,60);
  for(const id of five)Object.assign(s.relations.people[id],{love:60,trust:60});
  for(const id of ['a','b','c'])R.happen(s,{type:'date_start',who:id},at(1));
  assert.equal(R.route(s).kind,'secret');
  assert.equal(R.knows(s,'a','dating:b'),false);
  // The landlord tells each of them about the others.
  const [told]=R.happen(s,{type:'tell',fact:'dating:b',who:'a'},at(2));
  assert.equal(told.type,'disclosed');
  assert.ok(told.changes.jealousy>0&&told.changes.trust>0);
  assert.equal(R.route(s).kind,'secret');
  for(const [who,about] of [['a','c'],['b','a'],['b','c'],['c','a'],['c','b']])R.happen(s,{type:'tell',fact:'dating:'+about,who},at(2));
  assert.equal(R.route(s).kind,'known');
  // Knowing is not agreeing. Each one agrees in her own step.
  R.happen(s,{type:'consent',who:'a'},at(3));
  R.happen(s,{type:'consent',who:'b'},at(3));
  assert.equal(R.route(s).kind,'known');
  R.happen(s,{type:'consent',who:'c'},at(4));
  assert.deepEqual(plain(R.route(s)),{kind:'harem',partners:['a','b','c']});
  assert.equal(s.relations.people.d.dating,false);
  // Agreed partners grow closer; a breakup returns the route to the others.
  const before=R.tie(s,'a','b');
  R.daily(s,6);
  assert.ok(R.tie(s,'a','b')>before);
  R.happen(s,{type:'date_end',who:'c'},at(6));
  assert.deepEqual(plain(R.route(s).partners),['a','b']);
  assert.equal(R.knows(s,'a','dating:c'),false);
});
test('finding out alone costs trust that being told does not',()=>{
  const found=save(), told=save();
  for(const s of [found,told])for(const id of W.people){
    Object.assign(s.relations.people[id],{love:60,trust:60});
    R.happen(s,{type:'date_start',who:id},at(1));
  }
  const [shock]=R.happen(found,{type:'seen_with',who:'tamaki',with:'ritsu',intimate:true},at(2));
  const [talk]=R.happen(told,{type:'tell',fact:'dating:ritsu',who:'tamaki'},at(2));
  assert.equal(shock.type,'discovered');
  assert.ok(shock.changes.trust<0&&talk.changes.trust>0);
  assert.ok(R.knows(found,'tamaki','dating:ritsu')&&R.knows(told,'tamaki','dating:ritsu'));
  // Until she agrees, her jealousy does not settle and the friendship wears.
  const tie=R.tie(found,'tamaki','ritsu');
  const lingering=Math.min(20,found.relations.people.tamaki.jealousy);
  R.daily(found,30);
  assert.ok(lingering>0);
  assert.equal(found.relations.people.tamaki.jealousy,lingering);
  assert.ok(R.tie(found,'tamaki','ritsu')<tie);
  R.happen(found,{type:'consent',who:'tamaki'},at(30));
  R.daily(found,40);
  assert.equal(found.relations.people.tamaki.jealousy,0);
});
test('paying for her builds trust; pushing her builds obedience until she would report it',()=>{
  const kind=save(), cruel=save();
  for(const id of W.people){
    const [thanks]=R.happen(kind,{type:'covered',who:id},at(31));
    assert.ok(thanks.changes.trust>0&&thanks.changes.love>0&&!thanks.changes.obedience);
    const [shame]=R.happen(cruel,{type:'pressured',who:id},at(31));
    assert.ok(shame.changes.obedience>0&&shame.changes.trust<0&&shame.changes.stress>0);
    assert.equal(R.risk(kind,id),'none');
    assert.equal(R.risk(cruel,id),'none');
  }
  // Ritsu gives in sooner; Tamaki keeps her composure longer.
  assert.ok(cruel.relations.people.ritsu.obedience>cruel.relations.people.tamaki.obedience);
  const presses=id=>{
    const s=save();
    let n=0;
    while(R.risk(s,id)!=='report'){R.happen(s,{type:'pressured',who:id},at(31+n));n++;assert.ok(n<30);}
    return n;
  };
  assert.ok(presses('ritsu')<presses('tamaki'));
  for(let n=0;n<2;n++)R.happen(cruel,{type:'pressured',who:'ritsu'},at(40+n));
  assert.equal(R.risk(cruel,'ritsu'),'warning');
  // Backing off helps, and so does trust earned elsewhere.
  for(let n=0;n<3;n++)R.happen(cruel,{type:'relented',who:'ritsu'},at(50+n));
  assert.equal(R.risk(cruel,'ritsu'),'none');
  const trusted=save();
  trusted.relations.people.ritsu.trust=60;
  for(let n=0;n<4;n++)R.happen(trusted,{type:'pressured',who:'ritsu'},at(31+n));
  assert.equal(R.risk(trusted,'ritsu'),'none');
  // Time alone does not undo it, and saves from before obedience existed load at zero.
  cruel.day=200;
  const before=cruel.relations.people.tamaki.obedience;
  R.daily(cruel);
  assert.equal(cruel.relations.people.tamaki.obedience,before);
  const old=plain(cruel.relations);
  delete old.people.tamaki.obedience;
  delete old.people.tamaki.owed;
  delete old.spent;
  const r=R.load(old,W.people,200);
  assert.deepEqual([r.people.tamaki.obedience,r.people.tamaki.owed,r.spent,r.income],[0,0,0,0]);
});
test('a heavier request moves her more, and asking too much only costs trust',()=>{
  const after=shame=>{
    const s=save();
    return R.happen(s,{type:'pressured',who:'ritsu',shame},at(5))[0].changes;
  };
  const chores=after(1), shoot=after(4), most=after(5);
  assert.ok(chores.obedience<shoot.obedience&&shoot.obedience<most.obedience);
  assert.ok(chores.trust>shoot.trust&&shoot.trust>most.trust);
  assert.deepEqual(plain(after(4)),plain(R.happen(save(),{type:'pressured',who:'ritsu'},at(5))[0].changes));
  const [no]=R.happen(save(),{type:'overreach',who:'tamaki'},at(5));
  assert.ok(no.changes.trust<0&&!no.changes.obedience);
  const s=save();
  const [lent]=R.happen(s,{type:'lend',who:'tamaki',amount:30000},at(5));
  assert.ok(lent.changes.trust>0&&lent.changes.obedience>0);
  assert.deepEqual([s.relations.people.tamaki.owed,s.relations.people.tamaki.owedSince],[30000,5]);
  assert.throws(()=>R.happen(s,{type:'lend',who:'tamaki'},at(5)),{name:'RangeError'});
});
