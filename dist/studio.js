'use strict';
// The studio is optional on saves from before the first renovation.
const Studio = (() => {
  const projects = {
    clean: {name:'床を磨いて片づける', cost:0, energy:15, minutes:60, needs:[],
      note:'引っ越しの箱を運び出して、窓を開けよう。'},
    repair: {name:'壁と窓を直す', cost:6000, energy:20, minutes:120, needs:['clean'],
      note:'壁を塗り、割れた窓を交換すると、撮影の予約を受けられる。'},
    table: {name:'作業台と椅子を入れる', cost:9000, energy:10, minutes:60, needs:['repair'],
      note:'古本屋の製本教室に貸せるようになる。'},
    piano: {name:'防音工事とピアノの搬入', cost:18000, energy:15, minutes:90, needs:['repair'],
      note:'商店街の音楽会の練習に使えるようになる。'}
  };
  const offers = {
    photo: {name:'焼き菓子の撮影', needs:'repair', days:1, pay:2400,
      letter:'喫茶こはくです。新しいメニューの写真に、朝の窓辺をお借りできますか？',
      thanks:'焼き色がきれいに写りました。次のメニュー、見に来てくださいね。'},
    books: {name:'手製本の教室', needs:'table', days:2, pay:7200,
      letter:'古本屋の店主です。花柄の紙で小さな手帳を綴じます。広い作業台のある部屋を探しています。',
      thanks:'最後の一冊まで無事に綴じられました。机の上の栞は大家さんに。'},
    music: {name:'川辺の音楽会の練習', needs:'piano', days:3, pay:13800,
      letter:'商店会からのお願いです。本番までの三日間、ピアノのある防音の部屋をお借りしたいです。',
      thanks:'おかげで息がぴったり合いました。当日は大家さんの席も空けてあります。'}
  };
  const empty = () => ({done:[], spent:0, income:0, count:0, booking:null});
  function valid(state,day,minute){
    const natural = n=>Number.isSafeInteger(n)&&n>=0;
    if(!state||!Array.isArray(state.done)||!natural(state.spent)||!natural(state.income)
        ||!natural(state.count)||state.count>day)return false;
    const installed=new Set();
    for(const id of state.done){
      if(typeof id!=='string'||!Object.hasOwn(projects,id)||installed.has(id)
          ||!projects[id].needs.every(key=>installed.has(key)))return false;
      installed.add(id);
    }
    const cost=state.done.reduce((sum,id)=>sum+projects[id].cost,0);
    const rates=Object.values(offers).filter(o=>installed.has(o.needs)).map(o=>o.pay);
    if(state.spent!==cost)return false;
    if(state.count===0 ? state.income!==0 : !rates.length ||
        state.income<state.count*Math.min(...rates)||state.income>state.count*Math.max(...rates))return false;
    const b=state.booking;
    return b===null||!!(b&&typeof b.id==='string'&&Object.hasOwn(offers,b.id)
      &&installed.has(offers[b.id].needs)&&natural(b.start)&&b.start>=state.count&&b.start<=startDay({day,minute}));
  }
  // A late-night reservation must not turn into a full day's rent at midnight.
  const startDay=s=>s.day+(s.minute>=720?1:0);
  function due(s){
    const b=s.studio?.booking;
    return !!b&&s.day>=b.start+offers[b.id].days;
  }
  // Recheck the same conditions at commit time as when drawing the buttons.
  function reason(s,rent,id){
    const state=s.studio??empty();
    if(id==='collect')return due(s)?'':'利用終了後に精算';
    if(state.booking)return '先に予約を精算';
    if(Object.hasOwn(offers,id))return state.done.includes(offers[id].needs)?'':'設備が必要';
    if(!Object.hasOwn(projects,id))return '不明な作業';
    const item=projects[id];
    if(state.done.includes(id))return '完了済み';
    if(!item.needs.every(key=>state.done.includes(key)))return '前の作業が必要';
    if(item.cost>World.balance(s,rent))return '所持金不足';
    if(item.energy>s.energy)return '体力不足';
    if(s.minute+item.minutes>1440)return '今日は時間不足';
    return '';
  }
  function apply(s,rent,id){
    if(reason(s,rent,id))return false;
    const state=s.studio??=empty();
    if(id==='collect'){
      state.income+=offers[state.booking.id].pay;
      state.count++;
      state.booking=null;
    }else if(Object.hasOwn(offers,id)){
      state.booking={id,start:startDay(s)};
    }else{
      const item=projects[id];
      state.done.push(id);
      state.spent+=item.cost;
      s.energy-=item.energy;
      World.advance(s,item.minutes);
    }
    return true;
  }
  return {projects,offers,empty,valid,startDay,due,reason,apply};
})();
