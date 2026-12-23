'use strict';
// Trial of the tug-of-war between the landlord and a resident.
// She works on him to take his rights over the building (his reason wears down; at zero he
// gives in). Each time he gives in he gains a credit, and credits let him press her in turn
// (her poise wears down; at zero she yields). Either way the scene then fades out at a named
// cut, where scenes kept outside the repository can continue (docs/local-scenes.md).
const Duel=(()=>{
  const rights=['家賃の猶予','家賃の値下げ','合鍵','帳簿と管理','売却の決定'];
  const stages={attack:5,press:8};
  const night=1230, evening=1050;
  const clamp=n=>Math.max(0,Math.min(100,n));
  const blank=()=>({poise:100,credit:0,pace:0,obey:0,rights:0,seen:[],met:0,pressed:0});
  // His reason returns overnight; her poise more slowly.
  // What a night's rest gives back. With her spare key (the third right) he gets less of it.
  const gain=d=>Object.values(d.people).some(p=>p.rights>=3)?25:40;
  function tick(s){
    const d=s.duel??={reason:100,day:s.day,people:{}};
    const days=s.day-d.day;
    if(days>0){
      d.reason=clamp(d.reason+gain(d)*days);
      for(const p of Object.values(d.people))p.poise=clamp(p.poise+5*days);
    }
    d.day=s.day;
    return d;
  }
  const of=(s,who)=>tick(s).people[who]??=blank();
  // The same numbers for showing, without writing anything to the save.
  function view(s,who){
    const d=s.duel, days=d?Math.max(0,s.day-d.day):0, p=d?.people[who];
    return {...blank(),...p,poise:clamp((p?.poise??100)+5*days),reason:d?clamp(d.reason+gain(d)*days):100};
  }
  const reason=s=>view(s).reason;
  const rest=(s,amount)=>{tick(s).reason=clamp(s.duel.reason+amount);};
  // What one line of hers costs him, and what one credit costs her.
  const drain=p=>20+6*p.pace;
  const push=p=>40+5*p.obey;
  const cut=(who,side,stage)=>who+'_'+side+'_'+(stage+1);

  // Applies the outcome of a choice. Returns what to tell the player.
  function apply(s,who,op,name=who){
    const d=tick(s), p=of(s,who), say=text=>[{type:'duel',who,text}];
    const see=id=>{if(!p.seen.includes(id))p.seen.push(id);};
    switch(op.type){
      case 'endure': d.reason=clamp(d.reason-op.amount);p.met=s.day;return [];
      case 'dodge': d.reason=clamp(d.reason-10);p.met=s.day;return [];
      case 'held': p.poise=clamp(p.poise-20);p.met=s.day;return say('耐えきった。'+name+'の余裕 −20');
      case 'give':{
        const stage=Math.min(p.pace,stages.attack-1), taken=p.rights<rights.length?rights[p.rights]:null;
        see(cut(who,'attack',stage));
        p.pace=Math.min(stages.attack,p.pace+1);
        p.credit++;
        if(taken)p.rights++;
        d.reason=100;
        p.met=s.day;
        return say((op.forced?'押し切られた。':'誘いに乗った。')+(taken?name+'に「'+taken+'」を渡した。':'')+'貸し ＋1');
      }
      case 'push': p.credit=Math.max(0,p.credit-1);p.poise=clamp(p.poise-op.amount);p.pressed=s.day;return [];
      case 'rest': p.pressed=s.day;return [];
      // A drink together loosens both sides, outside the nightly exchange.
      case 'drink': d.reason=clamp(d.reason-op.amount);p.poise=clamp(p.poise-op.amount);return say('酒が回った。理性 −'+op.amount+'、'+name+'の余裕 −'+op.amount);
      case 'yield':{
        const stage=Math.min(p.obey,stages.press-1), back=p.rights>0?rights[p.rights-1]:null;
        see(cut(who,'press',stage));
        p.obey=Math.min(stages.press,p.obey+1);
        if(back)p.rights--;
        p.poise=100;
        p.pressed=s.day;
        return say(name+'が折れた。'+(back?'「'+back+'」を取り返した。':'')+'服従 ＋1');
      }
    }
    return [];
  }

  const closing=['大家','（灯りが落ちる。——そこから先は、二人だけの話だ。）'];
  const said=(lines,face)=>lines.map(b=>Array.isArray(b)?b:{face,...(typeof b==='string'?{text:b}:b)});
  // The lines once she has yielded. The first time, she says in her own words that she chooses to.
  function yielded(who,v,p){
    const stage=Math.min(p.obey,stages.press-1);
    return [...(p.obey===0?said(v.accept,'worried'):[]),
      {...said([v.press[Math.min(stage,v.press.length-1)].yield],'bashful')[0],cut:cut(who,'press',stage)},closing];
  }
  // The choice to spend a credit on her poise. Out of credits before she yields, it ends there.
  function pressing(who,v,p,poise,credit,turn){
    const amount=push(p), stage=Math.min(p.obey,v.press.length-1);
    const after=poise-amount;
    const react=v.press[stage].push;
    return [{key:'push',label:'貸しを突きつける（貸し −1、余裕 −'+amount+'）',
      duel:after<=0?[{type:'push',amount},{type:'yield'}]:{type:'push',amount},
      scene:after<=0?yielded(who,v,p)
        :credit-1<1?[{text:react[turn%react.length],face:'flustered'},...said(v.spent,'neutral')]
        :[{text:react[turn%react.length],face:'flustered',choices:[
            ...pressing(who,v,p,after,credit-1,turn+1),
            {key:'stop',label:'ここまでにする',duel:{type:'rest'},scene:said(v.stop,'neutral')}]}]}];
  }
  function press(s,who,v){
    const p=view(s,who);
    return {id:who+'_duel_press',title:'追い込み',cast:[who],duel:true,scene:[
      {text:v.pressOpen,face:'worried',choices:[
        ...pressing(who,v,p,p.poise,p.credit,0),
        {key:'stop',label:'今日はやめておく',duel:{type:'rest'},scene:said(v.stop,'neutral')}]}]};
  }
  // She makes her moves one at a time. Each one he endures costs reason; at zero he cannot refuse.
  function attack(s,who,v){
    const p=view(s,who), stage=Math.min(p.pace,stages.attack-1), lines=v.attack[stage], cost=drain(p);
    const fall=[{...said([v.give[stage]],'bashful')[0],cut:cut(who,'attack',stage)},closing];
    // A move is a line, or a line with a picture and with lines that lead up to it (`before`).
    const move=i=>{const {before=[],...line}=typeof lines[i]==='string'?{text:lines[i]}:lines[i];
      return [said(before,'neutral'),{face:i?'bashful':'neutral',...line}];};
    const round=(i,left)=>{
      const after=left-cost;
      const endure={key:'endure',label:'耐える（理性 −'+cost+'）',
        duel:after<=0?[{type:'endure',amount:cost},{type:'give',forced:true}]:i===lines.length-1?[{type:'endure',amount:cost},{type:'held'}]:{type:'endure',amount:cost},
        scene:after<=0?[['大家','（……だめだ。もう、何も考えられない。）'],...fall]
          :i===lines.length-1?said(v.held,'neutral'):round(i+1,after)};
      const [before,line]=move(i);
      return [...before,{...line,choices:[
        endure,
        {key:'dodge',label:left<50?'かわして帰る（理性が足りない）':'かわして帰る（理性 −10）',locked:left<50,duel:{type:'dodge'},scene:said(v.dodge,'neutral')},
        {key:'give',label:'誘いに乗る',duel:{type:'give'},scene:fall},
        ...(p.credit>0?[{key:'turn',label:'攻め返す',scene:[{text:v.turned,face:'flustered',choices:[
          ...pressing(who,v,p,p.poise,p.credit,0),
          {key:'stop',label:'……やっぱり、やめておく',duel:{type:'rest'},scene:said(v.stop,'neutral')}]}]}]:[])
      ]}];
    };
    return {id:who+'_duel_attack',title:'誘惑',cast:[who],duel:true,scene:round(0,reason(s))};
  }
  // The scene for this moment, or null. At night she works on him, once a day: in her room,
  // or (once she has started) by stopping him on his way home. In the evening he can press her
  // if he holds a credit.
  function encounter(s,who,ctx,voices){
    const v=voices?.[who];
    if(!v||(v.after&&!s.relations?.seen?.[v.after]))return null;
    const p=view(s,who), home=ctx.trigger==='talk'&&ctx.location===v.room;
    if(ctx.minute>=night&&ctx.day>=2&&p.met!==ctx.day&&(home||(ctx.trigger==='leave'&&p.pace>0)))return attack(s,who,v);
    if(ctx.minute===evening&&home&&p.credit>0&&p.pressed!==ctx.day)return press(s,who,v);
    return null;
  }
  // Every cut of a resident, in order, with what it takes to reach it.
  function slots(s,who){
    const p=view(s,who);
    return [
      ...Array.from({length:stages.attack},(_,i)=>({cut:cut(who,'attack',i),side:'attack',stage:i+1,
        hint:'夜に部屋で誘惑に負ける（'+(i+1)+'回目）。渡すもの：'+rights[i]})),
      ...Array.from({length:stages.press},(_,i)=>({cut:cut(who,'press',i),side:'press',stage:i+1,
        hint:'夕方に部屋で、貸しを使って余裕を0にする（'+(i+1)+'回目）'}))
    ].map(x=>({...x,seen:p.seen.includes(x.cut)}));
  }
  return {rights,stages,of,view,reason,rest,drain,push,apply,encounter,slots};
})();
