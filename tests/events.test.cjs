const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync,readdirSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const dist=path.join(__dirname,'../dist');
const source=name=>readFileSync(path.join(dist,name),'utf8');
const {W,R,E,L,story,requests}=runInNewContext(['studio.js','world.js','relationships.js','events.js','relationship-scenes.js','leverage.js','leverage-scenes.js'].map(source).join('\n')
  +'\n({W:World,R:Relationships,E:Events,L:Leverage,story:relationshipEvents,requests:leverageRequests})');
const plain=value=>JSON.parse(JSON.stringify(value));
const five=['a','b','c','d','e'];
function game(){
  const s=W.initial();
  s.relations=R.initial(W.people);
  return s;
}
function save(ids,points=0){
  return {day:0,minute:480,bonds:Object.fromEntries(ids.map(id=>[id,{points,last:-1}])),relations:R.initial(ids)};
}
const now=(s,trigger,location,who)=>({day:s.day,minute:s.minute,trigger,location,who});
const text=b=>Array.isArray(b)?b[1]:b.text??b;
// Reads an event to its end, answering each choice with the given keys.
function play(run,s,keys=[]){
  const lines=[], speakers=[];
  for(;;){
    lines.push(text(E.beat(run)));
    speakers.push(Array.isArray(E.beat(run))?'landlord':E.speaker(run));
    const options=E.pending(run);
    if(options){
      const key=keys.shift();
      assert.ok(E.choose(run,s,options.findIndex(o=>o.key===key)),'choice '+key);
    }
    if(!E.advance(run))break;
  }
  assert.ok(E.finish(run,s));
  return {lines,speakers};
}
// Works a shift the way life.js does: the visit is noted at the time the shift began.
function shift(s,job){
  const began={day:s.day,minute:s.minute}, who=W.customer(s,W.jobs[job]);
  assert.ok(W.work(s,W.jobs[job]));
  if(who)R.happen(s,{type:'served',who},began);
  R.daily(s);
  return {who,ctx:{...began,trigger:'shift',location:job,who}};
}
function sleep(s,minute){
  W.sleep(s);
  R.daily(s);
  if(minute)s.minute=minute;
}

test('the shipped events are valid and use only pictures that exist',()=>{
  assert.deepEqual(plain(E.validate(story,{people:W.people,files:new Set(readdirSync(dist,{recursive:true}).map(f=>f.split(path.sep).join('/')))})),[]);
});
test('validation reports mistakes in event data',()=>{
  const errors=E.validate([
    {id:'ok',character:'ritsu',scene:['a']},
    {id:'ok',cast:['ghost'],scene:['a']},
    {id:'Bad Id',cast:['ritsu'],scene:['a']},
    {id:'typo',cast:['ritsu'],conditions:{afection:3,time:'25:00-26:00',seen:['nowhere'],friendship:10},scene:['a']},
    {id:'art',cast:['ritsu'],cg:'not-drawn-yet.webp',scene:[{text:'a',portrait:'ritsu-portrait.png',who:'tamaki'}]},
    {id:'acts',cast:['ritsu'],scene:[{text:'a',choices:[{key:'x',label:'x',effects:[{type:'magic'},{type:'rumor'},{type:'promise'}]}]}]},
    {id:'empty',cast:['ritsu'],scene:[]}
  ],{files:new Set(['ritsu-portrait.png'])});
  for(const part of ['ok: id が重複','ghost','Bad Id: id は','afection','typo: conditions.time','nowhere','friendship','not-drawn-yet.webp',
    '話者が cast にいません','二つ以上','empty: scene'])
    assert.ok(errors.some(e=>e.includes(part)),part+' in '+errors.join(' / '));
  const acts=E.validate([{id:'acts',cast:['ritsu'],scene:['a'],effects:[{type:'magic'},{type:'rumor'},{type:'promise'}]}]);
  assert.equal(acts.length,3);
});
test('an event is plain data: character, conditions, time, place and an optional picture',()=>{
  const defs=[{
    id:'ritsu_midnight_visit',character:'ritsu',
    conditions:{affection:40,trust:30,time:'22:00-24:00',location:'landlord_room'},
    cg:'ritsu-portrait.png',repeatable:false,
    scene:['起きてた？'],effects:[{type:'moment'}]
  }];
  assert.deepEqual(plain(E.validate(defs,{files:new Set(['ritsu-portrait.png'])})),[]);
  const s=game();
  const ctx={day:3,minute:22*60,location:'landlord_room'};
  assert.equal(E.pick(defs,s,ctx),null);
  s.bonds.ritsu.points=40;
  assert.equal(E.pick(defs,s,ctx),null);
  s.relations.people.ritsu.trust=30;
  assert.equal(E.pick(defs,s,ctx),defs[0]);
  assert.equal(E.pick(defs,s,{...ctx,minute:22*60-1}),null);
  assert.equal(E.pick(defs,s,{...ctx,minute:1439}),defs[0]);
  assert.equal(E.pick(defs,s,{...ctx,location:'hall'}),null);
  assert.equal(E.pick(defs,s,{...ctx,who:'tamaki'}),null);
  play(E.begin(defs[0],s,ctx),s);
  assert.equal(E.pick(defs,s,{...ctx,day:9}),null);
  assert.equal(s.relations.people.ritsu.love,4);
  assert.deepEqual(plain(E.span('23:00-01:00')),[1380,60]);
});
test('overlapping candidates are ordered by priority, then by definition order',()=>{
  const def=(id,extra)=>({id,cast:['tamaki'],scene:['…'],...extra});
  const defs=[def('first'),def('second'),def('urgent',{priority:5}),def('late',{priority:5}),
    def('weekend',{priority:9,conditions:{weekend:true}}),def('other',{cast:['ritsu'],priority:99})];
  const s=game();
  const order=ctx=>plain(E.available(defs,s,ctx).map(d=>d.id));
  assert.deepEqual(order({day:0,minute:600,who:'tamaki'}),['urgent','late','first','second']);
  assert.deepEqual(order({day:5,minute:600,who:'tamaki'}),['weekend','urgent','late','first','second']);
  assert.equal(E.pick(defs,s,{day:0,minute:600}).id,'other');
  // Checking never changes the save.
  assert.deepEqual(plain(s.relations),plain(R.initial(W.people)));
});
test('results apply once, on a confirmed choice or on the last line',()=>{
  const defs=[{id:'ask',cast:['ritsu'],flags:{asked:true},effects:[{type:'moment'}],scene:[
    'ねえ。',
    {text:'どっち？',choices:[
      {key:'yes',label:'はい',effects:[{type:'kindness'}],flags:{agreed:true},scene:['やった。']},
      {key:'no',label:'いいえ',effects:[{type:'refusal'}]}
    ]},
    'じゃあね。'
  ]}];
  const s=game(), ctx={day:2,minute:600,trigger:'talk',who:'ritsu'}, untouched=JSON.stringify(s);
  // Closed before the choice: nothing is recorded and the event can start again.
  let run=E.begin(defs[0],s,ctx);
  assert.equal(E.finish(run,s),null);
  assert.ok(E.advance(run));
  assert.equal(E.advance(run),false);
  assert.equal(E.finish(run,s),null);
  assert.equal(JSON.stringify(s),untouched);
  assert.equal(E.pick(defs,s,ctx),defs[0]);
  // Confirmed choice: applied immediately, exactly once, even if the dialog is closed right after.
  run=E.begin(defs[0],s,ctx);
  E.advance(run);
  assert.equal(E.choose(run,s,5),null);
  const reactions=E.choose(run,s,0);
  assert.deepEqual(plain(reactions.map(r=>r.type)),['closer','moment','kindness']);
  const chosen=JSON.stringify(s);
  assert.equal(E.choose(run,s,1),null);
  assert.equal(JSON.stringify(s),chosen);
  assert.equal(E.pick(defs,s,ctx),null);
  assert.equal(s.bonds.ritsu.points,1);
  assert.ok(R.knows(s,'ritsu','ask','yes'));
  assert.equal(R.knows(s,'tamaki','ask'),false);
  assert.equal(s.relations.flags.asked&&s.relations.flags.agreed,true);
  // Reading on to the end adds nothing more.
  assert.equal(text(E.beat(run)),'どっち？');
  assert.ok(E.advance(run));
  assert.equal(text(E.beat(run)),'やった。');
  assert.equal(E.finish(run,s),null);
  assert.ok(E.advance(run));
  assert.deepEqual(plain(E.finish(run,s)),[]);
  assert.equal(E.finish(run,s),null);
  assert.equal(JSON.stringify(s),chosen);
  assert.equal(s.relations.seen.ask.count,1);
});
test('repeatable events wait for their cooldown',()=>{
  const defs=[{id:'again',cast:['tamaki'],repeatable:true,cooldown:3,scene:['また来たのね。']}];
  const s=game();
  play(E.begin(defs[0],s,{day:1,minute:600}),s);
  assert.equal(E.pick(defs,s,{day:3,minute:600}),null);
  assert.equal(E.pick(defs,s,{day:4,minute:600}),defs[0]);
  play(E.begin(defs[0],s,{day:4,minute:600}),s);
  assert.equal(s.relations.seen.again.count,2);
});
test('Tamaki remembers yesterday’s tea and the answer changes the conversation',()=>{
  const s=game();
  s.minute=8*60;
  const visit=shift(s,'cafe');
  assert.equal(visit.who,'tamaki');
  assert.equal(s.bonds.tamaki.points,1);
  // Nothing new on the same day; the usual lines are used.
  assert.equal(E.pick(story,s,now(s,'talk','street','tamaki')),null);
  sleep(s);
  const def=E.pick(story,s,now(s,'talk','hall','tamaki'));
  assert.equal(def.id,'tamaki_yesterdays_tea');
  assert.equal(E.pick(story,s,now(s,'talk','hall','ritsu')),null);
  assert.equal(E.pick(story,s,now(s,'door','hall','tamaki')),null);
  const other=plain(s);
  const first=play(E.begin(def,s,now(s,'talk','hall','tamaki')),s,['on_purpose']);
  const second=play(E.begin(def,other,now(other,'talk','hall','tamaki')),other,['nervous']);
  assert.notDeepEqual(first.lines.slice(2),second.lines.slice(2));
  assert.ok(first.lines.includes('……やだ、よく見てるのね、私のこと。嬉しい。次は、帰したくなくなる理由も用意しといて。'));
  assert.ok(first.speakers.includes('landlord'));
  assert.ok(s.relations.people.tamaki.love>other.relations.people.tamaki.love);
  assert.ok(other.relations.people.tamaki.trust>s.relations.people.tamaki.trust);
  // The event counted as today's conversation, so closeness is not added twice.
  assert.equal(s.bonds.tamaki.points,2);
  assert.equal(W.meet(s,'tamaki'),false);
  assert.equal(E.pick(story,s,now(s,'talk','hall','tamaki')),null);
  // Two days later the tea is no longer "yesterday".
  const late=game();
  late.minute=8*60;
  shift(late,'cafe');
  sleep(late);
  sleep(late);
  assert.equal(E.pick(story,late,now(late,'talk','hall','tamaki')),null);
});
test('a visit during a shift keeps the day it began on and adds closeness once',()=>{
  const s=game();
  s.minute=12*60;
  const {who,ctx}=shift(s,'mart');
  assert.equal(who,'ritsu');
  assert.deepEqual([s.minute,s.bonds.ritsu.points,s.bonds.ritsu.last],[17*60+30,1,0]);
  const def=E.pick(story,s,ctx);
  assert.equal(def.id,'ritsu_small_favor');
  play(E.begin(def,s,ctx),s,['no']);
  assert.equal(s.bonds.ritsu.points,1);
  assert.equal(s.relations.facts.ritsu_small_favor.minute,12*60);
  assert.equal(E.pick(story,s,ctx),null);
  // The same holds when the shift ends past midnight and the date has changed.
  const night=game();
  night.minute=20*60+30;
  const began={day:night.day,minute:night.minute,trigger:'shift',location:'mart',who:'ritsu'};
  W.meet(night,'ritsu');
  assert.ok(W.work(night,W.jobs.mart));
  R.happen(night,{type:'served',who:'ritsu'},began);
  R.daily(night);
  assert.equal(night.day,1);
  play(E.begin(E.pick(story,night,began),night,began),night,['yes']);
  assert.deepEqual([night.bonds.ritsu.points,night.bonds.ritsu.last],[1,0]);
  assert.deepEqual(plain(night.relations.seen.ritsu_small_favor),{count:1,last:0});
  assert.equal(night.relations.tally.ritsu.served.last,0);
  assert.equal(night.relations.facts.ritsu_small_favor.day,0);
  assert.ok(W.valid(plain(night)));
  assert.ok(W.meet(night,'ritsu'));
});
test('Ritsu’s next lines carry whether the landlord indulged her',()=>{
  const lines={};
  for(const key of ['yes','no']){
    const s=game();
    s.minute=12*60;
    const {ctx}=shift(s,'mart');
    play(E.begin(E.pick(story,s,ctx),s,ctx),s,[key]);
    const next=now(s,'talk','street','ritsu');
    assert.equal(E.pick(story,s,next).id,'ritsu_favor_echo');
    lines[key]=play(E.begin(E.pick(story,s,next),s,next),s).lines;
    assert.equal(lines[key].length,2);
  }
  assert.ok(lines.yes[0].includes('一番大きいの'));
  assert.ok(lines.no[0].includes('まじめな店員さん'));
});
// Plays both residents' stories on one save up to Tamaki's invitation.
function bothStories(tea,favor){
  const s=game();
  s.minute=8*60;
  shift(s,'cafe');
  const {ctx}=shift(s,'mart');
  play(E.begin(E.pick(story,s,ctx),s,ctx),s,[favor]);
  sleep(s,8*60+5);
  for(const who of ['tamaki','ritsu']){
    const c=now(s,'talk','hall',who);
    play(E.begin(E.pick(story,s,c),s,c),s,[tea]);
  }
  return s;
}
test('with both stories under way, the three meet by appointment and each speaks of what she knows',()=>{
  const s=bothStories('nervous','yes');
  const door=()=>now(s,'door','hall','tamaki');
  // One story alone does not open the invitation.
  const half=game();
  half.minute=8*60;
  shift(half,'cafe');
  sleep(half,8*60+5);
  play(E.begin(E.pick(story,half,now(half,'talk','hall','tamaki')),half,now(half,'talk','hall','tamaki')),half,['nervous']);
  sleep(half,21*60);
  assert.equal(E.pick(story,half,now(half,'talk','room','tamaki')),null);
  sleep(s,21*60);
  assert.equal(E.pick(story,s,door()),null);
  const invite=now(s,'talk','room','tamaki');
  assert.equal(E.pick(story,s,invite).id,'tea_for_three_invite');
  assert.equal(E.pick(story,s,now(s,'talk','ritsu','ritsu')),null);
  const [,promised]=E.begin(E.pick(story,s,invite),s,invite).beats;
  const run=E.begin(E.pick(story,s,invite),s,invite);
  E.advance(run);
  const made=E.choose(run,s,promised.choices.findIndex(c=>c.key==='promise')).find(r=>r.type==='promise');
  assert.equal(made.due,s.day+1);
  assert.deepEqual(plain(R.promises(s)[0].who),['tamaki','ritsu']);
  assert.equal(E.pick(story,s,invite),null);
  assert.equal(E.pick(story,s,door()),null);
  // The next evening both are home. Too early, the door opens as usual.
  sleep(s,20*60+29);
  for(const id of W.people)assert.equal(W.at({...s,minute:20*60+30},id).room,id==='tamaki'?'room':'ritsu');
  assert.equal(E.pick(story,s,door()),null);
  s.minute=20*60+30;
  assert.equal(E.pick(story,s,now(s,'door','hall','ritsu')).id,'tea_for_three');
  const before=plain(s.relations.people), tie=R.tie(s,'tamaki','ritsu');
  assert.equal(R.knows(s,'ritsu','tamaki_yesterdays_tea'),false);
  assert.equal(R.knows(s,'tamaki','ritsu_small_favor'),false);
  const {lines,speakers}=play(E.begin(E.pick(story,s,door()),s,door()),s);
  assert.ok(lines.some(l=>l.includes('緊張してお茶が濃くなる')));
  assert.ok(!lines.some(l=>l.includes('好みを当てたつもり')));
  assert.ok(lines.some(l=>l.includes('一番大きいの選んでくれた')));
  assert.ok(!lines.some(l=>l.includes('断られた')));
  assert.ok(lines.includes('え、なにそれ。私、聞いてない。')&&lines.includes('えっ、なにそれ。初耳なんだけど。'));
  assert.deepEqual([...new Set(speakers)].sort(),['landlord','ritsu','tamaki']);
  assert.equal(speakers[0],'tamaki');
  assert.equal(speakers[1],'ritsu');
  // Now both know both stories, the promise is kept and they are closer friends.
  assert.ok(R.knows(s,'ritsu','tamaki_yesterdays_tea','nervous')&&R.knows(s,'tamaki','ritsu_small_favor','yes'));
  assert.equal(R.promises(s).length,0);
  assert.equal(R.promises(s,'kept').length,1);
  for(const id of W.people)assert.ok(s.relations.people[id].trust>before[id].trust);
  assert.equal(R.tie(s,'tamaki','ritsu'),tie+5);
  assert.equal(E.pick(story,s,door()),null);
  sleep(s,21*60);
  assert.equal(E.pick(story,s,now(s,'talk','room','tamaki')),null);
});
test('the other answers lead to the other lines, and a missed appointment is remembered',()=>{
  const s=bothStories('on_purpose','no');
  sleep(s,10*60);
  const invite=()=>now(s,'talk','street','tamaki');
  // Declining keeps the invitation open for another day.
  play(E.begin(E.pick(story,s,invite()),s,invite()),s,['later']);
  assert.equal(R.promises(s).length,0);
  assert.equal(E.pick(story,s,invite()),null);
  sleep(s,10*60);
  play(E.begin(E.pick(story,s,invite()),s,invite()),s,['promise']);
  const trust=plain(s.relations.people);
  // The landlord does not come. Tamaki, who made the promise, minds more.
  sleep(s);
  sleep(s,10*60);
  assert.equal(R.promises(s,'broken').length,1);
  const lost=id=>trust[id].trust-s.relations.people[id].trust;
  assert.ok(lost('tamaki')>lost('ritsu')&&lost('ritsu')>0);
  // She asks again, and this time the evening happens.
  play(E.begin(E.pick(story,s,invite()),s,invite()),s,['promise']);
  sleep(s,21*60);
  const door=now(s,'door','hall','tamaki');
  const {lines}=play(E.begin(E.pick(story,s,door),s,door),s);
  assert.ok(lines.some(l=>l.includes('好みを当てたつもり')));
  assert.ok(lines.some(l=>l.includes('断られた')));
});
test('individual routes run side by side and branch to a harem only by everyone’s consent',()=>{
  const confess=id=>({id:'confess_'+id,cast:[id],conditions:{trigger:'talk',affection:50,love:40,dating:false},scene:[
    {text:'……それで、返事は？',choices:[
      {key:'yes',label:'付き合ってください',effects:[{type:'date_start'}]},
      {key:'wait',label:'もう少し待って',effects:[{type:'evasion'}]}]}]});
  const defs=[
    ...five.map(confess),
    {id:'tell_a',cast:['a'],conditions:{trigger:'talk',route:'secret',dating:true,unaware:'dating:b'},scene:[
      {text:'話って、なに？',choices:[
        {key:'honest',label:'bとも付き合っている',effects:[{type:'tell',fact:'dating:b'}]},
        {key:'hide',label:'なんでもない',effects:[{type:'evasion'}]}]}]},
    {id:'tell_b',cast:['b'],conditions:{trigger:'talk',dating:true,unaware:'dating:a'},per:{a:{knows:'dating:b'}},
      scene:['……そう。'],effects:[{type:'tell',fact:'dating:a'}]},
    {id:'agree',cast:['a','b'],conditions:{trigger:'door',route:'known',consent:false,friendship:20,jealousy:{max:40}},scene:[
      {who:'a',text:'三人で決めましょう。',choices:[
        {key:'together',label:'三人で一緒にいたい',effects:[{type:'consent'}],scene:[{who:'b',text:'……いいよ。'}]},
        {key:'choose',label:'一人を選ぶ',effects:[{type:'date_end',who:'b'}]}]}]},
    {id:'harem_morning',cast:['a','b'],conditions:{route:'harem'},scene:[{who:'a',text:'おはよう。'},{who:'b',text:'おはよ。'}]}
  ];
  assert.deepEqual(plain(E.validate(defs,{people:five})),[]);
  const s=save(five,60);
  s.relations.ties['a|b']=30;
  const talk=who=>({day:s.day,minute:600,trigger:'talk',who});
  // Closeness alone opens nothing.
  for(const id of five)assert.equal(E.pick(defs,s,talk(id)),null);
  assert.equal(R.route(s).kind,'none');
  for(const id of ['a','b','c'])s.relations.people[id].love=50;
  // Seeing the event is not agreeing to it.
  E.begin(E.pick(defs,s,talk('a')),s,talk('a'));
  assert.equal(R.route(s).kind,'none');
  play(E.begin(E.pick(defs,s,talk('a')),s,talk('a')),s,['yes']);
  play(E.begin(E.pick(defs,s,talk('c')),s,talk('c')),s,['wait']);
  assert.deepEqual(plain(R.route(s)),{kind:'single',partners:['a']});
  // b's own route is still open while a is dating.
  assert.equal(E.pick(defs,s,talk('b')).id,'confess_b');
  play(E.begin(E.pick(defs,s,talk('b')),s,talk('b')),s,['yes']);
  assert.equal(R.route(s).kind,'secret');
  assert.equal(E.pick(defs,s,{...talk('a'),trigger:'door'}),null);
  s.day++;
  play(E.begin(E.pick(defs,s,talk('a')),s,talk('a')),s,['honest']);
  assert.equal(E.pick(defs,s,talk('b')).id,'tell_b');
  play(E.begin(E.pick(defs,s,talk('b')),s,talk('b')),s);
  assert.equal(R.route(s).kind,'known');
  // Still upset: the talk waits until jealousy has settled.
  s.relations.people.a.jealousy=41;
  const door=()=>({...talk('a'),trigger:'door'});
  assert.equal(E.pick(defs,s,door()),null);
  s.relations.people.a.jealousy=10;
  const apart=plain(s);
  play(E.begin(E.pick(defs,s,door()),s,door()),s,['together']);
  assert.deepEqual(plain(R.route(s)),{kind:'harem',partners:['a','b']});
  assert.equal(E.pick(defs,s,{day:s.day,minute:600}).id,'harem_morning');
  // The other answer leaves an individual route. c, d and e were never drawn in.
  play(E.begin(E.pick(defs,apart,door()),apart,door()),apart,['choose']);
  assert.deepEqual(plain(R.route(apart)),{kind:'single',partners:['a']});
  for(const id of ['c','d','e'])assert.equal(s.relations.people[id].dating||s.relations.people[id].consent,false);
});
// A month in: the second rent period, with the landlord at her door.
function month2(points=0){
  const s=game();
  for(let d=0;d<30;d++)sleep(s);
  for(const id of W.people)s.bonds[id].points=points;
  return s;
}
const door=(s,who,extra)=>({...now(s,'door','hall',who),period:W.calendar(s).period,rent:'unpaid',money:100000,...extra});
const rooms={tamaki:'room',ritsu:'ritsu'};
const talk=(s,who,extra)=>({...now(s,'talk',rooms[who],who),period:W.calendar(s).period,rent:'paid',money:100000,...extra});
const labels=run=>plain(E.pending(run).map(c=>c.label));
test('unpaid rent: pay for her, lend, leave it to her or ask for something in return',()=>{
  const base=month2();
  assert.equal(W.calendar(base).period,2);
  for(const who of W.people){
    const id=who+'_arrears', rent={tamaki:48000,ritsu:46000}[who];
    assert.equal(E.pick(story,base,door(base,who)).id,id);
    // Not in the first month, not once the rent is in, and not away from her door.
    assert.equal(E.pick(story,base,door(base,who,{period:1})),null);
    assert.equal(E.pick(story,base,door(base,who,{rent:'paid'})),null);
    assert.equal(E.pick(story,base,{...door(base,who),trigger:'talk'}),null);
    const after={};
    for(const keys of [['cover'],['lend'],['leave'],['ask','swimsuit_refused'],['ask','flyers'],['ask','never_mind']]){
      const s=plain(base), money=W.balance(s,0);
      const {lines}=play(E.begin(E.pick(story,s,door(s,who)),s,door(s,who)),s,[...keys]);
      after[keys.at(-1)]={...s.relations.people[who],lines,paid:money-W.balance(s,0)};
      assert.equal(E.pick(story,s,door(s,who)),null);
      // She is short again no sooner than eight weeks later.
      assert.equal(E.pick(story,s,door({...s,day:s.day+55},who,{period:3})),null);
      assert.equal(E.pick(story,s,door({...s,day:s.day+56},who,{period:4})).id,id);
    }
    const {cover,lend,leave,flyers,swimsuit_refused:refused,never_mind:quiet}=after;
    // Only paying or lending costs the landlord money, and only lending comes back.
    assert.deepEqual([cover.paid,lend.paid,leave.paid,flyers.paid,refused.paid],[rent,rent,0,0,0]);
    assert.deepEqual([cover.owed,lend.owed],[0,rent]);
    assert.ok(cover.trust>lend.trust&&lend.trust>leave.trust&&leave.trust>flyers.trust);
    assert.ok(cover.love>0&&lend.love===0);
    assert.ok(flyers.obedience>lend.obedience&&lend.obedience>0);
    assert.deepEqual([cover.obedience,leave.obedience,refused.obedience],[0,0,0]);
    // Asked for too much too soon she refuses, and it costs trust without any obedience.
    assert.ok(refused.trust<leave.trust);
    assert.deepEqual(plain(quiet.lines.slice(-2)),plain(leave.lines.slice(-2)));
    assert.equal(new Set([cover,lend,leave,flyers,refused].map(a=>a.lines.at(-1))).size,5);
  }
});
test('paying needs the money, and a loan comes back in monthly parts',()=>{
  const s=month2();
  const poor=E.begin(E.pick(story,s,door(s,'tamaki',{money:47999})),s,door(s,'tamaki',{money:47999}));
  E.advance(poor);E.advance(poor);
  const [cover,lend,leave]=E.pending(poor);
  assert.deepEqual([E.affordable(poor,cover),E.affordable(poor,lend),E.affordable(poor,leave)],[false,false,true]);
  assert.equal(E.choose(poor,s,0),null);
  assert.equal(s.relations.spent,0);
  assert.equal(poor.committed,false);
  // With exactly enough, the second gift in the same breath is out of reach.
  const rich=E.begin(E.pick(story,s,door(s,'tamaki',{money:48000})),s,door(s,'tamaki',{money:48000}));
  E.advance(rich);E.advance(rich);
  const before=W.balance(s,0);
  assert.ok(E.choose(rich,s,1));
  assert.equal(rich.ctx.money,0);
  assert.equal(W.balance(s,0),before-48000);
  const lentOn=s.day;
  const back=[];
  for(let d=0;d<100;d++){
    W.sleep(s);
    for(const r of R.daily(s))if(r.type==='repaid')back.push([s.day-lentOn,r.amount]);
  }
  assert.deepEqual(back,[[30,20000],[60,20000],[90,8000]]);
  assert.equal(s.relations.people.tamaki.owed,0);
  assert.equal(W.balance(s,0),before);
  assert.ok(W.valid(plain(s)));
});
test('what she agrees to grows with obedience, one step sooner while she needs money',()=>{
  assert.deepEqual(plain(requests.map(r=>L.needs(r.shame,true))),[0,0,15,30,45]);
  assert.deepEqual(plain(requests.map(r=>L.needs(r.shame,false))),[0,15,30,45,60]);
  const offered=(obedience,desperate)=>{
    const s=month2();
    s.relations.people.ritsu.obedience=obedience;
    s.relations.people.ritsu.trust=100;
    const ctx=desperate?door(s,'ritsu'):talk(s,'ritsu',{day:s.day});
    const def=E.pick(story,s,ctx);
    if(!def)return null;
    const run=E.begin(def,s,ctx);
    while(!E.pending(run))E.advance(run);
    if(desperate){E.choose(run,s,3);E.advance(run);}
    return E.pending(run).map(c=>c.key);
  };
  assert.deepEqual(plain(offered(0,true)),['chores','flyers','swimsuit_refused','never_mind']);
  assert.deepEqual(plain(offered(15,true)),['chores','flyers','swimsuit','lingerie_refused','never_mind']);
  assert.deepEqual(plain(offered(45,true)),['chores','flyers','swimsuit','lingerie','anything','never_mind']);
  // Without a debt to hold over her there is nothing to ask until she has given in once.
  assert.equal(offered(0,false),null);
  assert.deepEqual(plain(offered(3,false)),['chores','flyers_refused','stop']);
  assert.deepEqual(plain(offered(30,false)),['chores','flyers','swimsuit','lingerie_refused','stop']);
  // Heavier requests move her further, and what she did is remembered by name.
  const moved=key=>{
    const s=month2();
    Object.assign(s.relations.people.tamaki,{obedience:45,trust:100});
    const run=E.begin(E.pick(story,s,door(s,'tamaki')),s,door(s,'tamaki'));
    play(run,s,['ask',key]);
    assert.ok(R.knows(s,'tamaki','tamaki_did_'+key));
    assert.equal(R.knows(s,'ritsu','tamaki_did_'+key),false);
    return s.relations.people.tamaki;
  };
  const light=moved('chores'), heavy=moved('anything');
  assert.ok(heavy.obedience>light.obedience&&heavy.trust<light.trust&&heavy.stress>light.stress);
});
test('pushing on leads to a warning and then a report; backing off or trust prevents it',()=>{
  for(const who of W.people){
    const s=month2();
    assert.equal(E.pick(story,s,talk(s,who)),null);
    play(E.begin(E.pick(story,s,door(s,who)),s,door(s,who)),s,['ask','flyers']);
    const seen=[];
    for(let week=0;week<60&&!s.relations.flags.reported;week++){
      for(let d=0;d<7;d++)sleep(s);
      const def=E.pick(story,s,talk(s,who)), run=E.begin(def,s,talk(s,who));
      seen.push(def.id.replace(who+'_',''));
      // Always the heaviest thing she will still agree to.
      const most=()=>E.pending(run).filter(c=>!c.key.endsWith('_refused')&&c.key!=='stop').at(-1).key;
      while(!E.pending(run)&&E.advance(run));
      // A sudden expense may come up in between; the landlord only listens.
      play(run,s,E.pending(run)?[def.id.endsWith('warning')?'ignore':def.id.endsWith('expense')?'leave':most()]:[]);
    }
    assert.equal(s.relations.flags.reported,true);
    assert.equal(seen[0],'request');
    assert.equal(seen.at(-1),'report');
    assert.ok(seen.includes('expense'));
    assert.ok(seen.indexOf('warning')>0&&seen.indexOf('warning')<seen.indexOf('report'));
    assert.equal(E.pick(story,s,talk(s,who)),null);
    // Heeding the warning takes the danger away.
    const sorry=month2();
    Object.assign(sorry.relations.people[who],{obedience:35,trust:5});
    assert.equal(E.pick(story,sorry,talk(sorry,who)).id,who+'_warning');
    play(E.begin(E.pick(story,sorry,talk(sorry,who)),sorry,talk(sorry,who)),sorry,['stop']);
    assert.ok(sorry.relations.people[who].trust>5&&sorry.relations.people[who].obedience<35);
    // With real trust the same requests never reach a warning.
    const trusted=month2();
    Object.assign(trusted.relations.people[who],{obedience:5,trust:100});
    for(let n=0;n<6;n++){
      for(let d=0;d<7;d++)sleep(trusted);
      if(E.pick(story,trusted,talk(trusted,who)).id===who+'_expense')
        play(E.begin(E.pick(story,trusted,talk(trusted,who)),trusted,talk(trusted,who)),trusted,['leave']);
      assert.equal(E.pick(story,trusted,talk(trusted,who)).id,who+'_request');
      play(E.begin(E.pick(story,trusted,talk(trusted,who)),trusted,talk(trusted,who)),trusted,['chores']);
    }
    assert.equal(R.risk(trusted,who),'none');
    assert.equal(trusted.relations.flags.reported,undefined);
  }
});
test('a sudden expense comes up in her own room once they know each other a little',()=>{
  const s=month2(3);
  for(const who of W.people){
    assert.equal(E.pick(story,s,talk({...s,day:9},who)),null);
    assert.equal(E.pick(story,s,{...talk(s,who),location:'street'}),null);
    const def=E.pick(story,s,talk(s,who));
    assert.equal(def.id,who+'_expense');
    const run=E.begin(def,s,talk(s,who));
    while(!E.pending(run))E.advance(run);
    assert.deepEqual(labels(run).slice(0,3),['立て替える（返さなくていい）','貸す（毎月返してもらう）','話を聞くだけにする']);
    const before=plain(s.relations.people[who]);
    play(run,s,['leave']);
    // Only listening costs nothing and blames no one.
    assert.deepEqual(plain(s.relations.people[who]),{...before,lastSeen:s.day});
    assert.equal(s.relations.spent,0);
  }
});
test('money scenes use dot’s standing pictures: a face per line and the outfit she agreed to',()=>{
  const s=month2();
  s.relations.people.tamaki.trust=100;
  const run=E.begin(E.pick(story,s,door(s,'tamaki')),s,door(s,'tamaki'));
  const seen=[];
  const step=key=>{
    if(key)assert.ok(E.choose(run,s,E.pending(run).findIndex(c=>c.key===key)),key);
    while(E.advance(run))seen.push(E.figure(run));
  };
  seen.push(E.figure(run));
  step();
  step('ask');
  step('flyers');
  assert.equal(seen[0],'standing/tamaki/worried.png');
  assert.equal(seen.at(-1),'standing/tamaki/maid.png');
  assert.ok(seen.every(f=>f.startsWith('standing/tamaki/')));
  // While the landlord speaks, her last picture stays; events without faces keep the usual portrait.
  const cover=E.begin(E.pick(story,s,door(s,'ritsu')),s,door(s,'ritsu'));
  E.advance(cover);E.advance(cover);E.choose(cover,s,0);E.advance(cover);
  assert.equal(E.figure(cover),'standing/ritsu/flustered.png');
  E.advance(cover);
  assert.ok(Array.isArray(E.beat(cover)));
  assert.equal(E.figure(cover),'standing/ritsu/flustered.png');
  const tea=story.find(d=>d.id==='tea_for_three');
  assert.equal(E.figure(E.begin(tea,s,door(s,'tamaki'))),null);
  // A face that has not been drawn is reported.
  const errors=E.validate([{id:'x',cast:['ritsu'],scene:[{text:'…',face:'laughing'}]}],{files:new Set(['standing/ritsu/cold.png'])});
  assert.ok(errors.some(e=>e.includes('standing/ritsu/laughing.png')));
});

test('a movement plays on its own line, holds through the landlord\'s answer, and must exist as a sheet',()=>{
  const acts=require('../dist/acts.js'), files=new Set(readdirSync(dist,{recursive:true}).map(f=>f.split(path.sep).join('/')));
  // Every movement in the table has its sheet, and every movement written in a script is in the table.
  for(const [who,list] of Object.entries(acts))for(const [name,a] of Object.entries(list)){
    assert.ok(files.has('actions/'+who+'/'+name+'.webp'),who+' '+name);
    assert.ok(a.label&&a.ms.length>1&&a.ms.every(n=>n>0));
  }
  const used=[];
  const walk=(beats,cast)=>{for(const b of beats??[]){if(Array.isArray(b)||typeof b==='string')continue;
    if(b.act)used.push([b.who??cast[0],b.act]);for(const c of b.choices??[])walk(c.scene,cast);}};
  for(const d of story)walk(d.scene,d.cast??[d.character]);
  assert.ok(used.length>=6);
  for(const [who,name] of used)assert.ok(acts[who]?.[name],who+' '+name);
  const s=game();
  const def={id:'act_test',cast:['tamaki'],scene:[{text:'一',act:'teacup'},['大家','二'],'三']};
  const run=E.begin(def,s,now(s,'talk','hall','tamaki'));
  assert.equal(E.figure(run),'standing/tamaki/neutral.png');
  assert.deepEqual(plain(E.act(run)),{who:'tamaki',name:'teacup',fresh:true});
  E.advance(run);
  assert.deepEqual(plain(E.act(run)),{who:'tamaki',name:'teacup',fresh:false});
  E.advance(run);
  assert.equal(E.act(run),null);
  assert.deepEqual(plain(E.validate([def],{people:W.people,files})),[]);
  const errors=E.validate([{id:'x',cast:['ritsu'],scene:[{text:'…',act:'dance'}]}],{people:W.people,files});
  assert.ok(errors.some(e=>e.includes('actions/ritsu/dance.webp')));
});
