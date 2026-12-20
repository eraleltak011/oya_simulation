const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {test}=require('node:test');
const {runInNewContext}=require('node:vm');
const source=readFileSync(require('node:path').join(__dirname,'../dist/rent.js'),'utf8');
const open=()=>runInNewContext(source+'\nRentLedger');
const make=(data=new Map)=>({data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
test('old wardrobe keys survive and do not count as payment',()=>{
 const store=make(new Map([['evening-room-wear','bordeaux'],['evening-room-look','retro']]));
 const m=open();assert.equal(m.month(store,1).total,0);
 m.collect(store,1,'201');
 assert.equal(store.getItem('evening-room-wear'),'bordeaux');
 assert.equal(store.getItem('evening-room-look'),'retro');
});
test('both rooms receive a single receipt that survives a reload and is scoped to the month',()=>{
 const store=make(),m=open();
 assert.equal(m.collect(store,1,'201').newReceipt,true);
 assert.equal(open().collect(store,1,'201').newReceipt,undefined);
 assert.equal(m.collect(store,1,'202').newReceipt,true);
 assert.equal(open().month(store,1).total,94000);
 assert.equal(open().month(store,2).total,0);
 assert.equal(m.collect(store,2,'201').newReceipt,true);
 assert.equal(m.month(store,1).total,94000);
});
test('two tabs arriving with stale unpaid reads cannot double count or erase another room',()=>{
 const s=make(),a=open(),b=open();
 a.collect({getItem:s.getItem,setItem:(k,v)=>{
    b.collect(s,1,'201');b.collect(s,1,'202');s.setItem(k,v);
 }},1,'201');
 assert.equal(a.month(s,1).total,94000);
 assert.equal(s.data.size,2);
});
test('access errors, no-op storage and quota errors are not successful receipts',()=>{
 const store=make(), method=()=>{throw Error('blocked')};
 for(const s of [null,{getItem:method},{getItem:store.getItem,setItem:method},{getItem:store.getItem,setItem:()=>{}}]){
   assert.equal(open().collect(s,1,'201').state,'unavailable');
 }
 assert.equal(store.data.size,0);
});
test('invalid or corrupt receipts are not overwritten or counted',()=>{
 const store=make(),m=open(),k=m.prefix+'1.201';
 store.setItem(k,'corrupt');
 assert.equal(m.month(store,1).available,false);
 assert.equal(m.collect(store,1,'201').state,'unavailable');
 assert.equal(store.getItem(k),'corrupt');
 assert.equal(m.collect(store,1,'constructor').state,'unavailable');
});
