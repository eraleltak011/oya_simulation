'use strict';
const RentLedger=(()=>{
 const prefix='evening-room.rent.v1.';
 const rooms=Object.freeze({
   '201':Object.freeze({name:'環',amount:48000}),
   '202':Object.freeze({name:'律',amount:46000})
 });
 function key(period,unit){
   if(!Number.isSafeInteger(period)||period<1||!Object.hasOwn(rooms,unit))throw new RangeError('Unknown rent period or room');
   return prefix+period+'.'+unit;
 }
 function read(storage,period,unit){
   try{
     const raw=storage.getItem(key(period,unit));
     if(raw===null)return {state:'unpaid'};
     const {amount}=JSON.parse(raw)??{};
     if(!Number.isSafeInteger(amount)||amount<=0||amount>100000000)return {state:'unavailable'};
     return {state:'paid',amount};
   }catch{return {state:'unavailable'};}
 }
 function collect(storage,period,unit){
   const current=read(storage,period,unit);
   if(current.state!=='unpaid')return current;
   try{
     // One deterministic receipt per room and month. Two tabs can write the
     // same receipt without increasing a separate balance or replacing other rooms.
     storage.setItem(key(period,unit),JSON.stringify({amount:rooms[unit].amount}));
     const saved=read(storage,period,unit);
     return saved.state==='paid'?{...saved,newReceipt:true}:{state:'unavailable'};
   }catch{return {state:'unavailable'};}
 }
 function month(storage,period){
   const entries=Object.entries(rooms).map(([unit,details])=>({unit,...details,...read(storage,period,unit)}));
   return {entries,total:entries.filter(x=>x.state==='paid').reduce((sum,x)=>sum+x.amount,0),
     available:entries.every(x=>x.state!=='unavailable')};
 }
 return Object.freeze({prefix,rooms,collect,read,month});
})();
