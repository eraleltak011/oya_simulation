'use strict';
// Summarize the existing schedule for the door without changing it.
const HallDoor=(()=>{
  function status(world,state,id){
    const home=world.route(state,id)[0][1];
    const stop=world.at(state,id);
    if(stop.room===home)return {present:true,label:'在宅中',detail:'ノックして声をかけられます。'};
    const label=stop.label==='就寝中'?'就寝中':stop.label==='出発'?'出発中':stop.label==='帰宅'?'帰宅中':'外出中';
    let when=null;
    for(let ahead=0;ahead<=7&&!when;ahead++){
      const date={...state,day:state.day+ahead};
      const start=ahead===0?state.minute:7*60+55;
      const route=world.route(date,id);
      for(let i=0;i<route.length;i++){
        const [time,place]=route[i],end=route[i+1]?.[0]??1440;
        const candidate=Math.max(time,start);
        if(place===home&&candidate<end&&(ahead>0||candidate>state.minute)){
          when={day:ahead,minute:candidate};break;
        }
      }
    }
    const detail=when
      ?(when.day===0?'次の在宅予定 ':when.day===1?'次の在宅予定 明日 ':'次の在宅予定 '+world.calendar({day:state.day+when.day}).label+' ')+world.clock(when.minute)+'ごろ'
      :'予定をスマホで確認できます。';
    return {present:false,label,detail};
  }
  return {status};
})();
