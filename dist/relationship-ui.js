'use strict';
// Connects the talk dialog to Events. The rules live in relationships.js and events.js.
const talkChoices=$('#talk-choices');
// Returns a conversation for the event that applies now, or null to use the usual lines.
function eventTalk(trigger,who,location,now=game){
  if(!apartment||trial)return null;
  const unit=residents[who].number, period=World.calendar(now).period;
  let rent='unavailable';
  try{rent=RentLedger.read(ledgerStorage(),period,unit).state;}catch{}
  // Events see the clock time of the period, so their hours hold for all of it.
  const ctx={day:now.day,minute:World.slot(now).minute,trigger,location,who,period,rent,money:World.balance(game,rentTotal)};
  ctx.name=RentLedger.rooms[unit]?.name??who;
  // A story scene that happens once comes first; otherwise the tug-of-war, then the rest.
  const story=Events.pick(relationshipEvents,game,ctx);
  const def=story&&!story.repeatable?story:Duel.encounter(game,who,ctx,duelVoices)??story;
  const event=def&&Events.begin(def,game,ctx);
  return event?{who:event.cast[0],kind:'event',index:0,event}:null;
}
// A conversation that moved things along spends the period: one that raised closeness, or an
// event. Greetings, rent, small talk after the day's first chat, and the debug screen are free.
// The period ends when the landlord leaves the place, so he can stay in her company until then.
let freeTalk=false, talkMark='', owed=false;
const talkSignature=()=>JSON.stringify([World.people.map(id=>game.bonds[id].last),
  Object.entries(game.relations.seen).map(([id,e])=>id+':'+e.count)]);
// Called whenever time moves, so that what happened before does not count against the next talk.
function markTalk(){talkMark=talkSignature();owed=false;}
// Called on the way out of a room or map.
function settleTalk(){
  if(!owed)return;
  owed=false;
  passTime();
}
call202.addEventListener('close',()=>{
  if(!apartment||trial)return;
  const spent=!freeTalk&&talkSignature()!==talkMark;
  freeTalk=false;
  talkMark=talkSignature();
  if(!spent)return;
  owed=true;
  const next=World.nextSlot(game);
  $('#notice').textContent+='　ここを離れると'+(next?next.name:'翌朝')+'になります。';
});
markTalk();
call202.addEventListener('cancel',e=>{if(close202.hidden)e.preventDefault();});

// A drink at the pub counter: someone from the building may be there; otherwise he drinks alone.
function drink(){
  if(game.minute<1050){temporaryNotice('のれんはまだ出ていない。店は夕方から。');return;}
  for(const who of World.people){
    const talk=eventTalk('drink',who,room);
    if(!talk)continue;
    conversation=talk;
    updateTalk();
    call202.showModal();
    return;
  }
  Duel.rest(game,10);
  passTime('一人で一杯やった。少し気がほぐれた。');
}
// A resident who is at home may stop the landlord as he leaves for the night.
// Returns true when a scene started; the night then passes once the dialog closes.
function leaveTalk(){
  if(!apartment||trial||owed)return false;
  for(const who of World.people){
    if(schedule[who].room!==residents[who].room)continue;
    const talk=eventTalk('leave',who,room);
    if(!talk)continue;
    conversation=talk;
    updateTalk();
    freeTalk=true; // the night passes below, not through the usual spending of a period
    call202.addEventListener('close',()=>advanceTime(1440-game.minute),{once:true});
    call202.showModal();
    return true;
  }
  return false;
}
// The numbers of the tug-of-war, shown while such a scene plays.
function duelBar(){
  const bar=$('#duel-bar'), event=conversation?.event;
  bar.hidden=!event?.def.duel;
  // Such a scene cannot be walked out of halfway: slipping away is one of its choices.
  close202.hidden=!bar.hidden&&(event.index<event.beats.length-1||!!Events.pending(event));
  if(bar.hidden)return;
  const s=conversation.state??game, p=Duel.view(s,event.cast[0]);
  bar.textContent='理性 '+Duel.reason(s)+'　｜　余裕 '+p.poise+'　貸し '+p.credit+'　痴女 '+p.pace+'　服従 '+p.obey;
}
// Shows the choices of the current line. Returns true while an answer is needed.
function showChoices(event){
  const choices=event?Events.pending(event):null;
  talkChoices.hidden=!choices;
  talkChoices.replaceChildren(...(choices??[]).map((choice,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=choice.label+(choice.cost?'　−'+money(choice.cost):'');
    button.disabled=!Events.affordable(event,choice)||!!choice.locked;
    if(button.disabled)button.title=choice.locked?'今は選べません':'所持金が足りません';
    button.onclick=()=>chooseEvent(event,i);
    return button;
  }));
  return !!choices;
}
function reportEvent(reactions,choice){
  // The debug screen plays events on a copy of the game and only wants to hear the result.
  if(conversation.state){conversation.onResult?.(reactions,choice);return;}
  const name=id=>RentLedger.rooms[residents[id].number].name;
  const lines=reactions.filter(r=>r.type==='closer').map(r=>name(r.who)+'との親しさ ＋1');
  for(const r of reactions)if(r.type==='promise')lines.push('約束した。'+World.calendar({day:r.due}).label+' '+r.what);
  for(const r of reactions)if(r.type==='duel')lines.push(r.text);
  for(const r of reactions)if(r.type==='lent')lines.push(name(r.who)+'にお金を貸した。30日ごとに返してもらう。');
  saveWorld();
  renderStats();
  if(lines.length)$('#notice').textContent=lines.join('　');
}
function chooseEvent(event,i){
  if(conversation?.event!==event||!call202.open)return;
  const choice=Events.pending(event)?.[i];
  const reactions=Events.choose(event,conversation.state??game,i);
  if(!reactions)return;
  reportEvent(reactions,choice);
  if(Events.advance(event))conversation.index=event.index;
  updateTalk();
  (next202.hidden?talkChoices.querySelector('button:not(:disabled)')??close202:next202).focus();
}
function finishEvent(){
  if(conversation.event.def.free)freeTalk=true; // a passing greeting does not use up the period
  const reactions=Events.finish(conversation.event,conversation.state??game);
  if(reactions)reportEvent(reactions);
}

// Plays a resident's short movement in the talk frame. The sheet is cut into frames once;
// a newer line cancels whatever is still playing.
const actFrames=new Map();
let actTurn=0;
function actSheet(who,name){
  const file='actions/'+who+'/'+name+'.webp';
  if(!actFrames.has(file))actFrames.set(file,new Promise(done=>{
    const sheet=new Image(),count=residentActs[who][name].ms.length;
    sheet.onload=()=>{
      const w=sheet.naturalWidth/count,h=sheet.naturalHeight,cut=document.createElement('canvas');
      cut.width=w;cut.height=h;
      const g=cut.getContext('2d');
      done(Array.from({length:count},(_,i)=>{g.clearRect(0,0,w,h);g.drawImage(sheet,-i*w,0);return cut.toDataURL();}));
    };
    sheet.onerror=()=>done(null);
    sheet.src=file;
  }));
  return actFrames.get(file);
}
function showAct(event){
  const turn=++actTurn,act=event&&Events.act(event),spec=act&&residentActs[act.who]?.[act.name];
  if(!spec||(!act.fresh&&!spec.hold))return;
  actSheet(act.who,act.name).then(frames=>{
    if(!frames||turn!==actTurn)return;
    const idle=document.getElementById('talk-portrait').getAttribute('src');
    const show=src=>{const img=document.getElementById('talk-portrait');
      if(src.startsWith('data:'))img.dataset.act=act.name;else delete img.dataset.act;img.src=src;};
    if(!act.fresh){show(frames.at(-1));return;}
    const step=i=>{
      if(turn!==actTurn)return;
      if(i===frames.length){if(!spec.hold)show(idle);return;}
      show(frames[i]);setTimeout(step,spec.ms[i],i+1);
    };
    step(0);
  });
}
