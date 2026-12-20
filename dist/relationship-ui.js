'use strict';
// Connects the talk dialog to Events. The rules live in relationships.js and events.js.
const talkChoices=$('#talk-choices');
// Returns a conversation for the event that applies now, or null to use the usual lines.
function eventTalk(trigger,who,location,now=game){
  if(!apartment||trial)return null;
  const unit=residents[who].number, period=World.calendar(now).period;
  let rent='unavailable';
  try{rent=RentLedger.read(ledgerStorage(),period,unit).state;}catch{}
  const ctx={day:now.day,minute:now.minute,trigger,location,who,period,rent,money:World.balance(game,rentTotal)};
  const def=Events.pick(relationshipEvents,game,ctx);
  const event=def&&Events.begin(def,game,ctx);
  return event?{who:event.cast[0],kind:'event',index:0,event}:null;
}
// Shows the choices of the current line. Returns true while an answer is needed.
function showChoices(event){
  const choices=event?Events.pending(event):null;
  talkChoices.hidden=!choices;
  talkChoices.replaceChildren(...(choices??[]).map((choice,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=choice.label+(choice.cost?'　−'+money(choice.cost):'');
    button.disabled=!Events.affordable(event,choice);
    if(button.disabled)button.title='所持金が足りません';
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
  const reactions=Events.finish(conversation.event,conversation.state??game);
  if(reactions)reportEvent(reactions);
}
