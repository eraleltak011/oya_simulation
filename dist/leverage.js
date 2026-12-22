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
  // The face each kind of line is spoken with, unless the line names its own.
  const faces={open:'worried',cover:'flustered',lend:'neutral',leave:'neutral',ask:'worried',again:'worried',
    offer:'neutral',accept:'bashful',decline:'neutral',
    low:'neutral',mid:'bashful',high:'bashful',refuse:'cold',relent:'neutral'};
  // Gives every resident line a face. With an outfit, she is seen wearing it on the last line.
  function posed(lines,face,outfit){
    const last=lines.findLastIndex(b=>!Array.isArray(b));
    return lines.map((b,i)=>Array.isArray(b)?b:{face,...(typeof b==='string'?{text:b}:b),...(outfit&&i===last?{outfit}:null)});
  }

  // Each request appears once she is within one step of agreeing. Asked too early she refuses.
  function requestChoices(who,voice,requests,desperate){
    return requests.flatMap(r=>{
      const agree=needs(r.shame,desperate), shown=Math.max(0,agree-step);
      const yes={key:r.id,label:r.label,when:{obedience:agree},scene:posed(voice.comply[tier(r.shame)],faces[tier(r.shame)],r.outfit),
        effects:[{type:'pressured',shame:r.shame},{type:'fact',kind:'request',id:who+'_did_'+r.id}]};
      const no={key:r.id+'_refused',label:r.label,when:{obedience:{min:shown,max:agree-1}},
        scene:posed(voice.refuse,faces.refuse),effects:[{type:'overreach'}]};
      return agree?[yes,no]:[yes];
    });
  }
  // Her own way out, once she has him following her lead: she names the price and he pays.
  // Accepting is a promise to come to her that night; the scene itself is <who>_her_price.
  function offerChoice(who,lines,amount){
    if(!lines.offer)return [];
    return [{key:'hear',label:'（何か言いたげな彼女を待つ）',when:{sway:10},scene:[
      ...posed(lines.offer.open.slice(0,-1),faces.offer),
      {...(typeof lines.offer.open.at(-1)==='string'?{text:lines.offer.open.at(-1)}:lines.offer.open.at(-1)),face:faces.offer,choices:[
        {key:'accept',label:'……わかりました。出します',cost:amount,
          effects:[{type:'led'},{type:'promise',id:who+'_her_price',in:0,by:'her',what:lines.offer.what}],
          scene:posed(lines.offer.accept,faces.accept)},
        {key:'decline',label:'それは、受けられません',effects:[{type:'resisted'}],scene:posed(lines.offer.decline,faces.decline)}
      ]}
    ]}];
  }
  // A money trouble: pay for her, lend, leave it to her, ask for something in return,
  // or let her make an offer of her own.
  function troubleEvent(who,voice,trouble,requests){
    const id=who+'_'+trouble.id, lines=trouble.lines[who];
    const amount=typeof trouble.amount==='number'?trouble.amount:trouble.amount[who];
    const leave=trouble.leave??{label:'自分で払ってもらう',effects:[{type:'insisted'}]};
    return {
      id,title:trouble.title,cast:[who],priority:5,repeatable:true,cooldown:trouble.cooldown??30,
      conditions:{...trouble.conditions,...(trouble.inRoom?{location:voice.room}:null),flags:{reported:false}},
      scene:[...posed(lines.open.slice(0,-1),faces.open),{...(typeof lines.open.at(-1)==='string'?{text:lines.open.at(-1)}:lines.open.at(-1)),face:faces.open,choices:[
        {key:'cover',label:'立て替える（返さなくていい）',cost:amount,effects:[{type:'covered'}],scene:posed(lines.cover,faces.cover)},
        {key:'lend',label:'貸す（毎月返してもらう）',cost:amount,effects:[{type:'lend',amount}],scene:posed(lines.lend,faces.lend)},
        {key:'leave',label:leave.label,effects:leave.effects,scene:posed(lines.leave,faces.leave)},
        {key:'ask',label:'代わりに、頼みたいことがある',scene:[{id:id+'_request',text:voice.ask,face:faces.ask,choices:[
          ...requestChoices(who,voice,requests,true),
          {key:'never_mind',label:'……やっぱり、なんでもない',effects:leave.effects,scene:posed(lines.leave,faces.leave)}
        ]}]},
        ...offerChoice(who,lines,amount)
      ]}]
    };
  }
  // Once she has given in before, the landlord can ask again without a reason.
  function requestEvent(who,voice,requests){
    return {
      id:who+'_request',title:'頼みごと',cast:[who],repeatable:true,cooldown:7,
      conditions:{trigger:'talk',location:voice.room,obedience:3,risk:'none',flags:{reported:false}},
      scene:[{...(typeof voice.again==='string'?{text:voice.again}:voice.again),face:faces.again,choices:[
        ...requestChoices(who,voice,requests,false),
        {key:'stop',label:'もう頼みません。すみませんでした',effects:[{type:'relented'}],scene:posed(voice.relent,faces.relent)}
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
