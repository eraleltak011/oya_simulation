const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const read=name=>readFileSync(path.join(__dirname,'../dist/'+name),'utf8');
const Passersby=runInNewContext(read('passersby.js')+'\nPassersby',{});
const Town=runInNewContext(read('street.js')+read('street-town.js')+'\nStreetTown',{});
const seeded=(s=9)=>()=>(s=s*16807%2147483647)/2147483647;
const slots=['morning','day','evening','night'];

test('nobody walks through a wall, a hedge or a guard rail',()=>{
  const [w,h]=Town.size;
  for(const {name,path} of Passersby.routes){
    const n=Passersby.lengthOf(path);
    for(let far=0;far<=n;far+=4){
      const {x,y}=Passersby.along(path,far);
      if(x<0||x>w||y>h)continue;
      assert.ok(Town.walkable(x,y),name+' at '+Math.round(x)+','+Math.round(y));
    }
  }
});
test('every way begins and ends out of sight or at a door',()=>{
  const [w,h]=Town.size;
  for(const {name,path} of Passersby.routes)for(const [x,y] of [path[0],path.at(-1)]){
    const away=x<-48||x>w+48||y>h+40;
    // A door: a few steps further up there is a building.
    assert.ok(away||!Town.walkable(x,y-24),name+' ends in the open at '+x+','+y);
  }
});
test('each period has its own number of people and somewhere for them to go',()=>{
  for(const slot of slots){
    assert.ok(Passersby.crowd[slot]>0&&Passersby.crowd[slot]<=Passersby.looks.length);
    assert.ok(Passersby.open(slot).length>=3);
  }
  assert.ok(Passersby.crowd.night<Passersby.crowd.day);
  assert.ok(!Passersby.open('morning').some(r=>r.name==='pub'));
});
test('a walk goes from one end to the other at a walking pace',()=>{
  const rnd=seeded();
  for(let i=0;i<60;i++){
    const who=Passersby.person(slots[i%4],rnd);
    let seconds=0;
    while(who.far<who.length&&seconds<200){Passersby.walk(who,.05,null);seconds+=.05;}
    assert.ok(who.far>=who.length);
    assert.equal(Passersby.shown(who),0);
    assert.ok(who.length/seconds<=92);
  }
});
const steady=x=>({path:[[0,100],[1000,100]],length:1000,far:x,pace:80,phase:0,wait:0,held:0,moving:true});
test('people stop at a distance from the landlord in their way, then turn back',()=>{
  const who=steady(200),near={x:320,y:104};
  let stood=0;
  for(let i=0;i<120;i++){
    Passersby.walk(who,.05,near);
    const at=Passersby.along(who.path,who.far);
    if(!who.moving)stood++;
    assert.ok(!Passersby.covers(at,near),'at '+at.x);
  }
  assert.ok(stood>10);
  assert.equal(Passersby.along(who.path,who.far).dir,'left');
  // Behind them, or further along the pavement's other edge, he is not in their way.
  for(const spot of [{x:160,y:100},{x:280,y:140}]){
    const free=Passersby.walk(steady(200),.05,spot);
    assert.ok(free.moving&&free.far>200);
  }
});
test('at every time of day nobody stands still over him, or comes near a resident',()=>{
  const World=runInNewContext(read('rent.js')+read('studio.js')+read('world.js')+'\nWorld',{});
  const rnd=seeded(77);
  // The landlord stands in front of doors, on every pavement and in the middle of the ways.
  const spots=[[1025,1212],[1060,625],[925,700],[702,590],[625,1206],[1500,587],[1730,900],[2190,420],[1220,592],[2190,192],[300,587],[925,1212]].map(([x,y])=>({x,y}));
  for(const day of [0,5])for(const {id:slot,minute} of World.slots){
    const residents=World.people.filter(id=>World.here({day,minute},id).room==='street')
      .map(id=>({x:Town.meet[id][0],y:Town.meet[id][1]}));
    for(const near of spots){
      const clear=[near],people=[];
      for(let i=0;i<Passersby.crowd[slot];i++){
        const who=Passersby.person(slot,rnd,{taken:people.map(w=>w.look),midway:true,residents,clear});
        assert.ok(who,'somebody is out: '+slot);
        const at=Passersby.along(who.path,who.far);
        assert.ok(!Passersby.covers(at,near));
        people.push(who);clear.push(at);
      }
      for(let i=0;i<600;i++)for(const [n,who] of people.entries()){
        if(who.far>=who.length){people[n]=Passersby.person(slot,rnd,{residents});continue;}
        Passersby.walk(who,.1,near);
        if(!Passersby.shown(who))continue;
        const at=Passersby.along(who.path,who.far);
        if(!who.moving)assert.ok(!Passersby.covers(at,near),slot+' stands over the landlord at '+at.x+','+at.y);
        for(const spot of residents)assert.ok(!Passersby.covers(at,spot),slot+' covers a resident');
      }
    }
  }
});
test('repainting keeps the outline, the skin and the shoes',()=>{
  const {repaint,looks}=Passersby,look=looks[0];
  assert.equal(repaint(24,20,22,.3,look),null);
  assert.equal(repaint(240,200,170,.4,look),null);
  assert.equal(repaint(230,222,210,.88,look),null);
  assert.ok(repaint(76,70,74,.2,look));
  assert.ok(repaint(112,104,108,.55,look));
  assert.ok(repaint(210,160,70,.66,look),'the key ring is painted over');
});
