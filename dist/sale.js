'use strict';
// What the tug-of-war is for (docs/duel-trial.md): the loan is repaid week by week, a buyer
// is waiting, and the rights the landlord hands over cost him money. Three unpaid weeks and
// the building is sold; other ends come from clearing the loan or giving the last right away.
// Rules only. State: game.sale = {week, base, strikes, spent, income, ending}.
const Sale=(()=>{
  const weekly=25000, limit=3, loan=3000000;
  // What a resident keeps back each week, by how many rights she holds: deferral, a lower
  // rent, the spare key (no money, but see duel.js), the books, the say over the sale.
  const cost=[0,3000,7000,7000,12000,12000];
  const bonus=2000; // what each step of obedience brings in a week
  const repaid=s=>loan-s.debt;
  const weekOf=s=>Math.floor(s.day/7);
  const blank=s=>({week:weekOf(s),base:repaid(s),strikes:0,spent:0,income:0,ending:null});
  const of=s=>s.sale??=blank(s);
  const view=s=>s.sale??blank(s);
  const people=s=>Object.entries(s.duel?.people??{});
  // Where this week stands. The day of reckoning is Monday morning.
  function status(s){
    const v=view(s), paid=Math.max(0,repaid(s)-v.base);
    return {due:weekly,paid,left:s.debt?Math.max(0,Math.min(weekly,s.debt)-paid):0,days:7-s.day%7,strikes:v.strikes,limit};
  }
  // Closes every week that has ended. Returns what happened, for the morning notice.
  function settle(s,names={}){
    const v=of(s), told=[];
    while(v.week<weekOf(s)){
      const paid=repaid(s)-v.base, due=Math.min(weekly,s.debt+paid);
      if(due>0){
        if(paid<due){v.strikes++;told.push({type:'strike',strikes:v.strikes,limit,short:due-paid});}
        else told.push({type:'met',paid});
      }
      for(const [who,p] of people(s)){
        const kept=cost[Math.min(p.rights,cost.length-1)], extra=bonus*p.obey;
        if(kept){v.spent+=kept;told.push({type:'kept',who,name:names[who]??who,amount:kept});}
        if(extra){v.income+=extra;told.push({type:'extra',who,name:names[who]??who,amount:extra});}
      }
      v.base=repaid(s);
      v.week++;
    }
    return told;
  }
  const yen=n=>n.toLocaleString('ja-JP')+'円';
  function tell(told){
    return told.map(t=>t.type==='strike'?'今週の返済が'+yen(t.short)+'足りなかった。不動産屋の催促 '+t.strikes+'／'+t.limit+'。'
      :t.type==='met'?'今週の返済を済ませた。'
      :t.type==='kept'?t.name+'に渡した権利のぶん、'+yen(t.amount)+'が入らなかった。'
      :t.name+'が'+yen(t.amount)+'多く納めた。').join(' ');
  }
  const line=s=>{
    const t=status(s);
    return s.debt?'次の返済日（月曜の朝）まで あと'+t.days+'日\n今週の返済 '+yen(t.paid)+'／'+yen(Math.min(weekly,s.debt+t.paid))+
      '　催促 '+t.strikes+'／'+t.limit+'\n催促が'+t.limit+'回になると、アパートは売却されます。':'借金は完済しました。';
  };
  // The end that has been reached, once. Earlier ends take precedence in this order.
  function ending(s,names={}){
    const v=view(s);
    if(v.ending)return null;
    const all=people(s), name=who=>names[who]??who;
    const top=(key)=>all.reduce((best,[who,p])=>!best||p[key]>best[1][key]?[who,p]:best,null);
    if(v.strikes>=limit)return {kind:'sold',title:'売却',text:
      '三度目の催促のあと、判を押した。買い手は来月には取り壊しを始めるという。\n\n'+
      '二人は何も責めなかった。廊下の鉢植えだけが、引っ越しの朝まで水をもらっていた。'};
    const holder=all.find(([,p])=>p.rights>=cost.length-1);
    if(holder)return {kind:'hers',who:holder[0],title:name(holder[0])+'のアパート',text:
      '売るかどうかを決めるのは、もう大家ではない。'+name(holder[0])+'は不動産屋の名刺を二つに折って、くずかごに落とした。\n\n'+
      '「売らないわ。ここは私の場所だもの。……あなたごとね」\n\n建物は残った。大家の名前は、表札にだけ残っている。'};
    if(s.debt===0){
      const obey=top('obey'), pace=top('pace');
      if(obey&&pace&&obey[1].obey>=3&&pace[1].pace>=3)return {kind:'both',title:'貸し借り',text:
        '借金は消えた。売る理由も、もうない。\n\nそれでも夜になると、どちらかの部屋の灯りが遅くまでついている。'+
        '今夜はどちらが貸して、どちらが返すのか。それを決めるのが、この建物の新しい決まりごとになった。'};
      if(obey&&obey[1].obey>=3)return {kind:'his',who:obey[0],title:'大家の建物',text:
        '借金は消えた。不動産屋は、もう電話をかけてこない。\n\n'+name(obey[0])+'は家賃の封筒を両手で差し出して、言われる前に頭を下げた。'+
        '\n\nこの建物のことを決めるのは、最後まで大家だった。'};
      return {kind:'free',title:'夕方のアパート',text:
        '借金は消えた。不動産屋は、もう電話をかけてこない。\n\n廊下に西日が差して、201号室から紅茶の匂いがする。'+
        '明日も家賃を集めて、電球を替えて、誰かの話を聞く。大家の暮らしは続く。'};
    }
    return null;
  }
  // Marks an end as shown. A sale that was survived starts the count again.
  function close(s,kind){const v=of(s);v.ending=kind;if(kind==='sold')v.strikes=0;}
  return {weekly,limit,cost,bonus,of,view,status,settle,tell,line,ending,close};
})();
