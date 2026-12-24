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
test('people stop for the landlord in their way, but go on after a moment',()=>{
  const who={path:[[0,100],[1000,100]],length:1000,far:200,pace:80,phase:0,wait:0,held:0,moving:true};
  Passersby.walk(who,.05,{x:240,y:104});
  assert.equal(who.moving,false);
  assert.equal(who.far,200);
  for(let i=0;i<80;i++)Passersby.walk(who,.05,{x:240,y:104});
  assert.ok(who.far>200&&who.moving);
  // Behind them, or on the other side of the pavement, is not in their way.
  for(const near of [{x:160,y:100},{x:240,y:160}]){
    const free={...who,far:200,held:0};
    Passersby.walk(free,.05,near);
    assert.ok(free.moving&&free.far>200);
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
