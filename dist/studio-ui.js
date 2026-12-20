'use strict';

function drawStudio(done,booking){
  const ctx=$('#studio-view').getContext('2d');
  const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const wood='#764435', ink='#382933', trim='#ba7650', gold='#ffdda5';
  const clean=done.includes('clean'), fixed=done.includes('repair');
  const panel=(x,y,w,h,fill,border=ink)=>{
    box(x,y,w,h,border);
    box(x+2,y+2,w-4,h-4,fill);
  };
  const pot=(x,y)=>{
    box(x,y,12,10,wood);box(x-1,y,14,3,trim);
    for(const [dx,dy] of [[0,-9],[6,-19],[10,-13],[-4,-15],[3,-6]]){
      box(x+dx,y+dy,5,-dy,'#365047');
      box(x+dx-2,y+dy,8,5,'#60805a');
      box(x+dx-2,y+dy,6,2,'#acc172');
    }
  };
  box(0,0,320,128,fixed?'#dfab86':'#9d7971');
  for(let x=0;x<320;x+=8)box(x,0,1,72,'#60364220');
  box(0,63,320,9,wood);box(0,63,320,2,trim);
  for(let y=72;y<128;y+=8){
    box(0,y,320,8,wood);
    for(let x=-(y%24)*3;x<320;x+=63){
      box(x,y,62,7,clean?'#ad6850':'#745152');
      box(x,y,62,1,clean?'#ce8760':'#916969');
      box(x+7,y+4,23,1,'#633c392d');
    }
  }
  // Window and the canal beyond it.
  panel(65,6,105,52,'#8aafbb');
  box(68,27,99,26,'#ffcca0');
  for(let i=0;i<13;i++){
    const x=68+i*7,h=7+(i*17)%13;
    box(x,44-h,8,h,'#75617a');box(x+2,46-h,2,2,gold);
  }
  box(68,44,99,10,'#748da1');
  box(75,46,22,1,gold);box(101,50,32,1,gold);
  box(115,6,4,51,wood);box(65,27,105,3,wood);
  box(61,56,113,4,wood);box(61,56,113,1,gold);
  for(const x of [58,156]){
    box(x,4,19,51,'#77404b');
    for(let k=0;k<3;k++)box(x+2+k*6,4,3,49,'#aa5560');
    box(x-1,38,21,3,gold);
  }
  if(fixed){
    for(let i=0;i<56;i++){
      const x=75+Math.floor(i*.9);
      box(x,72+i,38,1,'#ffe49e40');box(x+42,72+i,36,1,'#ffe49e40');
    }
    pot(42,71);
    panel(187,20,29,24,'#ffc388',wood);
    box(190,34,23,7,'#97655f');box(199,25,6,6,'#ffedb6');
  }else{
    for(let i=0;i<20;i++)box(140+Math.floor(i/5)*3,17+i,2,2,ink);
    for(let i=0;i<11;i++)box(148-i,34+i,2,2,ink);
    box(190,17,29,9,'#76545b');box(199,25,16,6,'#76545b');
    box(203,30,3,11,'#76545b');
  }
  // Slatted cupboard and stacked packing boxes.
  panel(6,13,29,59,wood);panel(10,16,21,54,trim,wood);
  box(14,19,2,46,'#d39567');box(25,39,3,3,gold);
  if(!clean){
    for(const [x,y] of [[173,55],[210,55],[193,31],[75,84],[110,84],[81,60],[255,76]]){
      panel(x,y,37,27,'#bb8058',wood);
      box(x+14,y+1,6,12,'#edba7f');box(x+25,y+16,8,5,gold);
    }
  }
  if(done.includes('piano')){
    box(227,80,80,9,'#45263466');panel(232,24,69,54,'#503341');
    box(233,26,67,2,trim);panel(230,47,73,16,wood);
    box(233,50,67,9,'#ffeac7');
    for(let i=0;i<16;i++){
      box(236+i*4,50,1,9,wood);
      if(![2,6].includes(i%7))box(235+i*4,50,2,5,ink);
    }
    box(233,61,5,23,ink);box(296,61,5,23,ink);
    box(255,36,23,10,gold);box(266,36,1,10,trim);
    panel(247,77,39,10,'#965369');box(249,87,4,7,ink);box(280,87,4,7,ink);
    pot(285,14);
  }
  if(done.includes('table')){
    box(77,105,111,8,'#45263455');
    for(const x of [99,146])panel(x,62,20,29,trim);
    for(const x of [85,177])box(x,86,5,23,wood);
    panel(80,77,108,21,trim,wood);box(82,79,104,2,gold);
    for(const x of [100,148]){
      panel(x,95,20,16,'#648076',wood);box(x,110,3,5,wood);box(x+17,110,3,5,wood);
    }
    if(booking==='books'){
      for(let i=0;i<5;i++)panel(90+i*15,82+(i%2)*3,13,9,[gold,'#f79d78','#8da395'][i%3],wood);
    }
  }
  if(booking==='photo'){
    for(let i=0;i<23;i++){
      box(53-Math.floor(i/2),75+i,2,1,ink);box(53+Math.floor(i/2),75+i,2,1,ink);
    }
    panel(43,64,21,14,'#665465');box(52,67,7,7,ink);box(53,68,3,3,'#b9dfdb');
  }
  if(booking==='music'){
    ctx.fillStyle=ink;ctx.font='bold 15px serif';ctx.fillText('♫',220,18);
  }
}

const studioDialog=$('#studio');
$('#manage').onclick=()=>showStudio();
$('#studio-close').onclick=()=>studioDialog.close();

function showStudio(message=''){
  if(!apartment||room!=='hall'||trial)return;
  clear();
  const state=game.studio??Studio.empty();
  const b=state.booking;
  const repaired=state.done.includes('repair');
  const actions=$('#studio-actions');
  const cash=World.balance(game,rentTotal);
  const dateFor=day=>World.calendar({day}).label;
  $('#studio-stats').textContent=dateTime()+'　'+money(cash)+'　体力 '+game.energy;
  $('#studio-count').textContent='貸出実績 '+state.count+'件';
  drawStudio(state.done,b&&game.day>=b.start&&!Studio.due(game)?b.id:null);
  actions.replaceChildren();

  function option(id,name,detail,info){
    const reason=Studio.reason(game,rentTotal,id);
    const row=document.createElement('button');
    const title=document.createElement('strong'), subtitle=document.createElement('small');
    title.textContent=name;
    subtitle.textContent=[detail,reason].filter(Boolean).join(' ・ ');
    row.append(title,subtitle);
    row.disabled=!!reason||stale;
    row.onclick=()=>{
      if(info){
        const back=document.createElement('button');
        back.textContent='選び直す';
        back.onclick=()=>showStudio();
        $('#studio-message').textContent=info;
        title.textContent=(Studio.offers[id]?'予約を受ける':'作業する')+'　'+name;
        actions.replaceChildren(row,back);
        row.onclick=()=>commit(id);
        back.focus();
      }else commit(id);
    };
    actions.append(row);
  }
  function commit(id){
    if(stale){
      showStudio('保存が停止しています。再読み込みしてください。');
      return;
    }
    const day=game.day;
    const receipt=b&&Studio.offers[b.id];
    if(!Studio.apply(game,rentTotal,id)){showStudio('条件が変わりました。');return;}
    const result=id==='collect'?'利用料 ＋'+money(receipt.pay)+'。'+receipt.thanks:
      Studio.projects[id]?'作業完了。'+(Studio.projects[id].cost?'改装費 −'+money(Studio.projects[id].cost)+'。':''):
      Studio.offers[id].name+'の予約を受けました。';
    finishAction(day,result);
    showStudio(result);
  }

  let status,guide;
  if(b){
    const offer=Studio.offers[b.id],end=b.start+offer.days;
    status=Studio.due(game)?'精算待ち':game.day<b.start?'予約済み':'貸し出し中';
    guide=offer.name+' ・ '+dateFor(b.start)+'から'+offer.days+'日間。'+dateFor(end)+'の朝から精算できます。';
    option('collect','利用料を受け取る　＋'+money(offer.pay),offer.name);
  }else{
    status=repaired?'予約受付中':state.done.includes('clean')?'修繕待ち':'空室';
    const start=Studio.startDay(game);
    guide=repaired?'午前中の予約は本日から、午後の予約は明日から貸し出します。':'日当たりのいい空き部屋を直して、商店街の人に貸そう。';
    for(const [id,offer] of Object.entries(Studio.offers)){
      if(!state.done.includes(offer.needs))continue;
      option(id,offer.name+'　＋'+money(offer.pay),offer.days+'日間 ・ '+dateFor(start+offer.days)+'に精算',offer.letter);
    }
    for(const [id,item] of Object.entries(Studio.projects)){
      if(state.done.includes(id)||!item.needs.every(k=>state.done.includes(k)))continue;
      option(id,item.name+'　'+(item.cost?money(item.cost):'無料'),
        item.minutes+'分 ・ 体力 −'+item.energy,item.note);
    }
  }
  $('#studio-state').textContent=status;
  if(stale)message='保存が停止しています。再読み込みしてください。';
  $('#studio-message').textContent=(message?message+'\n':'')+guide;
  const ledger=$('#studio-ledger');
  ledger.replaceChildren();
  for(const [name,amount] of [['利用料',state.income],['改装費',state.spent],['累計収支',state.income-state.spent]]){
    const cell=document.createElement('div'),sum=document.createElement('strong');
    sum.textContent=money(amount);cell.append(name,sum);ledger.append(cell);
  }
  if(!studioDialog.open)studioDialog.showModal();
  $('#studio-close').focus();
}
