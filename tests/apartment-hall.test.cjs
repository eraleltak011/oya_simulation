const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const layout=require('../dist/rooms/apartment-hall/layout.json');
const Hall=runInNewContext(readFileSync('dist/apartment-hall.js','utf8')+'\nApartmentHall');
const images=new Map(layout.layers.map(layer=>[layer.id,layer.id]));
const hall=Hall.prepare(layout,images);
function calls(render){
 const list=[];render({drawImage(...args){list.push(args);}});return list;
}
test('art follows authored order and light presets',()=>{
 for(const light of ['day','sunset','night']){
  const actual=calls(ctx=>hall.draw(ctx,light)).map(x=>x[0]);
  const preset=light==='sunset'?'evening':light;
  const hide=layout.brightnessPresets[preset].hide;
  const front=new Set(layout.layers.filter(x=>x.stage==='front').map(x=>x.id));
  assert.deepEqual(actual,layout.drawOrder.filter(x=>x!=='actors'&&!front.has(x)&&!hide.includes(x)));
 }
 assert.deepEqual(calls(ctx=>hall.foreground(ctx)).map(x=>x[0]),['rail-stairs','rail-front']);
 assert.deepEqual(calls(ctx=>hall.draw(ctx,'sunset')).find(x=>x[0]==='door-201'),
  ['door-201',123,48,77,118]);
});
test('doors, landing and stairs connect without crossing the back wall',()=>{
 for(const [x,y] of [[160,200],[335,200],[249,190],[76,224],[50,275],[24,324],[64,280]]){
  assert.equal(hall.walkable(x,y),true,`${x},${y}`);
 }
 for(const [x,y] of [[200,160],[200,300],[75,310],[3,200],[472,200]]){
  assert.equal(hall.walkable(x,y),false,`${x},${y}`);
 }
});
