const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync,existsSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const dist=path.join(__dirname,'../dist');
const load=location=>runInNewContext(['street.js','street-town.js'].map(n=>readFileSync(path.join(dist,n),'utf8')).join('\n')+
  '\n({Street,StreetClassic,StreetTown})',location);
const store=initial=>{const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};

test('the new town is used unless this device asks for the first one, and the choice is kept',()=>{
  assert.equal(load({}).Street.name,'town');
  const kept=store({});
  assert.equal(load({location:{search:''},localStorage:kept,URLSearchParams}).Street.name,'town');
  assert.equal(load({location:{search:'?map=classic'},localStorage:kept,URLSearchParams}).Street.name,'classic');
  assert.equal(load({location:{search:''},localStorage:kept,URLSearchParams}).Street.name,'classic');
  assert.equal(load({location:{search:'?map=other'},localStorage:kept,URLSearchParams}).Street.name,'classic');
  assert.equal(load({location:{search:'?map=town'},localStorage:kept,URLSearchParams}).Street.name,'town');
  assert.equal(load({location:{search:''},localStorage:kept,URLSearchParams}).Street.name,'town');
});
test('both towns offer the same things to the game',()=>{
  const {StreetClassic,StreetTown}=load({});
  for(const town of [StreetClassic,StreetTown]){
    for(const key of ['size','layout','shops','places','walkable','position','bake','image','alt','hint','title'])assert.ok(town[key]!==undefined,town.name+' '+key);
    assert.ok(existsSync(path.join(dist,town.image)));
    assert.ok(town.walkable(...town.layout.spawn));
    for(const [name,x,y] of town.places)assert.ok(town.walkable(x,y),town.name+' '+name);
    const ids=town.layout.spots.map(s=>s[0]);
    for(const id of ['home','park','mart'])assert.ok(ids.includes(id),town.name+' '+id);
    // Every spot can be stood on somewhere.
    for(const [id,,,l,t,r,b] of town.layout.spots){
      let free=false;
      for(let x=l;x<=r&&!free;x+=4)for(let y=t;y<=b&&!free;y+=4)free=town.walkable(x,y);
      assert.ok(free,town.name+' spot '+id);
    }
    // Residents walk from the apartment to their shop and back without leaving the picture.
    for(const who of ['tamaki','ritsu'])for(const back of [false,true])for(let t=0;t<=1;t+=.05){
      const at=town.position(who,back,t);
      assert.ok(at.x>=0&&at.x<=town.size[0]&&at.y>=0&&at.y<=town.size[1]&&['up','down','left','right'].includes(at.dir));
    }
    assert.deepEqual([town.position('tamaki',false,0).x,town.position('tamaki',false,0).y],[...town.layout.spawn]);
  }
});
test('the second town has shops to walk into, each with a way out and a floor to stand on',()=>{
  const {StreetTown:town}=load({});
  const within=(x,y,[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b;
  for(const [id,shop] of Object.entries(town.rooms)){
    assert.ok(existsSync(path.join(dist,shop.image)));
    assert.ok(town.layout.spots.some(s=>s[0]==='enter-'+id));
    assert.ok(town.walkable(...town.doors[id]));
    const {floor,spawn,spots,solids}=shop.layout;
    const free=(x,y)=>within(x,y,floor)&&!solids.some(s=>within(x,y,s));
    assert.ok(free(...spawn),id+' spawn');
    assert.ok(spots.some(s=>s[0]==='out-'+id&&within(...spawn,s.slice(3))),id+' exit under the entrance');
    for(const [name,,,l,t,r,b] of spots){
      let ok=false;
      for(let x=l;x<=r&&!ok;x+=4)for(let y=t;y<=b&&!ok;y+=4)ok=free(x,y);
      assert.ok(ok,id+' spot '+name);
    }
  }
  assert.ok(town.rooms.izakaya);
});
test('the second town has a picture for every light and its paths keep to open ground',()=>{
  const {StreetTown:town}=load({});
  for(const light of ['day','sunset','night'])assert.ok(existsSync(path.join(dist,'yunagi-'+light+'.webp')));
  assert.equal(town.bake('base','sunset'),'base');
  assert.equal(town.bake('base','day'),undefined);
  for(const who of ['tamaki','ritsu'])for(let t=0;t<=1;t+=.01){
    const at=town.position(who,false,t);
    assert.ok(town.walkable(at.x,at.y),who+' '+t);
  }
});
test('map travel never lands on a resident, and each shop describes itself',()=>{
  const {StreetTown:town}=load({});
  for(const [name,x,y] of town.places)for(const [mx,my] of Object.values(town.meet))
    assert.ok(Math.hypot(x-mx,y-my)>=50,name);
  for(const [mx,my] of Object.values(town.meet))for(const dx of [70,-60])assert.ok(town.walkable(mx+dx,my)||town.walkable(mx-dx,my));
  assert.ok(town.walkable(town.meet.tamaki[0]+70,town.meet.tamaki[1])&&town.walkable(town.meet.ritsu[0]-60,town.meet.ritsu[1]));
  for(const shop of Object.values(town.rooms))assert.ok(shop.hint);
});
