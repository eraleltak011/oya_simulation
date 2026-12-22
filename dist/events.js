'use strict';
// Picks and plays the events defined as data in relationship-scenes.js.
// Checking conditions never changes a save. Results are applied exactly once, when
// the player confirms a choice or finishes the last line. An event closed before
// that leaves no trace and can start again.
const Events=(()=>{
  const R=Relationships;
  const list=v=>Array.isArray(v)?v:[v];
  const isBool=v=>typeof v==='boolean';
  const isText=v=>typeof v==='string'&&v!=='';
  const isWords=v=>list(v).length>0&&list(v).every(isText);
  const isRange=v=>Number.isFinite(v)||(!!v&&typeof v==='object'&&Object.keys(v).length>0
    &&Object.entries(v).every(([k,n])=>(k==='min'||k==='max')&&Number.isFinite(n)));
  const isMemory=v=>!!v&&isText(v.type)&&['ago','within','count'].every(k=>v[k]===undefined||isRange(v[k]));
  const isFacts=v=>list(v).every(f=>isText(f)||(!!f&&isText(f.fact)));
  const castOf=def=>def.cast??(def.character?[def.character]:[]);

  // "22:00-24:00" includes the start and excludes the end. A span may pass midnight.
  function span(text){
    const m=/^(\d{1,2}):([0-5]\d)-(\d{1,2}):([0-5]\d)$/.exec(text);
    if(!m)return null;
    const from=m[1]*60+Number(m[2]), to=m[3]*60+Number(m[4]);
    return from<=1440&&to<=1440&&from!==to?[from,to]:null;
  }
  const inSpan=(minute,[from,to])=>from<to?minute>=from&&minute<to:minute>=from||minute<to;
  // The counted occurrences of one type for one resident. `ago` as a number is exact.
  function remembers(v,s,who,ctx){
    const t=s.relations.tally[who][v.type];
    if(!t)return false;
    const age=ctx.day-t.last;
    return (v.ago===undefined||(typeof v.ago==='number'?age===v.ago:R.within(age,v.ago)))
      &&(v.within===undefined||(age>=0&&age<=v.within))
      &&(v.count===undefined||R.within(t.n,v.count))
      &&(v.with===undefined||t.with===v.with);
  }

  // Conditions about the moment. Each has a shape check for validate() and a test.
  const world={
    trigger:{ok:isWords,test:(v,s,ctx)=>list(v).includes(ctx.trigger)},
    location:{ok:isWords,test:(v,s,ctx)=>list(v).includes(ctx.location)},
    time:{ok:v=>isWords(v)&&list(v).every(span),test:(v,s,ctx)=>list(v).some(t=>inSpan(ctx.minute,span(t)))},
    weekend:{ok:isBool,test:(v,s,ctx)=>(ctx.day%7>=5)===v},
    // The rent month, counted from 1, and whether this month's rent of the addressed resident is 'unpaid' or 'paid'.
    period:{ok:isRange,test:(v,s,ctx)=>Number.isFinite(ctx.period)&&R.within(ctx.period,v)},
    rent:{ok:isWords,test:(v,s,ctx)=>list(v).includes(ctx.rent)},
    day:{ok:isRange,test:(v,s,ctx)=>R.within(ctx.day,v)},
    route:{ok:isWords,test:(v,s)=>list(v).includes(R.route(s).kind)},
    seen:{ok:v=>Array.isArray(v)&&v.every(isText),test:(v,s)=>v.every(id=>Object.hasOwn(s.relations.seen,id))},
    unseen:{ok:v=>Array.isArray(v)&&v.every(isText),test:(v,s)=>v.every(id=>!Object.hasOwn(s.relations.seen,id))},
    flags:{ok:v=>!!v&&Object.values(v).every(isBool),
      test:(v,s)=>Object.entries(v).every(([k,on])=>(s.relations.flags[k]===true)===on)},
    friendship:{ok:isRange,test:(v,s,ctx,cast)=>cast.every((a,i)=>cast.slice(i+1).every(b=>R.within(R.tie(s,a,b),v)))},
    // An open promise that is due today, or no open promise of that name at all.
    promise:{ok:isText,test:(v,s,ctx)=>R.promises(s).some(p=>p.id===v&&p.due===ctx.day)},
    noPromise:{ok:isText,test:(v,s)=>!R.promises(s).some(p=>p.id===v)}
  };
  // Conditions about a resident. At the top level they must hold for the whole cast.
  const subject={
    dating:{ok:isBool,test:(v,s,who)=>s.relations.people[who].dating===v},
    consent:{ok:isBool,test:(v,s,who)=>s.relations.people[who].consent===v},
    away:{ok:isRange,test:(v,s,who,ctx)=>R.within(ctx.day-R.lastSeen(s,who),v)},
    mood:{ok:isWords,test:(v,s,who)=>list(v).includes(R.mood(s,who))},
    stage:{ok:isWords,test:(v,s,who)=>list(v).includes(R.stage(s,who))},
    risk:{ok:isWords,test:(v,s,who)=>list(v).includes(R.risk(s,who))},
    lead:{ok:isWords,test:(v,s,who)=>list(v).includes(R.lead(s,who))},
    memory:{ok:isMemory,test:(v,s,who,ctx)=>remembers(v,s,who,ctx)},
    noMemory:{ok:isMemory,test:(v,s,who,ctx)=>!remembers(v,s,who,ctx)},
    knows:{ok:isFacts,test:(v,s,who)=>list(v).every(f=>isText(f)?R.knows(s,who,f):R.knows(s,who,f.fact,f.value))},
    unaware:{ok:isWords,test:(v,s,who)=>list(v).every(f=>!R.knows(s,who,f))}
  };
  for(const k of ['affection',...R.stats])subject[k]={ok:isRange,test:(v,s,who)=>R.within(R.stat(s,who,k),v)};

  // Unknown conditions never hold, so a typo cannot open an event by accident.
  function holds(conditions,s,ctx,cast){
    return Object.entries(conditions).every(([k,v])=>Object.hasOwn(world,k)?world[k].test(v,s,ctx,cast)
      :Object.hasOwn(subject,k)&&cast.every(who=>subject[k].test(v,s,who,ctx)));
  }
  // ctx: {day, minute, trigger, location, who}. `who` is the resident being addressed.
  function matches(def,s,ctx){
    const cast=castOf(def), people=s.relations.people;
    if(!cast.length||!cast.every(id=>Object.hasOwn(people,id)))return false;
    if(ctx.who&&!cast.includes(ctx.who))return false;
    const seen=s.relations.seen[def.id];
    if(seen&&(!def.repeatable||ctx.day-seen.last<(def.cooldown??1)))return false;
    return holds(def.conditions??{},s,ctx,cast)
      &&Object.entries(def.per??{}).every(([id,c])=>Object.hasOwn(people,id)&&holds(c,s,ctx,[id]));
  }
  // Highest priority first. Equal priorities keep the order of the definitions.
  const available=(defs,s,ctx)=>defs.filter(def=>matches(def,s,ctx)).sort((a,b)=>(b.priority??0)-(a.priority??0));
  const pick=(defs,s,ctx)=>available(defs,s,ctx)[0]??null;

  // Extra lines kept outside the game, keyed by the `cut` name of the line they follow.
  // A scene that fades out names a cut there; with nothing registered it plays as written.
  let inserts={};
  const isBeat=b=>isText(b)||(Array.isArray(b)?b.length===2&&b.every(isText):!!b&&isText(b.text)&&!b.choices);
  function extend(extra){
    inserts={};
    for(const [cut,beats] of Object.entries(extra??{}))
      if(/^[a-z0-9_]+$/.test(cut)&&Array.isArray(beats))inserts[cut]=beats.filter(isBeat).map(b=>isText(b)?{text:b}:b);
    return Object.keys(inserts);
  }
  // Lines and choices whose `when` does not hold for the speaker are left out.
  function visible(beats,s,run){
    return beats.filter(b=>!b.when||holds(b.when,s,run.ctx,[b.who??run.cast[0]]))
      .map(b=>b.player?[b.player,b.text]:!b.choices?b
        :{...b,choices:b.choices.filter(c=>!c.when||holds(c.when,s,run.ctx,[b.who??run.cast[0]]))})
      .flatMap(b=>!Array.isArray(b)&&b.cut&&Object.hasOwn(inserts,b.cut)?[b,...inserts[b.cut]]:[b]);
  }
  // Every cut named in the definitions, with the event it belongs to.
  function cuts(defs){
    const found=[];
    const walk=(beats,id)=>{for(const b of beats??[]){
      if(Array.isArray(b)||typeof b!=='object'||!b)continue;
      if(b.cut)found.push({cut:b.cut,event:id,ready:Object.hasOwn(inserts,b.cut)});
      for(const c of b.choices??[])walk(c.scene,id);
    }};
    for(const def of defs)walk(def.scene,def.id);
    return found;
  }
  // True when any line of the event, including the lines after a choice, names a face or outfit.
  const posed=beats=>(beats??[]).some(b=>!Array.isArray(b)&&typeof b==='object'
    &&(b.face||b.outfit||b.act||(b.choices??[]).some(c=>posed(c.scene))));
  function begin(def,s,ctx){
    const run={def,cast:castOf(def),standing:posed(def.scene),index:0,committed:false,done:false,answered:new Set(),
      ctx:{...ctx}};
    run.beats=visible(def.scene??[],s,run);
    return run.beats.length?run:null;
  }
  const beat=run=>run.beats[run.index];
  function pending(run){
    const b=beat(run);
    return !Array.isArray(b)&&b.choices?.length&&!run.answered.has(b)?b.choices:null;
  }
  // A choice with a cost needs that much money in ctx.money when the event began.
  const affordable=(run,choice)=>!choice.cost||(run.ctx.money??0)>=choice.cost;
  // The resident on screen: the current speaker, or the last one while the landlord talks.
  function speaker(run){
    for(let i=run.index;i>=0;i--){
      const b=run.beats[i];
      if(!Array.isArray(b))return b.who??run.cast[0];
    }
    return run.cast[0];
  }
  // The standing picture for the current line, under dist: standing/<resident>/<face or outfit>.png.
  // An event that names any face shows standing pictures throughout, so the style never
  // changes mid-conversation; other events return null and keep the usual portrait.
  function figure(run){
    if(!run.standing)return null;
    for(let i=run.index;i>=0;i--){
      const b=run.beats[i];
      if(!Array.isArray(b))return 'standing/'+(b.who??run.cast[0])+'/'+(b.outfit??b.face??'neutral')+'.png';
    }
    return 'standing/'+run.cast[0]+'/neutral.png';
  }
  // The movement to show with the current line: {who, name, fresh}. fresh is true on the line
  // that names it, so it plays once; while the landlord answers, a held pose stays as it ended.
  function act(run){
    for(let i=run.index;i>=0;i--){
      const b=run.beats[i];
      if(!Array.isArray(b))return b.act?{who:b.who??run.cast[0],name:b.act,fresh:i===run.index}:null;
    }
    return null;
  }
  function advance(run){
    if(pending(run)||run.index>=run.beats.length-1)return false;
    run.index++;
    return true;
  }
  function apply(effects,flags,run,s){
    const reactions=[];
    for(const e of effects??[]){
      if(R.once.has(e.type))reactions.push(...R.happen(s,{cast:run.cast,...e,who:e.who??run.cast[0]},run.ctx));
      else for(const who of e.who?[e.who]:run.cast)reactions.push(...R.happen(s,{...e,who},run.ctx));
    }
    Object.assign(s.relations.flags,flags);
    return reactions;
  }
  function commit(run,s){
    if(run.committed)return [];
    run.committed=true;
    const seen=s.relations.seen[run.def.id]??={count:0,last:run.ctx.day};
    seen.count++;
    seen.last=run.ctx.day;
    const reactions=[];
    for(const who of run.cast){
      const p=s.relations.people[who];
      p.lastSeen=Math.max(p.lastSeen,run.ctx.day);
      if(R.meet(s,who,run.ctx.day))reactions.push({who,type:'closer',changes:{affection:1},tags:[],tone:null});
    }
    return [...reactions,...apply(run.def.effects,run.def.flags,run,s)];
  }
  // Confirms choice i of the current line. A second call for the same line does nothing.
  function choose(run,s,i){
    const options=pending(run), b=beat(run);
    if(!options?.[i]||options[i].locked||!affordable(run,options[i]))return null;
    run.answered.add(b);
    const reactions=commit(run,s), option=options[i];
    if(option.cost){
      s.relations.spent+=option.cost;
      run.ctx.money-=option.cost;
    }
    // The answer becomes a fact known to everyone in the scene.
    R.happen(s,{type:'fact',kind:'choice',id:b.id??run.def.id,value:option.key,cast:run.cast,who:run.cast[0]},run.ctx);
    reactions.push(...apply(option.effects,option.flags,run,s));
    // The tug-of-war keeps its own numbers (duel.js).
    if(option.duel&&typeof Duel==='object')for(const op of [].concat(option.duel))reactions.push(...Duel.apply(s,run.cast[0],op,run.ctx.name));
    run.beats.splice(run.index+1,0,...visible(option.scene??[],s,run));
    return reactions;
  }
  // Completes the event at its last line. Returns null while there is more to read or answer.
  function finish(run,s){
    if(run.done||pending(run)||run.index<run.beats.length-1)return null;
    run.done=true;
    return commit(run,s);
  }

  // Returns a list of problems in the definitions. Pass `files` (a Set of paths
  // under dist) to also reject pictures that have not been made yet.
  function validate(defs,{people=Object.keys(R.personas),files=null}={}){
    const errors=[], ids=new Set(), cutNames=new Set();
    const all=new Set(defs.map(def=>def?.id));
    defs.forEach((def,i)=>{
      const bad=message=>errors.push((isText(def?.id)?def.id:'#'+i)+': '+message);
      if(!def||!isText(def.id)||!/^[a-z0-9_]+$/.test(def.id)){bad('id は英小文字・数字・_ で書いてください');return;}
      if(ids.has(def.id))bad('id が重複しています');
      ids.add(def.id);
      const cast=castOf(def);
      if(def.cast&&def.character)bad('cast と character はどちらか一方にしてください');
      if(!Array.isArray(cast)||!cast.length)bad('cast か character が必要です');
      else for(const id of cast)if(!people.includes(id))bad('未設定の住人です: '+id);
      const conditions=(c,label,only)=>{
        if(!c||typeof c!=='object'){bad(label+' はオブジェクトで書いてください');return;}
        for(const [k,v] of Object.entries(c)){
          const rule=Object.hasOwn(subject,k)?subject[k]:!only&&Object.hasOwn(world,k)?world[k]:null;
          if(!rule)bad(label+' に使えない条件です: '+k);
          else if(!rule.ok(v))bad(label+'.'+k+' の書き方が違います');
        }
        for(const id of [...(c.seen??[]),...(c.unseen??[])])if(!all.has(id))bad(label+' が存在しないイベントを参照しています: '+id);
        if(c.friendship!==undefined&&cast.length<2)bad('friendship は二人以上の cast に使います');
      };
      conditions(def.conditions??{},'conditions');
      for(const [id,c] of Object.entries(def.per??{})){
        if(!people.includes(id))bad('per に未設定の住人がいます: '+id);
        conditions(c,'per.'+id,true);
      }
      const effects=(list,label)=>{
        if(list===undefined)return;
        if(!Array.isArray(list)){bad(label+' は配列で書いてください');return;}
        for(const e of list){
          if(!R.types.includes(e?.type)){bad(label+' に未知の type があります: '+e?.type);continue;}
          for(const id of [e.who,e.with,...(e.cast??[]),...(e.witnesses??[])])
            if(id!==undefined&&!people.includes(id))bad(label+' に未設定の住人がいます: '+id);
          if(R.needsWith.has(e.type)&&!e.with)bad(label+' の '+e.type+' には with が必要です');
          if(['promise','keep','break','fact'].includes(e.type)&&!isText(e.id))bad(label+' の '+e.type+' には id が必要です');
          if(e.type==='tell'&&!isText(e.fact))bad(label+' の tell には fact が必要です');
          if(e.type==='lend'&&!(Number.isSafeInteger(e.amount)&&e.amount>0))bad(label+' の lend には amount が必要です');
        }
      };
      const picture=(path,label)=>{
        if(path===undefined)return;
        if(!isText(path))bad(label+' は画像パスで書いてください');
        else if(files&&!files.has(path.split('?')[0]))bad('未制作の画像を参照しています: '+path);
      };
      const scene=(beats,label)=>{
        if(!Array.isArray(beats)){bad(label+' は配列で書いてください');return;}
        beats.forEach((b,n)=>{
          const at=label+'['+n+']';
          if(isText(b))return;
          if(Array.isArray(b)){if(b.length!==2||!b.every(isText))bad(at+' は ["大家","台詞"] の形で書いてください');return;}
          if(!b||!isText(b.text)){bad(at+' に text が必要です');return;}
          if(b.who!==undefined&&!cast.includes(b.who))bad(at+' の話者が cast にいません: '+b.who);
          if(b.player!==undefined&&(!isText(b.player)||b.who||b.choices))bad(at+' の player は大家の台詞だけに使います');
          picture(b.portrait,at+'.portrait');
          for(const k of ['face','outfit']){
            if(b[k]===undefined)continue;
            if(!isText(b[k])||b.player)bad(at+'.'+k+' は住人の台詞に名前で書いてください');
            else picture('standing/'+(b.who??cast[0])+'/'+b[k]+'.png',at+'.'+k);
          }
          if(b.act!==undefined){
            if(!isText(b.act)||b.player)bad(at+'.act は住人の台詞に名前で書いてください');
            else picture('actions/'+(b.who??cast[0])+'/'+b.act+'.webp',at+'.act');
          }
          picture(b.cg,at+'.cg');
          if(b.cut!==undefined){
            if(!isText(b.cut)||!/^[a-z0-9_]+$/.test(b.cut))bad(at+'.cut は英小文字・数字・_ の名前で書いてください');
            else if(cutNames.has(b.cut))bad(at+'.cut の名前が重複しています: '+b.cut);
            else cutNames.add(b.cut);
            if(b.choices)bad(at+' の cut は選択肢のない台詞に付けます');
          }
          if(b.when)conditions(b.when,at+'.when');
          if(b.choices===undefined)return;
          if(!Array.isArray(b.choices)||b.choices.length<2){bad(at+' の choices は二つ以上必要です');return;}
          const keys=new Set();
          b.choices.forEach((c,m)=>{
            const here=at+'.choices['+m+']';
            if(!c||!isText(c.key)||!isText(c.label)){bad(here+' に key と label が必要です');return;}
            if(keys.has(c.key))bad(here+' の key が重複しています');
            keys.add(c.key);
            effects(c.effects,here+'.effects');
            if(c.when)conditions(c.when,here+'.when');
            if(c.cost!==undefined&&!(Number.isSafeInteger(c.cost)&&c.cost>0))bad(here+' の cost は正の整数（円）です');
            if(c.scene!==undefined)scene(c.scene,here+'.scene');
          });
        });
      };
      if(!Array.isArray(def.scene)||!def.scene.length)bad('scene に台詞が必要です');
      else scene(def.scene,'scene');
      effects(def.effects,'effects');
      picture(def.cg,'cg');
      if(def.repeatable!==undefined&&!isBool(def.repeatable))bad('repeatable は true か false です');
      for(const k of ['priority','cooldown'])if(def[k]!==undefined&&!Number.isFinite(def[k]))bad(k+' は数値です');
    });
    return errors;
  }

  const ready=cut=>Object.hasOwn(inserts,cut);
  return {span,matches,available,pick,begin,beat,pending,affordable,speaker,figure,act,advance,choose,finish,validate,extend,cuts,ready};
})();
