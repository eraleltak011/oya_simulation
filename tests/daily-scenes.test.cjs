const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync,existsSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const source=name=>readFileSync(path.join(__dirname,'../dist',name),'utf8');
const {W,R,E,scenes}=runInNewContext(
  ['studio.js','world.js','relationships.js','events.js'].map(source).join('\n')+
  '\nconst relationshipEvents=[];\n'+source('daily-scenes.js')+
  '\n({W:World,R:Relationships,E:Events,scenes:relationshipEvents})');
const plain=value=>JSON.parse(JSON.stringify(value));
const files=new Set();
for(const who of ['tamaki','ritsu'])for(const face of ['neutral','bashful','flustered']){
  const file='standing/'+who+'/'+face+'.png';
  if(existsSync(path.join(__dirname,'../dist',file)))files.add(file);
}
for(const cg of ['tamaki-balcony-flower','tamaki-towel-door','tamaki-towel-face','tamaki-bedroom-tease','tamaki-bedroom-face','tamaki-door-wave','tamaki-cabinet-hinge','tamaki-sofa-feet','tamaki-window-postcard','tamaki-postcard-followup','tamaki-rain-umbrella'])
 if(existsSync(path.join(__dirname,'../dist/events/'+cg+'.webp')))files.add('events/'+cg+'.webp');
function fresh(){
 const s=W.initial();s.day=1;s.minute=1100;s.relations=R.initial(W.people);return s;
}
function play(event,s,ctx,choice){
 const run=E.begin(event,s,ctx);
 assert.ok(run);
 let steps=0;
 while(true){
  if(E.pending(run))assert.ok(E.choose(run,s,choice));
  if(!E.advance(run))break;
  assert.ok(++steps<30);
 }
 assert.ok(E.finish(run,s));
 assert.equal(E.finish(run,s),null);
}
test('daily stories validate and include existing standing art',()=>{
 assert.deepEqual(plain(E.validate(scenes,{people:W.people,files})),[]);
 assert.equal(scenes.length,13);
});
for(const [who,place,first,second] of [
 ['tamaki','room','tamaki_window_postcard','tamaki_postcard_followup'],
 ['ritsu','ritsu','ritsu_record_bag','ritsu_record_followup']
]){
 for(const choice of [0,1])test(who+' choice '+choice+' unlocks the follow-up and persists once',()=>{
  const s=fresh(),ctx={day:1,minute:1100,trigger:'talk',location:place,who};
  const firstEvent=scenes.find(x=>x.id===first),follow=scenes.find(x=>x.id===second);
  assert.ok(E.matches(firstEvent,s,ctx));
  assert.equal(E.matches(follow,s,ctx),false);
  play(firstEvent,s,ctx,choice);
  assert.equal(s.relations.seen[first].count,1);
  assert.equal(E.matches(firstEvent,s,ctx),false);
  const restored=JSON.parse(JSON.stringify(s));
  const later={...ctx,day:2};
  assert.ok(E.matches(follow,restored,later));
  play(follow,restored,later,0);
  assert.equal(restored.relations.seen[second].count,1);
 });
}
test('daily scenes defer to existing higher-priority events',()=>{
 const s=fresh(),ctx={day:1,minute:1100,trigger:'talk',location:'room',who:'tamaki'};
 const existing={id:'existing',cast:['tamaki'],conditions:{trigger:'talk'},scene:['...'],priority:0};
 assert.equal(E.pick([...scenes,existing],s,ctx).id,'existing');
});

for(const choice of [0,1])test('balcony flower is a one-time hall encounter, choice '+choice,()=>{
 const s=fresh(), d=scenes.find(x=>x.id==='tamaki_balcony_flower');
 const ctx={day:2,minute:1100,trigger:'talk',location:'hall',who:'tamaki'};
 assert.equal(E.matches(d,s,{...ctx,day:1}),false);
 assert.equal(E.matches(d,s,{...ctx,location:'room'}),false);
 assert.ok(E.matches(d,s,ctx));
 play(d,s,ctx,choice);
 assert.equal(s.relations.seen[d.id].count,1);
 assert.equal(E.matches(d,s,ctx),false);
});

for(const choice of [0,1])test('towel visit happens once at the 201 door in the evening, choice '+choice,()=>{
 const s=fresh(), d=scenes.find(x=>x.id==='tamaki_towel_door');
 const ctx={day:3,minute:20*60,trigger:'door',location:'hall',who:'tamaki'};
 assert.equal(E.matches(d,s,{...ctx,day:2}),false);
 assert.equal(E.matches(d,s,{...ctx,minute:12*60}),false);
 assert.equal(E.matches(d,s,{...ctx,trigger:'talk'}),false);
 assert.equal(E.matches(d,s,{...ctx,who:'ritsu'}),false);
 assert.ok(E.matches(d,s,ctx));
 const before=s.relations.people.tamaki.trust;
 play(d,s,ctx,choice);
 assert.ok(s.relations.people.tamaki.trust>before);
 assert.equal(s.relations.seen[d.id].count,1);
 assert.equal(E.matches(d,s,ctx),false);
});

for(const choice of [0,1])test('bedroom tease needs a crush and the towel visit first, choice '+choice,()=>{
 const s=fresh(), d=scenes.find(x=>x.id==='tamaki_bedroom_tease');
 const ctx={day:5,minute:21*60,trigger:'talk',location:'room',who:'tamaki'};
 assert.equal(E.matches(d,s,ctx),false);
 s.relations.people.tamaki.love=40;
 assert.equal(E.matches(d,s,ctx),false);
 s.relations.seen.tamaki_towel_door={count:1,last:3};
 assert.equal(E.matches(d,s,{...ctx,minute:12*60}),false);
 assert.equal(E.matches(d,s,{...ctx,location:'hall'}),false);
 assert.ok(E.matches(d,s,ctx));
 play(d,s,ctx,choice);
 assert.equal(s.relations.seen[d.id].count,1);
 assert.equal(E.matches(d,s,ctx),false);
});

test('door wave greets a familiar landlord once, by day',()=>{
 const s=fresh(), d=scenes.find(x=>x.id==='tamaki_door_wave');
 const ctx={day:2,minute:15*60,trigger:'door',location:'hall',who:'tamaki'};
 assert.equal(E.matches(d,s,ctx),false);
 s.bonds={tamaki:{points:3,last:1}};
 assert.equal(E.matches(d,s,{...ctx,minute:20*60}),false);
 assert.ok(E.matches(d,s,ctx));
 play(d,s,ctx,0);
 assert.equal(E.matches(d,s,ctx),false);
});
for(const choice of [0,1])test('cabinet hinge follows the postcard in 201, choice '+choice,()=>{
 const s=fresh(), d=scenes.find(x=>x.id==='tamaki_cabinet_hinge');
 const ctx={day:2,minute:15*60,trigger:'talk',location:'room',who:'tamaki'};
 assert.equal(E.matches(d,s,ctx),false);
 s.relations.seen.tamaki_window_postcard={count:1,last:1};
 assert.ok(E.matches(d,s,ctx));
 const before=s.relations.people.tamaki.trust;
 play(d,s,ctx,choice);
 assert.ok(s.relations.people.tamaki.trust>before);
 assert.equal(E.matches(d,s,ctx),false);
});
for(const choice of [0,1])test('sofa feet needs closeness and an evening in 201, choice '+choice,()=>{
 const s=fresh(), d=scenes.find(x=>x.id==='tamaki_sofa_feet');
 const ctx={day:4,minute:20*60,trigger:'talk',location:'room',who:'tamaki'};
 assert.equal(E.matches(d,s,ctx),false);
 s.bonds={tamaki:{points:40,last:3}};
 assert.equal(E.matches(d,s,{...ctx,minute:10*60}),false);
 assert.ok(E.matches(d,s,ctx));
 play(d,s,ctx,choice);
 assert.equal(E.matches(d,s,ctx),false);
});
test('she stops him on his way home, and following her builds her lead',()=>{
 const d=scenes.find(x=>x.id==='tamaki_stay_tonight');
 const ctx={day:3,minute:20*60,trigger:'leave',location:'hall',who:'tamaki'};
 const ready=()=>{const s=fresh();s.bonds={tamaki:{points:5,last:2}};return s;};
 assert.equal(E.matches(d,fresh(),ctx),false);
 assert.equal(E.matches(d,ready(),{...ctx,trigger:'talk'}),false);
 assert.equal(E.matches(d,ready(),{...ctx,minute:22*60+30}),false);
 assert.equal(E.matches(d,ready(),{...ctx,location:'street'}),false);
 const follow=ready(), decline=ready();
 assert.equal(R.lead(follow,'tamaki'),'even');
 play(d,follow,ctx,0);
 play(d,decline,ctx,1);
 assert.ok(follow.relations.people.tamaki.sway>=10);
 assert.equal(R.lead(follow,'tamaki'),'hers');
 assert.equal(decline.relations.people.tamaki.sway,0);
 assert.equal(E.matches(d,follow,ctx),false);
 // Pushing her tips the balance the other way; a save from before the stat existed loads at zero.
 follow.relations.people.tamaki.obedience=40;
 assert.equal(R.lead(follow,'tamaki'),'his');
 const old=JSON.parse(JSON.stringify(follow.relations));
 delete old.people.tamaki.sway;
 assert.equal(R.load(old,W.people,3).people.tamaki.sway,0);
 assert.ok(E.matches({id:'x',cast:['tamaki'],conditions:{lead:'his'},scene:['…']},follow,ctx));
});
