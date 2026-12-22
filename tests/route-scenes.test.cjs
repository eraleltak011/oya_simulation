const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync,readdirSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const dist=path.join(__dirname,'../dist');
const source=name=>readFileSync(path.join(dist,name),'utf8');
const {W,R,E,scenes}=runInNewContext(
  ['studio.js','world.js','relationships.js','events.js','relationship-scenes.js','daily-scenes.js','leverage.js','leverage-scenes.js','route-scenes.js']
    .map(source).join('\n')+'\n({W:World,R:Relationships,E:Events,scenes:relationshipEvents})');
const plain=value=>JSON.parse(JSON.stringify(value));
const files=new Set(readdirSync(dist,{recursive:true}).map(f=>f.split(path.sep).join('/')));
const find=id=>scenes.find(x=>x.id===id);
function fresh(){
  const s=W.initial();s.day=40;s.minute=1230;s.relations=R.initial(W.people);return s;
}
// Plays an event to the end, answering each choice with the given keys. Returns the lines shown.
function play(def,s,ctx,keys=[]){
  const run=E.begin(def,s,{money:1e6,...ctx}), lines=[];
  assert.ok(run,def.id);
  for(let guard=0;guard<60;guard++){
    const b=E.beat(run);
    lines.push(Array.isArray(b)?b[1]:b.text);
    const options=E.pending(run);
    if(options){
      const i=options.findIndex(o=>o.key===keys[0]);
      assert.ok(i>=0,'no choice '+keys[0]+' among '+options.map(o=>o.key));
      keys=keys.slice(1);
      assert.ok(E.choose(run,s,i));
    }
    if(!E.advance(run))break;
  }
  assert.ok(E.finish(run,s));
  return lines;
}
const night={day:40,minute:1230,who:'tamaki'};

test('every scene validates, and each cut has its own name',()=>{
  assert.deepEqual(plain(E.validate(scenes,{people:W.people,files})),[]);
  const cuts=E.cuts(scenes).map(c=>c.cut);
  assert.deepEqual(plain(cuts).sort(),['tamaki_bedroom_tease','tamaki_command_night','tamaki_her_price','tamaki_night_call','tamaki_stay_over']);
  const twice=[{id:'a',cast:['tamaki'],scene:[{text:'…',cut:'x'}]},{id:'b',cast:['tamaki'],scene:[{text:'…',cut:'x'}]}];
  assert.equal(E.validate(twice,{people:W.people}).length,1);
});
test('her offer over the rent appears once he follows her lead, and becomes tonight’s promise',()=>{
  const arrears=find('tamaki_arrears');
  const ctx={day:40,minute:475,trigger:'door',location:'hall',who:'tamaki',period:2,rent:'unpaid',money:1e6};
  const s=fresh();
  const offered=state=>E.pending(Object.assign(E.begin(arrears,state,ctx),{index:2})).map(o=>o.key);
  assert.ok(!offered(s).includes('hear'));
  s.relations.people.tamaki.sway=12;
  assert.ok(offered(s).includes('hear'));
  const spent=s.relations.spent;
  play(arrears,s,ctx,['hear','accept']);
  assert.equal(s.relations.spent-spent,48000);
  assert.ok(s.relations.people.tamaki.sway>12);
  assert.equal(plain(R.promises(s)).find(p=>p.id==='tamaki_her_price').due,40);
  // That night she is waiting; keeping the promise raises her lead again.
  const visit={...night,trigger:'door',location:'hall'};
  const def=E.pick(scenes,s,visit);
  assert.equal(def.id,'tamaki_her_price');
  const before=s.relations.people.tamaki.sway;
  play(def,s,visit,['yes']);
  assert.ok(s.relations.people.tamaki.sway>before);
  assert.equal(R.promises(s).length,0);
  assert.equal(R.lead(s,'tamaki'),'hers');
  // Declining costs nothing and makes no promise.
  const no=fresh();no.relations.people.tamaki.sway=12;
  play(arrears,no,ctx,['hear','decline']);
  assert.deepEqual([no.relations.spent,R.promises(no).length],[0,0]);
  // Ritsu has no offer yet.
  const ritsu=fresh();ritsu.relations.people.ritsu.sway=50;
  assert.ok(!E.pending(Object.assign(E.begin(find('ritsu_arrears'),ritsu,{...ctx,who:'ritsu'}),{index:2})).some(o=>o.key==='hear'));
});
test('each route has its own night: called in, asked to stay, or told what to do',()=>{
  const talk={...night,trigger:'talk',location:'room'}, leave={...night,trigger:'leave',location:'hall'};
  // Her lead.
  const hers=fresh();
  hers.relations.people.tamaki.sway=25;
  assert.equal(E.matches(find('tamaki_night_call'),hers,leave),false);
  hers.relations.seen.tamaki_stay_tonight={count:1,last:30};
  assert.ok(E.matches(find('tamaki_night_call'),hers,leave));
  play(find('tamaki_night_call'),hers,leave);
  assert.equal(E.matches(find('tamaki_night_call'),hers,leave),false);
  assert.ok(E.matches(find('tamaki_night_call'),hers,{...leave,day:43}));
  // Lover: close, trusted, and neither of them leading.
  const even=fresh();
  Object.assign(even.relations.people.tamaki,{love:50,trust:45});
  assert.ok(E.matches(find('tamaki_stay_over'),even,talk));
  assert.equal(E.matches(find('tamaki_stay_over'),even,{...talk,minute:475}),false);
  even.relations.people.tamaki.sway=30;
  assert.equal(E.matches(find('tamaki_stay_over'),even,talk),false);
  even.relations.people.tamaki.sway=0;
  play(find('tamaki_stay_over'),even,talk,['tease']);
  // His lead: nothing happens until she has said, herself, that she wants it to go on.
  const his=fresh();
  Object.assign(his.relations.people.tamaki,{obedience:40,trust:30});
  assert.equal(E.matches(find('tamaki_command_night'),his,talk),false);
  assert.equal(E.pick(scenes,his,talk).id,'tamaki_accepts');
  const stopped=plain(his);
  play(find('tamaki_accepts'),stopped,talk,['stop']);
  assert.equal(E.matches(find('tamaki_command_night'),stopped,{...talk,day:41}),false);
  play(find('tamaki_accepts'),his,talk,['continue']);
  assert.equal(his.relations.flags.tamaki_willing,true);
  assert.equal(R.risk(his,'tamaki'),'none');
  assert.ok(E.matches(find('tamaki_command_night'),his,{...talk,day:41}));
  // Low trust, or a report, closes it again.
  const wary=plain(his);wary.relations.people.tamaki.trust=5;
  assert.equal(E.matches(find('tamaki_command_night'),wary,{...talk,day:41}),false);
  const lines=play(find('tamaki_command_night'),his,{...talk,day:41},['tea']);
  assert.ok(!lines.some(t=>t.includes('灯りが落ちる')));
});
test('lines registered for a cut continue the scene after the fade-out line, and only there',()=>{
  const talk={...night,trigger:'talk',location:'room'};
  const ready=()=>{const s=fresh();Object.assign(s.relations.people.tamaki,{love:50,trust:45});return s;};
  const usual=play(find('tamaki_stay_over'),ready(),talk,['stay']);
  assert.deepEqual(plain(E.extend({tamaki_stay_over:['続きの一行',['大家','返事'],{text:'選択肢つきは使えない',choices:[]},{text:'絵つき',cg:'local/x.webp'}],
    'Bad Name':['x'],tamaki_her_price:'not a list'})),['tamaki_stay_over']);
  const longer=play(find('tamaki_stay_over'),ready(),talk,['stay']);
  assert.equal(longer.length,usual.length+3);
  const at=longer.indexOf('続きの一行');
  assert.ok(longer[at-1].includes('駆け引きはなし')&&longer[at+1]==='返事'&&longer[at+2]==='絵つき');
  assert.ok(longer.at(-1).includes('灯りが落ちる'));
  assert.ok(E.cuts(scenes).find(c=>c.cut==='tamaki_stay_over').ready);
  assert.deepEqual(plain(E.extend(null)),[]);
  assert.equal(play(find('tamaki_stay_over'),ready(),talk,['stay']).length,usual.length);
});
