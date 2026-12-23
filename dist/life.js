'use strict';
const actors={tamaki,ritsu};
const lifeDialog=$('#life-dialog');
const game=World.initial();
game.relations=Relationships.initial(World.people);
const money=n=>yen.format(n)+'円';
const dateTime=()=>World.calendar(game).label+' '+World.slot(game).name;
const schedule={};
const streets={};
let rentTotal=0, fraction=0, stale=false, lastSave=null;
const present=id=>apartment?schedule[id].room===room:id==='ritsu'&&room==='ritsu';

function warn(message){
  $('#save-warning').textContent=message;
  $('#save-warning').hidden=false;
}
function loadWorld(){
  try{
    lastSave=localStorage.getItem(World.key);
    if(lastSave===null)return;
    const saved=JSON.parse(lastSave);
    if(!World.valid(saved))throw Error();
    Object.assign(game,saved);
    // Saves from before relationships existed get a fresh record starting today.
    game.relations=Relationships.load(saved.relations,World.people,game.day);
    Relationships.daily(game);
  }catch{
    stale=true;
    warn('セーブを読み込めません。元のデータを残し、保存せずに遊びます。');
  }
}
function saveWorld(){
  if(stale)return;
  try{
    if(localStorage.getItem(World.key)!==lastSave){
      stale=true;
      warn('別のタブで進みました。このタブは保存を停止しました。再読み込みしてください。');
      return;
    }
    const json=JSON.stringify(game);
    localStorage.setItem(World.key,json);
    lastSave=json;
    $('#save-warning').hidden=true;
  }catch{warn('自動保存できません。ブラウザの保存設定・空き容量を確認してください。');}
}
function renderStats(){
  $('#time').textContent=dateTime();
  $('#wallet').textContent=money(World.balance(game,rentTotal));
  $('#energy').value=game.energy;
  $('#power').textContent=game.energy;
  $('#reason').value=$('#reason-value').textContent=Duel.reason(game);
  $('#manage').classList.toggle('settle',Studio.due(game));
  $('#manage').textContent=Studio.due(game)?'101 精算':'大家の仕事';
}
// Receipts remain the single source of rent income, including pre-update saves.
function syncRent(){
  rentTotal=0;
  const storage=ledgerStorage();
  for(let m=1;m<=rentPeriod;m++)rentTotal+=RentLedger.month(storage,m).total;
  renderStats();
}
function refreshPhoneBadge(){
  const count=Phone.ids.reduce((n,id)=>n+Phone.unread(game.phone[id]),0);
  const badge=$('#phone-badge');
  badge.hidden=count===0;
  badge.textContent=count;
  $('#phone-open').setAttribute('aria-label',count?'スマホ 未読'+count+'件':'スマホ');
}
function syncWorld(){
  Phone.sync(game);
  refreshPhoneBadge();
  const month=World.calendar(game).period;
  if(month!==rentPeriod){rentPeriod=month;syncRent();}
  const light=World.light(game.minute);
  if(images.river)images.street=(streets[light]??=Street.bake(images.river,light))??images.river;
  $('#travel').disabled=!images.street;
  const moved=[];
  for(const id of World.people){
    const before=schedule[id]?.room, home=residents[id].room;
    const stop=schedule[id]=World.here(game,id);
    if(before!==undefined&&(before===home)!==(stop.room===home))moved.push(id);
    if((room===home||(id==='tamaki'&&room==='entry'))&&stop.room!==home){
      goTo('hall',residents[id].hall,'down');
      $('#notice').textContent=stop.label==='就寝中'?'そろそろ寝る時間だ。部屋を出た。':'出かける時間だ。廊下に出て見送ろう。';
    }
  }
  // As a period begins, whoever is leaving or coming home walks through the hall once.
  // Until she is through, the schedule shows her in the hall, so she can be greeted there.
  if(room==='hall')for(const id of moved){
    const [,,label,from,to]=World.route(game,id)[schedule[id].room===residents[id].room?5:1];
    schedule[id]={room:'hall',label,from,to,walkStart:game.minute,next:schedule[id].next,returning:false,passing:true};
    fraction=0;
  }
  renderStats();
}
function advanceTime(minutes,notice=''){
  const day=game.day;
  World.advance(game,minutes);
  finishAction(day,notice);
}
// Spends the current period: on to the next one, or to the next morning after the night.
function passTime(notice=''){
  const day=game.day;
  World.pass(game);
  finishAction(day,notice);
}
function finishAction(day,notice){
  // Time has moved, so a period owed for an earlier talk is settled with it, not charged again.
  if(typeof markTalk==='function')markTalk();
  const month=rentPeriod;
  fraction=0;
  if(game.day!==day){
    goTo('hall');
    notice+=' 朝になった。体力が回復した。';
    if(Studio.due(game))notice+=' 101号室の利用料を受け取れます。';
    if(World.calendar(game).period!==month)notice+=' 新しい月の家賃を集めよう。';
    const overnight=Relationships.daily(game);
    if(overnight.some(r=>r.type==='promise_broken'))notice+=' 昨日の約束を守れなかった。';
    if(typeof saleDay==='function')notice+=saleDay();
    for(const r of overnight)if(r.type==='repaid')notice+=' '+RentLedger.rooms[residents[r.who].number].name+'から'+money(r.amount)+'の返済があった。';
  }
  if(notice)$('#notice').textContent=notice;
  syncWorld();
  if(typeof markTalk==='function')markTalk();
  saveWorld();
  if(typeof checkEnding==='function')checkEnding();
}
function tickLife(dt){
  if(trial||modalOpen()||document.hidden||!images[room])return;
  // The clock no longer runs by itself: time moves only when the landlord spends a period.
  // `fraction` now only drives the short walk through the hall, ten units in about five seconds.
  const walking=World.people.filter(id=>schedule[id].passing);
  if(walking.length){
    fraction+=dt*2;
    if(fraction>=10){
      fraction=0;
      for(const id of walking)schedule[id]=World.here(game,id);
    }
  }
  for(const id of World.people){
    const {from,to,walkStart}=schedule[id];
    if(!present(id)||(!from&&room!=='street'))continue;
    const t=clamp((game.minute+fraction-walkStart)/10,0,1);
    const actor=actors[id];
    actor.moving=t>0&&t<1;
    if(room==='street'){
      Object.assign(actor,Street.position(id,schedule[id].returning,t));
      actor.phase=t*40;
    }else{
      actor.x=from[0]+(to[0]-from[0])*t;
      actor.y=from[1]+(to[1]-from[1])*t;
      actor.dir=to[0]>from[0]?'right':'left';
      actor.phase=Math.abs(actor.x-from[0])/9;
    }
    if(!actor.moving)actor.dir='down';
  }
}
function openMenu(title,details,options){
  clear();
  $('#town-map').hidden=true;
  $('#life-date').textContent=dateTime()+' ・ '+money(World.balance(game,rentTotal));
  $('#life-title').textContent=title;
  $('#details').textContent=details;
  $('#options').replaceChildren(...options.map(([label,action,disabled])=>{
    const b=document.createElement('button');
    b.textContent=label;
    b.disabled=!!disabled;
    b.onclick=()=>{lifeDialog.close();action();};
    return b;
  }));
  lifeDialog.showModal();
}
$('#life-close').onclick=()=>lifeDialog.close();
$('#travel').onclick=()=>{
  if(trial)return;
  if(room==='street')goTo('hall',hallKit?hallArrival:undefined,'up');else goTo('street');
};
$('#atlas').onclick=()=>{
  openMenu(Street.title,'行き先を選ぶと移動します。',Street.places.map(([name,x,y])=>[name,()=>goTo('street',[x,y],'up')]));
  $('#town-map').src=Street.image;
  $('#town-map').alt=Street.alt;
  $('#town-map').hidden=false;
};
$('#agenda').onclick=()=>{
  const lines=World.people.map(id=>{
    return RentLedger.rooms[residents[id].number].name+'　いま：'+schedule[id].label+'　親しさ '+game.bonds[id].points+
      '\n'+World.dayPlan(game,id).map(x=>x.slot.name+' '+x.label).join('　');
  });
  const next=World.nextSlot(game);
  for(const promise of Relationships.promises(game))
    lines.push('約束　'+World.calendar({day:promise.due}).label+'\n'+promise.what);
  lines.push(Sale.line(game));
  openMenu('今日の予定',lines.join('\n\n')+
    '\n\n一日は朝・昼・夕方・夜の4つ。歩くだけでは進まず、じっくり話す・働く・休むと次の時間帯になります。夜のあとは翌朝です。',[
    [next?next.name+'まで待つ':'今日はもう夜',()=>passTime(),!next],
    ['帰宅して翌朝まで眠る',()=>{if(!leaveTalk())advanceTime(1440-game.minute);}]
  ]);
};
$('#shift').onclick=()=>showJob(World.jobs[$('#shift').dataset.job]);
function showJob(job){
  const reason=World.unavailable(game,job);
  openMenu(job.name+'のバイト','受付 '+World.slots.filter(x=>job.slots.includes(x.id)).map(x=>x.name).join('・')+
    '\n時間帯を1つ使う ・ 体力 −'+job.cost+' ・ 日給 '+money(job.pay),[
    [reason||World.slot(game).name+'のあいだ働く',()=>{
      const day=game.day, who=World.customer(game,job);
      // The visit belongs to the day and time the shift began, even if it ends after midnight.
      const began={day,minute:game.minute};
      if(!World.work(game,job))return;
      if(who)Relationships.happen(game,{type:'served',who},began);
      finishAction(day,job.name+'で働いた。＋'+money(job.pay));
      if(who){
        const place=Object.keys(World.jobs).find(id=>World.jobs[id]===job);
        conversation=eventTalk('shift',who,place,began)??{who,kind:'shift',index:0};
        freeTalk=true; // the shift itself already used the period
        updateTalk();
        call202.showModal();
      }
    },reason]
  ]);
}
$('#bank').onclick=()=>{
  const max=Math.min(World.balance(game,rentTotal),game.debt);
  const amounts=[...new Set([10000,Sale.status(game).left,World.due(game),max])].filter(n=>n>0&&n<=max).sort((a,b)=>a-b);
  openMenu('借金残高 '+money(game.debt),game.debt?
    '今月の返済額 '+money(game.paid)+'\n月の目標まであと '+money(World.due(game))+
    '\n\n'+Sale.line(game):'完済しました！ これからも大家の暮らしは続きます。',
    amounts.map(n=>[money(n)+' 返済する',()=>{
      if(World.repay(game,rentTotal,n)){
        saveWorld();renderStats();
        $('#notice').textContent=game.debt?money(n)+'返済した。残り '+money(game.debt):'借金を完済した！';
      }
    }]));
};
if(apartment){
  loadWorld();
  if(!Phone.valid(game.phone))game.phone=Phone.initial(game);
  for(const id of Object.keys(Street.rooms??{}))requestImage(id);
  requestImage('river').then(image=>{if(image)syncWorld();else warn('街の画像を読み込めません。再読み込みしてください。');});
  rentPeriod=World.calendar(game).period;
  syncRent();
  syncWorld();
  $('#life').hidden=false;
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key.startsWith(RentLedger.prefix)){
      if(lifeDialog.open)lifeDialog.close();
      syncRent();
    }
  });
}
