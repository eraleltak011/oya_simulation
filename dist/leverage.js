'use strict';
// Turns two tables into events: money troubles a resident can run into, and things
// the landlord can ask of her in return. Add a row to either table in
// leverage-scenes.js and every resident with a voice gets the matching scenes.
const Leverage=(()=>{
  const step=15;
  // The obedience she needs before agreeing to a request of this shame (1 to 5).
  // While she is short of money she agrees one step sooner.
  const needs=(shame,desperate)=>Math.max(0,(shame-(desperate?2:1))*step);
  const tier=shame=>shame<=2?'low':shame===3?'mid':'high';

  // Each request appears once she is within one step of agreeing. Asked too early she refuses.
  function requestChoices(who,voice,requests,desperate){
    return requests.flatMap(r=>{
      const agree=needs(r.shame,desperate), shown=Math.max(0,agree-step);
      const yes={key:r.id,label:r.label,when:{obedience:agree},scene:voice.comply[tier(r.shame)],
        effects:[{type:'pressured',shame:r.shame},{type:'fact',kind:'request',id:who+'_did_'+r.id}]};
      const no={key:r.id+'_refused',label:r.label,when:{obedience:{min:shown,max:agree-1}},
        scene:voice.refuse,effects:[{type:'overreach'}]};
      return agree?[yes,no]:[yes];
    });
  }
  // A money trouble: pay for her, lend, leave it to her, or ask for something in return.
  function troubleEvent(who,voice,trouble,requests){
    const id=who+'_'+trouble.id, lines=trouble.lines[who];
    const amount=typeof trouble.amount==='number'?trouble.amount:trouble.amount[who];
    const leave=trouble.leave??{label:'自分で払ってもらう',effects:[{type:'insisted'}]};
    return {
      id,title:trouble.title,cast:[who],priority:5,repeatable:true,cooldown:trouble.cooldown??30,
      conditions:{...trouble.conditions,...(trouble.inRoom?{location:voice.room}:null),flags:{reported:false}},
      scene:[...lines.open.slice(0,-1),{text:lines.open.at(-1),choices:[
        {key:'cover',label:'立て替える（返さなくていい）',cost:amount,effects:[{type:'covered'}],scene:lines.cover},
        {key:'lend',label:'貸す（毎月返してもらう）',cost:amount,effects:[{type:'lend',amount}],scene:lines.lend},
        {key:'leave',label:leave.label,effects:leave.effects,scene:lines.leave},
        {key:'ask',label:'代わりに、頼みたいことがある',scene:[{id:id+'_request',text:voice.ask,choices:[
          ...requestChoices(who,voice,requests,true),
          {key:'never_mind',label:'……やっぱり、なんでもない',effects:leave.effects,scene:lines.leave}
        ]}]}
      ]}]
    };
  }
  // Once she has given in before, the landlord can ask again without a reason.
  function requestEvent(who,voice,requests){
    return {
      id:who+'_request',title:'頼みごと',cast:[who],repeatable:true,cooldown:7,
      conditions:{trigger:'talk',location:voice.room,obedience:3,risk:'none',flags:{reported:false}},
      scene:[{text:voice.again,choices:[
        ...requestChoices(who,voice,requests,false),
        {key:'stop',label:'もう頼みません。すみませんでした',effects:[{type:'relented'}],scene:voice.relent}
      ]}]
    };
  }
  function events({troubles,requests,voices}){
    return Object.entries(voices).flatMap(([who,voice])=>[
      ...troubles.filter(t=>t.lines[who]).map(t=>troubleEvent(who,voice,t,requests)),
      requestEvent(who,voice,requests)
    ]);
  }
  return {needs,events};
})();
