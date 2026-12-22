const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const path = require('node:path');
const {layers, previewStates, roomSize} = require('../dist/rooms/201-tea/layout.json');
const source = readFileSync(path.join(__dirname, '../dist/tea-room.js'), 'utf8');
const TeaRoom = runInNewContext(source + '\nTeaRoom');
const files = new Map(layers.map(({file})=>[file, file]));
const kit = TeaRoom.prepare(layers.slice().reverse(), previewStates, roomSize, files);

function render(state) {
  const calls = [];
  kit.draw({drawImage(...args) { calls.push(args); }}, state);
  return calls;
}

test('201 composites preserve the supplied 2x anchors, armrests and two cups', ()=>{
  const empty = render('empty');
  assert.deepEqual(empty.map(call=>call[0]), [
    'background.webp', 'sofa-base.webp', 'sofa-arms-front.webp', 'tea-table.webp',
    'teacup.webp', 'teacup.webp'
  ]);
  assert.deepEqual(empty.slice(-2), [['teacup.webp',142,308,13,11], ['teacup.webp',190,308,13,11]]);
  const solo = empty.slice();
  solo.splice(2,0,['tamaki-seat.webp',118.5,168,56,106]);
  assert.deepEqual(render('solo'),solo);
  const pair = solo.slice();
  pair.splice(3,0,['landlord-seat.webp',177,171,40,102.5]);
  assert.deepEqual(render('pair'),pair);
});

test('201 has a walkable aisle and an accessible seat beside the new sofa', ()=>{
  assert.equal(kit.blocks(103,235),true);
  assert.equal(kit.blocks(132,333),true);
  assert.equal(kit.blocks(190,300),false);
  assert.equal(kit.nearby(190,300),true);
  assert.equal(kit.nearby(251,260),true);
  assert.equal(kit.nearby(150,220),false);
  assert.equal(kit.nearby(190,350),false);
});
