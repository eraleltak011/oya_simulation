const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const source=readFileSync(path.join(__dirname,'../dist/sound.js'),'utf8');
// Without a page or WebAudio the file only offers its rules.
const Sound=runInNewContext(source+'\nSound',{});
const plain=x=>JSON.parse(JSON.stringify(x));

test('each place has its own air: outdoors, muffled behind the walls, voices in the pub',()=>{
  const street=Sound.mix('street','day'),hall=Sound.mix('hall','day');
  assert.ok(street.air>hall.air&&hall.air>0);
  for(const room of ['room','entry','ritsu']){
    const m=Sound.mix(room,'sunset');
    assert.equal(m.air,0);
    assert.ok(m.muffled>0&&m.murmur===0);
  }
  assert.ok(Sound.mix('room','day').clock>0);
  assert.equal(Sound.mix('ritsu','day').clock,0);
  assert.ok(Sound.mix('izakaya','night').murmur>0);
  assert.equal(Sound.mix('a room added later','day').place,'home');
});
test('the night is quieter, and so is everything behind a talk',()=>{
  assert.ok(Sound.mix('street','night').air<Sound.mix('street','day').air);
  assert.ok(Sound.mix('street','day',true).air<Sound.mix('street','day').air);
});
test('a foot lands on every other walking frame',()=>{
  assert.equal(Sound.footfall(0,.5),false);
  assert.equal(Sound.footfall(.9,1.1),false);
  assert.equal(Sound.footfall(1.9,2.1),true);
  let steps=0;
  for(let x=0;x<40;x+=.15)if(Sound.footfall(x,x+.15))steps++;
  assert.ok(steps>=19&&steps<=20);
  // Turning starts the walk over: no sound for going back to zero.
  assert.equal(Sound.footfall(3.4,0),false);
});
test('doors, stairs, the evening loudspeaker, money and messages are noticed once',()=>{
  const at={room:'hall',day:0,slot:'day',debt:3000000,wallet:30000,unread:0,knock:0,line:''};
  const heard=(from,to)=>plain(Sound.changes({...at,...from},{...at,...from,...to}));
  assert.deepEqual(plain(Sound.changes(null,at)),[]);
  assert.deepEqual(heard({},{}),[]);
  assert.deepEqual(heard({},{room:'street'}),['stairs']);
  assert.deepEqual(heard({},{room:'ritsu'}),['door']);
  assert.deepEqual(heard({room:'street'},{room:'izakaya'}),['slide']);
  assert.deepEqual(heard({room:'room'},{room:'entry'}),[]);
  assert.deepEqual(heard({},{slot:'evening'}),['chime']);
  assert.deepEqual(heard({slot:'evening'},{slot:'night'}),[]);
  assert.deepEqual(heard({room:'street',slot:'night'},{room:'hall',day:1,slot:'morning'}),['morning']);
  assert.deepEqual(heard({},{wallet:35200}),['coins']);
  assert.deepEqual(heard({},{wallet:20000,debt:2990000}),['coins']);
  assert.deepEqual(heard({},{wallet:21000}),[]);
  assert.deepEqual(heard({},{unread:1}),['message']);
  assert.deepEqual(heard({unread:1},{unread:0}),[]);
  assert.deepEqual(heard({},{knock:1}),['knock']);
  assert.deepEqual(heard({line:'tamakihello0'},{line:'tamakihello1'}),['line']);
});
