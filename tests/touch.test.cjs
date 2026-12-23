const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const source=readFileSync(path.join(__dirname,'../dist/touch.js'),'utf8');
const load=context=>runInNewContext(source+'\nTouch',context);

test('the phone controls are for touch screens, unless this device chose otherwise',()=>{
  assert.equal(load({}).on,false);
  const m=new Map(),localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
  const coarse=on=>({location:{search:''},localStorage,URLSearchParams,matchMedia:()=>({matches:on})});
  assert.equal(load(coarse(false)).on,false);
  // Asking for the old controls is remembered even on a touch screen.
  load({...coarse(true),location:{search:'?ui=classic'}});
  assert.equal(load(coarse(true)).on,false);
});
test('the stick points along its stronger axis and rests in the middle',()=>{
  const {heading}=load({});
  assert.equal(heading(3,-4),null);
  assert.equal(heading(40,10),'right');
  assert.equal(heading(-40,10),'left');
  assert.equal(heading(5,30),'down');
  assert.equal(heading(5,-30),'up');
});
test('a tap is walked along the longer side first, and around what blocks it',()=>{
  const {step}=load({});
  assert.equal(step({x:0,y:0},{x:100,y:30}),'right');
  assert.equal(step({x:0,y:0},{x:100,y:30},'right'),'down');
  assert.equal(step({x:0,y:0},{x:10,y:-80}),'up');
  assert.equal(step({x:0,y:0},{x:100,y:2},'right'),null);
  assert.equal(step({x:0,y:0},{x:3,y:-2}),null);
  // Walking it out reaches the goal on open ground.
  const at={x:0,y:0},goal={x:57,y:-33};
  for(let i=0;i<200;i++){
    const d=step(at,goal);
    if(!d)break;
    at.x+=d==='right'?2:d==='left'?-2:0;at.y+=d==='down'?2:d==='up'?-2:0;
  }
  assert.ok(Math.abs(at.x-goal.x)<6&&Math.abs(at.y-goal.y)<6);
});
