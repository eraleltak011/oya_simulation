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
for(const cg of ['tamaki-izakaya-table','tamaki-izakaya-tatami','tamaki-balcony-flower','tamaki-towel-door','tamaki-towel-face','tamaki-bedroom-tease','tamaki-bedroom-face','tamaki-door-wave','tamaki-cabinet-hinge','tamaki-sofa-feet','tamaki-window-postcard','tamaki-postcard-followup','tamaki-rain-umbrella'])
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
test('the pub scenes open only at the counter, the second after the first',()=>{
 const s=fresh(),ctx={day:3,minute:1230,trigger:'drink',location:'izakaya',who:'tamaki'};
 const first=scenes.find(x=>x.id==='tamaki_izakaya'),late=scenes.find(x=>x.id==='tamaki_izakaya_late');
 assert.ok(E.matches(first,s,ctx));
 assert.equal(E.matches(late,s,ctx),false);
 assert.equal(E.matches(first,s,{...ctx,trigger:'talk',location:'room'}),false);
 assert.equal(E.pick(scenes,s,{...ctx,who:'ritsu'}),null);
 s.relations.seen.tamaki_izakaya={count:1,last:3};
 assert.equal(E.matches(first,s,ctx),false);
 assert.ok(E.matches(late,s,ctx));
});
