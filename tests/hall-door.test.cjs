const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {World,HallDoor}=runInNewContext(['studio','world','hall-door'].map(
  name=>readFileSync('dist/'+name+'.js','utf8')).join('\n')+'\n({World,HallDoor})');
const status=(day,minute,id)=>HallDoor.status(World,{...World.initial(),day,minute},id);
test('door statuses follow each resident and do not alter the game',()=>{
 const state={...World.initial(),minute:1080},before=JSON.stringify(state);
 assert.equal(HallDoor.status(World,state,'tamaki').label,'帰宅中');
 assert.equal(HallDoor.status(World,state,'tamaki').detail,'次の在宅予定 18:10ごろ');
 assert.equal(JSON.stringify(state),before);
 assert.equal(status(0,1080,'ritsu').detail,'次の在宅予定 20:10ごろ');
 assert.equal(status(0,1080,'ritsu').label,'外出中');
 assert.equal(status(0,1090,'tamaki').present,true);
});
test('after bedtime it uses the next playable morning, including weekends',()=>{
 assert.equal(status(0,1320,'tamaki').detail,'次の在宅予定 明日 07:55ごろ');
 assert.equal(status(4,1320,'tamaki').detail,'次の在宅予定 明日 07:55ごろ');
 assert.equal(status(5,600,'tamaki').detail,'次の在宅予定 16:10ごろ');
 assert.equal(status(0,1410,'ritsu').label,'就寝中');
});
