'use strict';

if(apartment){
  const phone=$('#phone'), home=$('#phone-home'), chat=$('#phone-chat');
  const title=$('#phone-title'), back=$('#phone-back'), close=$('#phone-close');
  const replies=$('#phone-replies'), log=$('#phone-log');
  const name=id=>RentLedger.rooms[residents[id].number].name;
  const dayOf=at=>Math.floor(at/1440);
  // Times are shown as the period of the day they fall in.
  const clock=at=>World.slot({minute:at%1440}).name;
  const label=at=>dayOf(at)===game.day?'今日':dayOf(at)===game.day+1?'明日':World.calendar({day:dayOf(at)}).label;

  function node(tag,style,text){
    const el=document.createElement(tag);
    el.className=style;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  function avatar(id){
    const img=node('img','phone-face');
    img.src=residents[id].portrait;
    img.alt='';
    return img;
  }
  function showHome(){
    chat.hidden=true;
    home.hidden=false;
    back.hidden=true;
    title.textContent='大家のスマホ';
    $('#phone-clock').textContent=World.slot(game).name;
    $('#phone-day').textContent=World.calendar(game).label;
    $('[data-app="map"]').disabled=!images.street;
    const list=$('#phone-contacts');
    list.replaceChildren();
    for(const id of Phone.ids){
      const t=game.phone[id], last=t.log.at(-1), unseen=Phone.unread(t);
      const row=node('button','phone-contact');
      row.dataset.contact=id;
      row.append(avatar(id),node('strong','',name(id)+'　'+residents[id].number+'号室'));
      const summary=t.plan&&!unseen?label(t.plan.start)+' '+clock(t.plan.start)+' '+Phone.contacts[id].place:
        t.pending?'返信待ち ・ '+last.text:(last.mine?'自分：':'')+last.text;
      row.append(node('time','',dayOf(last.at)===game.day?clock(last.at):label(last.at)),
        node('span',t.plan?'phone-plan':'',summary));
      if(unseen)row.append(node('b','phone-count',unseen));
      row.onclick=()=>openChat(id);
      list.append(row);
    }
    phone.scrollTop=0;
  }
  $('#phone-open').onclick=()=>{
    if(trial||modalOpen())return;
    clear();
    showHome();
    phone.showModal();
  };
  close.onclick=()=>phone.close();
  back.onclick=showHome;
  for(const button of phone.querySelectorAll('[data-app]')){
    button.onclick=()=>{
      phone.close();
      const app=button.dataset.app;
      if(app==='rent')openRent(null,$('#phone-open'));
      else $(app==='map'?'#atlas':'#'+app).click();
    };
  }
  function choice(text,action,style=''){
    const b=node('button',style,text);
    b.onclick=action;
    replies.append(b);
    return b;
  }
  function waitUntil(at){
    // The phone is modal. Advance through the same sleep, rent and save hooks as the agenda.
    if(dayOf(at)>game.day)advanceTime(1440-game.minute);
    if(at>Phone.now(game))advanceTime(at-Phone.now(game));
  }
  function confirmWait(id,at,action){
    if(at<=Phone.now(game)){action();return;}
    replies.replaceChildren();
    const warnings=Phone.ids.filter(key=>game.phone[key].plan?.end<=at)
      .map(key=>name(key)+'との待ち合わせに間に合いません。');
    const text=(dayOf(at)>game.day?'今夜は帰宅して眠ります。':'')+label(at)+' '+clock(at)+'まで時間を進めますか？';
    replies.append(node('p','phone-help',[text,...warnings].join(' ')));
    choice('戻る',()=>openChat(id)).focus();
    choice('時間を進める',()=>{waitUntil(at);action();},'phone-primary');
  }
  function openChat(id){
    const t=game.phone[id], c=Phone.contacts[id];
    if(Phone.unread(t)){
      Phone.read(game,id);
      refreshPhoneBadge();
      saveWorld();
    }
    home.hidden=true;
    chat.hidden=false;
    back.hidden=false;
    title.replaceChildren(avatar(id),node('span','',name(id)),node('small','',schedule[id].label+' ・ '+World.slot(game).name));
    log.replaceChildren();
    let day=-1;
    for(const m of t.log){
      if(day!==dayOf(m.at)){
        day=dayOf(m.at);
        log.append(node('div','phone-date',World.calendar({day}).label));
      }
      const line=node('div',m.mine?'phone-line mine':'phone-line');
      line.append(node('span','',m.text),node('time','',clock(m.at)));
      log.append(line);
    }
    replies.replaceChildren();
    if(t.plan){
      const {start,end}=t.plan;
      const where=label(start)+' '+clock(start)+'　'+c.place;
      replies.append(node('p','phone-plan',where));
      const meet=choice(Phone.here(game,id)?'待ち合わせに行く':'約束の時間まで待って会う',()=>{
        confirmWait(id,start,()=>{
          if(!Phone.here(game,id)||!images.street){openChat(id);return;}
          phone.close();
          // In the second town the appointment is at her waiting point; he arrives a step to the side.
          const at=Street.meet?.[id];
          goTo('street',at?[at[0]+(id==='tamaki'?70:-60),at[1]]:c.destination,id==='tamaki'?'left':'right');
          tickLife(0);
          talkResident(id,false);
        });
      },'phone-primary');
      meet.disabled=!images.street;
    }
    if(t.pending){
      const at=t.pending.at;
      replies.append(node('p','phone-help','返信待ち。時間帯が進むと届きます。'));
      choice(label(at)+' '+clock(at)+'まで返信を待つ',()=>confirmWait(id,at,()=>openChat(id)));
    }else{
      const topics=Phone.choices(game,id);
      if(topics.length)replies.append(node('small','phone-caption','送るメッセージを選択'));
      if(topics.includes('first')&&t.log.at(-1).text!==c.morning){
        replies.append(node('small','phone-caption','朝の質問「'+c.morning+'」'));
      }
      for(const topic of topics){
        const b=choice(Phone.prompt(id,topic),()=>{
          if(!Phone.send(game,id,topic))return;
          Phone.read(game,id);
          refreshPhoneBadge();
          saveWorld();
          openChat(id);
        });
        b.dataset.topic=topic;
      }
      if(!topics.length&&!t.plan)replies.append(node('p','phone-help','また明日、連絡してみよう。'));
    }
    phone.scrollTop=0;
    replies.scrollTop=0;
    log.scrollTop=log.scrollHeight;
  }
}
