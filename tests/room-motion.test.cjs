const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const motion=runInNewContext(readFileSync('dist/room-motion.js','utf8')+'\nRoomMotion');
const tea=require('../dist/rooms/201-tea/animations.json').animations;
const bed=require('../dist/rooms/202-bed/animations.json').animations;
test('the provided frame durations are respected',()=>{
 for(const spec of [...tea,...bed]){
  let elapsed=0;
  spec.frames.forEach((frame,i)=>{
   assert.equal(motion.frame(spec,elapsed),frame);
   assert.equal(motion.frame(spec,elapsed+spec.durationsMs[i]-1),frame);
   elapsed+=spec.durationsMs[i];
  });
  assert.equal(motion.frame(spec,elapsed),null);
 }
});
test('animation anchor remains stable on each sprite sheet',()=>{
 const spec=tea[0],calls=[];
 motion.draw({drawImage(...args){calls.push(args)}},{...spec,image:'sheet'},2);
 assert.deepEqual(calls[0],['sheet',272,0,136,248,112.5,159,68,124]);
});
