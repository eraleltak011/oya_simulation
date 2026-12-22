'use strict';
// Summarize the existing schedule for the door without changing it.
const HallDoor=(()=>{
  function status(world,state,id){
    const home=world.route(state,id)[0][1];
    const stop=world.here(state,id);
    if(stop.room===home)return {present:true,label:'在宅中',detail:'ノックして声をかけられます。'};
    const label=stop.label==='就寝中'?'就寝中':stop.label==='出発'?'出発中':stop.label==='帰宅'?'帰宅中':'外出中';
    // The next period, today or on a later day, that finds her at home.
    let when=null;
    for(let ahead=0;ahead<=7&&!when;ahead++){
      const found=world.dayPlan({day:state.day+ahead},id)
        .find(x=>x.room===home&&(ahead>0||x.slot.minute>world.slot(state).minute));
      if(found)when={day:ahead,name:found.slot.name};
    }
    const detail=when
      ?'次の在宅予定 '+(when.day===0?'今日の':when.day===1?'明日の':world.calendar({day:state.day+when.day}).label+'の')+when.name
      :'予定をスマホで確認できます。';
    return {present:false,label,detail};
  }
  return {status};
})();
