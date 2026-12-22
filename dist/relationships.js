'use strict';
// Feelings, memories and who-knows-what for every resident, keyed by resident id.
// Pure logic: no DOM, storage or randomness, so a save always replays the same way.
// State lives in save.relations. Closeness stays in save.bonds, owned by world.js.
const Relationships=(()=>{
  // Trust and love are the lasting relationship. Moods fade or build with the days.
  // Obedience is leverage, not fondness: it rises when she is pushed into something.
  // Sway is its mirror: how far she has the landlord following her lead.
  const lasting=['trust','love'], moods=['jealousy','clingy','stress'], stats=[...lasting,'obedience','sway',...moods];
  const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,Math.round(Number.isFinite(n)?n:min)));
  // A bare number is a minimum; {min,max} is an inclusive range.
  const within=(n,r)=>typeof r==='number'?n>=r:n>=(r.min??-Infinity)&&n<=(r.max??Infinity);
  const pair=(a,b)=>a<b?a+'|'+b:b+'|'+a;

  // What an occurrence does to anyone. Personas below adjust it per resident.
  const base={
    served:{},                                        // she stopped by during the landlord's shift
    moment:{love:4,trust:2,stress:-4,clingy:-10},     // a scene that brought them closer
    kindness:{trust:3,stress:-5,clingy:-5},           // the landlord did what she asked
    refusal:{trust:-1,stress:2},
    honesty:{trust:4},
    evasion:{trust:-5,jealousy:5},
    date:{love:5,trust:1,clingy:-20,stress:-8},
    remembered:{trust:4,love:2},                      // the landlord recalled something she once said
    comforted:{jealousy:-20,stress:-8,trust:2},
    group:{stress:-4,clingy:-5},                      // time spent together with other residents
    promise_kept:{trust:5},
    promise_broken:{trust:-8,stress:8},
    seen_with:{jealousy:12},                          // she saw the landlord with someone else
    rumor:{jealousy:6,trust:-1},                      // she heard about it from another resident
    neglected:{clingy:8,stress:3},
    disclosed:{trust:3,jealousy:10,stress:8},         // the landlord told her about another partner
    discovered:{trust:-20,jealousy:25,stress:15,love:-5}, // she found out by herself
    dating:{love:8,trust:4},
    breakup:{love:-25,trust:-15,stress:25},
    consented:{jealousy:-30,stress:-10,trust:5},
    covered:{trust:6,love:3,stress:-10},              // the landlord paid for her, as a gift
    lent:{trust:3,obedience:2,stress:-6},             // the landlord lent her the money
    insisted:{trust:-3,stress:8},                     // the landlord left her to pay by herself
    // She did something she is ashamed of because he asked. o.shame runs from 1 (chores)
    // to 5; these numbers are for shame 4.
    pressured:{obedience:12,trust:-8,love:-3,stress:12},
    overreach:{trust:-6,stress:8},                    // he asked for more than she would do
    relented:{obedience:-6,trust:4,stress:-8},        // the landlord backed off and apologised
    led:{sway:10,love:2,stress:-4,clingy:-8},         // she took the lead and he went along
    resisted:{sway:-4,trust:1},                       // he did not let her lead him
    yielded:{obedience:6,trust:6,stress:-10}          // she followed his word because she chose to
  };
  const warm=new Set(['served','moment','kindness','honesty','date','remembered','comforted','group','promise_kept','dating','consented','covered','lent','relented','led','yielded']);
  const needsWith=new Set(['seen_with','rumor','disclosed','discovered']);

  // gain: how readily a stat rises. cool: how much a mood fades per day.
  // lonelyAfter: days without meeting before she minds. on: per-occurrence overrides.
  // tones: the first [tone, condition] that holds names the manner of her reaction.
  const fallback={gain:{},cool:{jealousy:4,stress:4},lonelyAfter:3,gossips:false,ownPromise:1,on:{},tones:{}};
  const personas={
    // Composed and practised. Promises come first; jealousy stays behind a smile and fades slowly.
    tamaki:{
      gain:{trust:1.2,love:.8,jealousy:.6,clingy:.6,obedience:.7,sway:1.3},
      cool:{jealousy:2,stress:5},
      lonelyAfter:4,
      on:{promise_kept:{trust:7},promise_broken:{trust:-14,stress:10},
          discovered:{trust:-28,jealousy:15,stress:15,love:-6},
          covered:{trust:5,love:4,stress:-6},pressured:{obedience:12,trust:-10,love:-4,stress:12}},
      tones:{seen_with:[['still_smile',{jealousy:40}],['tease',{}]],rumor:[['probe',{}]],
             promise_broken:[['pointed',{}]],neglected:[['pretext',{}]],
             remembered:[['caught_off_guard',{}]],refusal:[['amused',{}]]}
    },
    // Whimsical and open. Jealousy flares and passes, she misses company quickly,
    // and takes the promises she made herself more seriously than the landlord's.
    ritsu:{
      gain:{love:1.1,jealousy:1.3,clingy:1.4,obedience:1.2},
      cool:{jealousy:6,stress:3},
      lonelyAfter:2,gossips:true,ownPromise:2,
      on:{kindness:{trust:2,stress:-5,clingy:-8},refusal:{stress:1,clingy:4},
          promise_broken:{trust:-5,stress:5},covered:{trust:5,love:4,stress:-12,clingy:5}},
      tones:{seen_with:[['sulk',{tag:'after_date'}],['sulk',{jealousy:30}],['shrug',{}]],
             rumor:[['direct',{}]],promise_broken:[['hurt',{tag:'her_promise'}],['laugh_off',{}]],
             neglected:[['clingy',{clingy:30}],['carefree',{}]],
             remembered:[['delighted',{}]],refusal:[['pout',{}]]}
    }
  };
  const persona=id=>({...fallback,...(Object.hasOwn(personas,id)?personas[id]:null)});
  // Friendship between residents before the landlord arrives, from -100 to 100.
  const startingTies={'ritsu|tamaki':30};

  // A resident repays a loan by this much every 30 days.
  const instalment=20000;
  const fresh=()=>({trust:10,love:0,obedience:0,sway:0,jealousy:0,clingy:0,stress:0,dating:false,since:-1,consent:false,lastSeen:-1,owed:0,owedSince:-1});
  function initial(ids,today=0){
    // spent and income are the landlord's money given to or repaid by residents; World.balance counts them.
    const r={v:1,day:today,spent:0,income:0,people:{},ties:{},tally:{},facts:{},promises:[],seen:{},flags:{}};
    for(const id of ids){
      r.people[id]=fresh();
      r.tally[id]={};
      for(const other of ids)if(other<id)r.ties[pair(id,other)]=startingTies[pair(id,other)]??0;
    }
    return r;
  }
  // Rebuilds state from a save. Missing or damaged parts fall back to defaults, and
  // residents added after the save was made start fresh. Old saves begin at `today`.
  function load(saved,ids,today=0){
    const r=initial(ids,today);
    if(saved?.v!==1)return r;
    const int=(n,min,max,otherwise)=>Number.isSafeInteger(n)&&n>=min&&n<=max?n:otherwise;
    const known=id=>ids.includes(id), safe=key=>key!=='__proto__';
    try{
      r.day=int(saved.day,0,today,today);
      r.spent=int(saved.spent,0,1e9,0);
      r.income=int(saved.income,0,1e9,0);
      for(const id of ids){
        const from=saved.people?.[id], p=r.people[id];
        if(from){
          for(const k of stats)p[k]=int(from[k],0,100,p[k]);
          p.dating=from.dating===true;
          p.consent=from.consent===true;
          p.since=int(from.since,-1,today,-1);
          p.lastSeen=int(from.lastSeen,-1,today,-1);
          p.owed=int(from.owed,0,1e9,0);
          p.owedSince=p.owed?int(from.owedSince,0,today,today):-1;
        }
        for(const [type,t] of Object.entries(saved.tally?.[id]??{}))
          if(safe(type)&&Number.isSafeInteger(t?.n)&&Number.isSafeInteger(t.first)&&Number.isSafeInteger(t.last))
            r.tally[id][type]={n:t.n,first:t.first,last:t.last,...(known(t.with)?{with:t.with}:null)};
      }
      for(const k of Object.keys(r.ties))r.ties[k]=int(saved.ties?.[k],-100,100,r.ties[k]);
      for(const [id,f] of Object.entries(saved.facts??{}))
        if(safe(id)&&Number.isSafeInteger(f?.day)&&Array.isArray(f.who)&&Array.isArray(f.known))
          r.facts[id]={day:f.day,minute:int(f.minute,0,1439,0),type:String(f.type),
            who:f.who.filter(known),value:f.value??null,known:f.known.filter(known)};
      r.promises=(Array.isArray(saved.promises)?saved.promises:[])
        .filter(x=>typeof x?.id==='string'&&Number.isSafeInteger(x.due)&&Array.isArray(x.who)&&x.who.length
          &&x.who.every(known)&&['open','kept','broken'].includes(x.state))
        .map(x=>({id:x.id,who:[...x.who],due:x.due,what:String(x.what??''),by:x.by==='her'?'her':'landlord',state:x.state}));
      for(const [id,e] of Object.entries(saved.seen??{}))
        if(safe(id)&&Number.isSafeInteger(e?.count)&&Number.isSafeInteger(e.last))r.seen[id]={count:e.count,last:e.last};
      for(const [k,v] of Object.entries(saved.flags??{}))if(safe(k))r.flags[k]=v===true;
      return r;
    }catch{return initial(ids,today);}
  }

  const affection=(s,id)=>s.bonds?.[id]?.points??0;
  const stat=(s,id,key)=>key==='affection'?affection(s,id):s.relations.people[id][key];
  const tie=(s,a,b)=>s.relations.ties[pair(a,b)]??0;
  // Ordinary conversations only touch bonds, so the later of the two days counts.
  const lastSeen=(s,id)=>Math.max(s.relations.people[id].lastSeen,s.bonds?.[id]?.last??-1);
  const fact=(s,id)=>Object.hasOwn(s.relations.facts,id)?s.relations.facts[id]:null;
  function knows(s,who,id,value){
    const f=fact(s,id);
    return !!f&&f.known.includes(who)&&(value===undefined||f.value===value);
  }
  function meets(s,who,cond,tags=[]){
    return Object.entries(cond).every(([k,v])=>k==='tag'?tags.includes(v)
      :(k==='affection'||stats.includes(k))&&within(stat(s,who,k),v));
  }
  function person(s,id){
    if(!Object.hasOwn(s.relations.people,id))throw new RangeError('Unknown resident: '+id);
    return s.relations.people[id];
  }
  const plain=(o,extra)=>({who:o.who,type:o.type,changes:{},tags:[],tone:null,...extra});

  // The same rule as World.meet: closeness rises at most once a day per resident.
  function meet(s,id,day=s.day){
    const b=s.bonds?.[id];
    if(!b||b.last===day||b.points>=100)return false;
    b.last=day;
    b.points++;
    return true;
  }
  function record(s,id,f,now){
    const old=fact(s,id);
    s.relations.facts[id]={day:now.day,minute:now.minute??0,type:f.type,who:[...f.who],value:f.value??null,
      known:[...new Set([...(old?.known??[]),...f.known])]};
  }

  // Applies one occurrence to one resident and returns her reaction, followed by
  // the reactions of anyone listed in o.witnesses.
  function feel(s,o,now,quiet=false){
    const r=s.relations, who=o.who, p=person(s,who);
    let type=o.type;
    if(!Object.hasOwn(base,type))throw new RangeError('Unknown occurrence: '+type);
    const other=needsWith.has(type)?o.with:null;
    if(needsWith.has(type)&&(other===who||!Object.hasOwn(r.people,other??'')))
      throw new RangeError(type+' needs another resident in "with"');
    const tags=[], scale={}, extra={};
    const times=(keys,n)=>{for(const k of keys)scale[k]=(scale[k]??1)*n;};
    if(type==='seen_with'){
      const aware=knows(s,who,'dating:'+other);
      if(o.intimate&&p.dating&&r.people[other].dating&&!aware)type='discovered';
      else if(aware&&p.consent){times(stats,.2);tags.push('accepted');}
      else if((r.tally[who].date?.last??-9)>=now.day-1){times(['jealousy'],2);extra.trust=-4;tags.push('after_date');}
    }
    if(type==='discovered'||type==='disclosed'){
      const f=fact(s,'dating:'+other);
      if(f&&!f.known.includes(who))f.known.push(who);
    }
    if(type==='remembered'){
      const f=fact(s,o.fact);
      if(!f)return [];
      if(now.day-f.day>=7){times(stats,1.5);tags.push('long_ago');}
    }
    const me=persona(who);
    if(type==='pressured'&&Number.isFinite(o.shame))times(stats,Math.max(1,Math.min(5,o.shame))/4);
    if(type==='promise_broken'&&o.by==='her'){times(stats,me.ownPromise);tags.push('her_promise');}
    if(warm.has(type)){
      if(p.clingy>=50){times(['love'],1.5);tags.push('missed_you');}
      if(p.stress>=70){times(lasting,.5);tags.push('worn_out');}
      p.lastSeen=Math.max(p.lastSeen,now.day);
    }
    const effect={...base[type],...me.on[type]};
    for(const k in extra)effect[k]=(effect[k]??0)+extra[k];
    // Someone who does not care yet barely minds; someone in love minds a lot.
    if(effect.jealousy>0)times(['jealousy'],.3+p.love/100);
    const changes={};
    for(const k of stats){
      let d=(effect[k]??0)*(scale[k]??1);
      if(d>0)d*=me.gain[k]??1;
      if(!d)continue;
      const before=p[k];
      p[k]=clamp(before+Math.sign(d)*Math.max(1,Math.round(Math.abs(d))));
      if(p[k]!==before)changes[k]=p[k]-before;
    }
    if(!quiet){
      const t=r.tally[who][type]??={n:0,first:now.day,last:now.day};
      t.n++;
      t.last=now.day;
      if(o.with)t.with=o.with;
    }
    const tone=(me.tones[type]??[]).find(([,cond])=>meets(s,who,cond,tags))?.[0]??null;
    const reactions=[{who,type,changes,tags,tone}];
    // Only residents who were there react. Nobody else learns of it.
    for(const w of o.witnesses??[])
      if(w!==who)reactions.push(...feel(s,{type:'seen_with',who:w,with:who,intimate:o.intimate??type==='date'},now));
    return reactions;
  }

  function settle(s,o,now,kept){
    const promise=s.relations.promises.find(x=>x.id===o.id&&x.state==='open');
    if(!promise)return [];
    promise.state=kept?'kept':'broken';
    return promise.who.flatMap(who=>feel(s,{type:kept?'promise_kept':'promise_broken',who,by:promise.by},now));
  }
  // Explicit steps of a relationship. Events request them; nothing here starts by itself.
  const acts={
    // Stores something worth remembering, and who knows it.
    fact(s,o,now){
      const cast=o.cast??[o.who];
      record(s,o.id,{type:o.kind??'note',who:cast,value:o.value,known:o.known??cast},now);
      return [plain(o)];
    },
    // The resident o.who hears a fact from the landlord.
    tell(s,o,now){
      person(s,o.who);
      const f=fact(s,o.fact);
      if(!f||f.known.includes(o.who))return [];
      if(f.type==='dating'&&f.who[0]!==o.who)return feel(s,{type:'disclosed',who:o.who,with:f.who[0]},now);
      f.known.push(o.who);
      return [plain(o)];
    },
    promise(s,o,now){
      const r=s.relations, cast=o.cast??[o.who];
      cast.forEach(id=>person(s,id));
      if(typeof o.id!=='string'||r.promises.some(x=>x.id===o.id&&x.state==='open'))return [];
      const due=Number.isSafeInteger(o.day)?o.day:now.day+(o.in??1);
      r.promises.push({id:o.id,who:[...cast],due,what:o.what??'',by:o.by==='her'?'her':'landlord',state:'open'});
      return [plain(o,{what:o.what??'',due})];
    },
    keep:(s,o,now)=>settle(s,o,now,true),
    break:(s,o,now)=>settle(s,o,now,false),
    bond(s,o){
      const cast=o.cast??[o.who,o.with];
      cast.forEach(id=>person(s,id));
      cast.forEach((a,i)=>cast.slice(i+1).forEach(b=>{
        s.relations.ties[pair(a,b)]=clamp(tie(s,a,b)+(o.amount??0),-100,100);
      }));
      return [plain(o)];
    },
    date_start(s,o,now){
      const p=person(s,o.who);
      if(p.dating)return [];
      p.dating=true;
      p.since=now.day;
      record(s,'dating:'+o.who,{type:'dating',who:[o.who],known:[o.who]},now);
      return feel(s,{type:'dating',who:o.who},now);
    },
    date_end(s,o,now){
      const p=person(s,o.who);
      if(!p.dating)return [];
      p.dating=false;
      p.consent=false;
      p.since=-1;
      delete s.relations.facts['dating:'+o.who];
      return feel(s,{type:'breakup',who:o.who},now);
    },
    // She now owes the landlord o.amount and repays it in monthly parts; see daily().
    lend(s,o,now){
      const p=person(s,o.who);
      if(!Number.isSafeInteger(o.amount)||o.amount<=0)throw new RangeError('lend needs an amount');
      if(!p.owed)p.owedSince=now.day;
      p.owed+=o.amount;
      return feel(s,{type:'lent',who:o.who},now);
    },
    // Her own agreement to the landlord seeing several partners.
    consent(s,o,now){
      const p=person(s,o.who);
      if(p.consent)return [];
      p.consent=true;
      return feel(s,{type:'consented',who:o.who},now);
    }
  };
  // These touch one shared record, so a multi-resident event applies them once.
  const once=new Set(['fact','promise','keep','break','bond']);
  const types=[...Object.keys(base),...Object.keys(acts)];

  // The single entry point: happen(save, {type, who, ...}, {day, minute}) returns reactions.
  function happen(s,o,now=s){
    return Object.hasOwn(acts,o.type)?acts[o.type](s,o,now):feel(s,o,now);
  }

  // Catches up to `today` one morning at a time, so one long sleep gives the same
  // result as the same number of single nights.
  function daily(s,today=s.day){
    const r=s.relations, ids=Object.keys(r.people), reactions=[];
    for(let d=Math.max(r.day+1,today-366);d<=today;d++){
      const now={day:d,minute:0};
      for(const promise of r.promises)
        if(promise.state==='open'&&promise.due<d)reactions.push(...settle(s,{id:promise.id},now,false));
      for(const id of ids){
        const p=r.people[id], me=persona(id);
        // Jealousy does not fully settle while a partner she has not agreed to is around.
        const rival=p.love>=40&&!p.consent&&ids.some(x=>x!==id&&r.people[x].dating&&knows(s,id,'dating:'+x));
        p.jealousy=Math.max(rival?Math.min(p.jealousy,20):0,p.jealousy-(me.cool.jealousy??0));
        p.stress=Math.max(0,p.stress-(me.cool.stress??0));
        if(p.owed&&d>p.owedSince&&(d-p.owedSince)%30===0){
          const amount=Math.min(p.owed,instalment);
          p.owed-=amount;
          r.income+=amount;
          if(!p.owed)p.owedSince=-1;
          reactions.push(plain({who:id,type:'repaid'},{amount}));
        }
        const gap=d-lastSeen(s,id);
        if(gap>=me.lonelyAfter&&affection(s,id)>=20)reactions.push(...feel(s,{type:'neglected',who:id},now,gap>me.lonelyAfter));
      }
      // A talkative resident mentions yesterday's date to her friends. It stays a rumor.
      for(const teller of ids)
        if(persona(teller).gossips&&r.tally[teller].date?.last===d-1)
          for(const listener of ids)
            if(listener!==teller&&tie(s,teller,listener)>=30)reactions.push(...feel(s,{type:'rumor',who:listener,with:teller},now));
      ids.forEach((a,i)=>ids.slice(i+1).forEach(b=>{
        const A=r.people[a], B=r.people[b];
        if(!A.dating||!B.dating)return;
        const strain=A.consent&&B.consent?1:knows(s,a,'dating:'+b)||knows(s,b,'dating:'+a)?-2:0;
        r.ties[pair(a,b)]=clamp(tie(s,a,b)+strain,-100,100);
      }));
      r.promises=r.promises.filter(x=>x.state==='open'||x.due>d-60);
      r.day=d;
    }
    return reactions;
  }

  function mood(s,id){
    const p=person(s,id);
    return p.jealousy>=50?'jealous':p.stress>=70?'tired':p.clingy>=50?'clingy':affection(s,id)>=40?'warm':'neutral';
  }
  function stage(s,id){
    const p=person(s,id), a=affection(s,id);
    return p.dating?'dating':p.love>=40?'crush':a>=40?'close':a>=10?'friendly':'stranger';
  }
  // none, single, secret (someone has not been told), known (told, not all agreed) or harem.
  function route(s){
    const r=s.relations, partners=Object.keys(r.people).filter(id=>r.people[id].dating);
    if(partners.length<2)return {kind:partners.length?'single':'none',partners};
    const aware=partners.every(a=>partners.every(b=>a===b||knows(s,a,'dating:'+b)));
    return {kind:!aware?'secret':partners.every(id=>r.people[id].consent)?'harem':'known',partners};
  }
  // How close she is to reporting the landlord. Trust is what keeps leverage from turning into this.
  function risk(s,id){
    const p=person(s,id);
    return p.obedience>=60&&p.trust<10?'report':p.obedience>=30&&p.trust<20?'warning':'none';
  }
  // Who sets the pace between them: 'his' (he pushes her), 'hers' (she leads him) or 'even'.
  function lead(s,id){
    const p=person(s,id), d=p.obedience-p.sway;
    return d>=10?'his':d<=-10?'hers':'even';
  }
  const promises=(s,state='open')=>s.relations.promises.filter(x=>x.state===state);

  return {stats,personas,types,needsWith,once,within,initial,load,happen,daily,meet,meets,
    affection,stat,tie,lastSeen,fact,knows,mood,stage,route,risk,lead,promises};
})();
