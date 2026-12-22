const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {World,HallDoor}=runInNewContext(['studio','world','hall-door'].map(
  name=>readFileSync('dist/'+name+'.js','utf8')).join('\n')+'\n({World,HallDoor})');
const status=(day,minute,id)=>HallDoor.status(World,{...World.initial(),day,minute},id);
test('door statuses follow each resident and do not alter the game',()=>{
 const state={...World.initial(),minute:1050},before=JSON.stringify(state);
 assert.equal(HallDoor.status(World,state,'tamaki').label,'外出中');
 assert.equal(HallDoor.status(World,state,'tamaki').detail,'次の在宅予定 今日の夜');
 assert.equal(JSON.stringify(state),before);
 assert.equal(status(0,720,'ritsu').detail,'次の在宅予定 今日の夜');
 assert.equal(status(0,1050,'ritsu').label,'外出中');
 assert.equal(status(0,1230,'tamaki').present,true);
 // Inside a period the exact minute does not matter.
 assert.equal(status(0,700,'tamaki').present,true);
});
test('at night it names the next morning, and weekends follow their own plan',()=>{
 assert.equal(status(0,1230,'tamaki').present,true);
 assert.equal(status(5,720,'tamaki').detail,'次の在宅予定 今日の夕方');
 assert.equal(status(5,1050,'ritsu').detail,'次の在宅予定 今日の夜');
 assert.equal(status(4,720,'tamaki').label,'外出中');
});
