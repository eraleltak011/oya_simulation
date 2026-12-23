'use strict';
// Developer screen for reading scripts and checking pictures. Events play on a copy of the
// game and never touch the save; only the two セーブ buttons at the top do, after asking. To show the デバッグ button, set DEBUG_MODE to true,
// or open the page once with ?debug=1 on the device (?debug=0 turns it off again).
const DEBUG_MODE=false;
(()=>{
  const key='evening-room.debug';
  let on=DEBUG_MODE;
  try{
    const asked=new URLSearchParams(location.search).get('debug');
    if(asked==='1')localStorage.setItem(key,'1');
    if(asked==='0')localStorage.removeItem(key);
    on=on||localStorage.getItem(key)==='1';
  }catch{}
  if(!on||!apartment)return;

  const R=Relationships;
  const statNames={affection:'親しさ',trust:'信頼',love:'恋愛',obedience:'服従',sway:'彼女の主導',jealousy:'嫉妬',clingy:'甘え',stress:'ストレス'};
  const standing={neutral:'通常',worried:'困り顔',flustered:'照れ・驚き',bashful:'恥じらい',cold:'冷静',jealous:'嫉妬',
    apron:'エプロン',maid:'メイド服',swimsuit:'水着',lace:'下着'};
  const outfits=['apron','maid','swimsuit','lace'];
  const happenings={closer:'親しくなった',moment:'距離が縮まった',kindness:'頼みを聞いた',refusal:'断った',honesty:'正直に話した',
    evasion:'ごまかした',covered:'立て替えた',lent:'貸した',insisted:'自分で払わせた',pressured:'頼みを聞かせた',
    overreach:'断られた',relented:'やめて謝った',led:'彼女に乗せられた',yielded:'自分から従った',resisted:'彼女の誘いをかわした',promise:'約束した',promise_kept:'約束を守った',group:'みんなで過ごした',
    date:'デートした',dating:'交際を始めた',consented:'合意した',disclosed:'打ち明けた'};
  const name=id=>id==='landlord'?'大家':RentLedger.rooms[residents[id].number].name;
  const make=(tag,props,...children)=>{
    const node=Object.assign(document.createElement(tag),props);
    node.append(...children);
    return node;
  };

  document.head.append(make('style',{textContent:`
#debug{width:min(96vw,560px);max-height:94dvh;overflow:auto;padding:14px;text-align:left}
#debug h2{font-size:1.3rem}#debug h3{font-size:1rem;color:var(--accent);margin:16px 0 6px}
#debug header{display:flex;justify-content:space-between;align-items:center;gap:8px}
#debug button{min-height:36px;padding:4px 10px;font-size:.85rem}
#debug .sub{font-size:.8rem;color:var(--muted);margin:4px 0}
#debug-state .who{display:flex;flex-wrap:wrap;gap:5px 10px;align-items:center;font-size:.8rem;background:#362e39;border-radius:5px;padding:7px 9px;margin-bottom:6px}
#debug-state strong{flex-basis:100%}#debug-state label{display:flex;align-items:center;gap:4px}
#debug input[type=number]{width:3.4em;background:#362e39;color:var(--ink);border:1px solid #675463;border-radius:4px;padding:3px}
#debug-events{list-style:none;padding:0;margin:0;display:grid;gap:6px}
#debug-events li{background:#362e39;border-radius:5px;padding:7px 9px;display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center}
#debug-events small{color:var(--muted);display:block;font-size:.74rem;word-break:break-all}
#debug-events span{display:flex;gap:5px}
#debug pre{white-space:pre-wrap;word-break:break-word;font:.8rem/1.6 ui-monospace,monospace;background:#1f1c24;border-radius:5px;padding:9px;max-height:46dvh;overflow:auto;margin:6px 0}
#debug-figures{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}
#debug-figures figure{margin:0;background:#362e39;border-radius:5px;padding:4px;text-align:center;font-size:.72rem}
#debug-figures img{width:100%;aspect-ratio:2/3;object-fit:cover;object-position:center 40%;image-rendering:pixelated;display:block}
#debug-figures img.close{object-position:center top}`}));

  const panel=make('dialog',{id:'debug'});
  panel.innerHTML=`<header><h2>デバッグ</h2><button id="debug-close">閉じる</button></header>
<p class="sub">ここで再生したイベントや数値の変更は、セーブに影響しません。</p>
<h3>街のマップ</h3><p><button id="debug-map"></button> <span class="sub">セーブはそのまま。切り替えると読み込み直します。</span></p>
<h3>セーブ</h3><p><button id="debug-title">スタートメニューへ</button> <button id="debug-newgame">セーブを消して最初から</button></p>
<h3>仮の状態</h3><div id="debug-state"></div>
<p><button id="debug-reset">セーブの状態に戻す</button></p>
<h3>イベント</h3><ul id="debug-events"></ul>
<h3>攻守の試作（環）</h3><p class="sub">本番のセーブをそのまま書き換えます。夜に部屋で話すと誘惑、夕方に部屋で話すと追い込み（貸しが要る）。</p>
<p id="debug-duel" class="sub"></p><p id="debug-duel-set"></p><ul id="debug-slots"></ul>
<h3>差し込み口</h3><p class="sub" id="debug-local"></p><ul id="debug-cuts"></ul>
<h3>結果の記録</h3><pre id="debug-log">（イベントを再生すると、選択と数値の変化がここに出ます）</pre>
<h3>台本</h3><p><button id="debug-all">全イベントの台本</button> <button id="debug-copy">コピー</button></p><pre id="debug-script">（イベントの「台本」を押すと表示します）</pre>
<h3>立ち絵</h3><p id="debug-faces"></p><div id="debug-figures"></div>`;
  document.body.append(panel);
  const part=id=>panel.querySelector('#'+id);

  // The copy of the game that debug events play on.
  let state;
  function reset(){
    state=structuredClone(game);
    renderState();
    renderEvents();
  }
  function renderState(){
    part('debug-state').replaceChildren(...World.people.map(id=>{
      const p=state.relations.people[id];
      const number=k=>{
        const input=make('input',{type:'number',min:0,max:100,value:R.stat(state,id,k)});
        input.onchange=()=>{
          const n=Math.max(0,Math.min(100,Math.round(Number(input.value)||0)));
          input.value=n;
          if(k==='affection')state.bonds[id].points=n;else p[k]=n;
        };
        return make('label',{},statNames[k],input);
      };
      const tick=(k,label)=>{
        const input=make('input',{type:'checkbox',checked:p[k]});
        input.onchange=()=>{
          if(k==='dating')R.happen(state,{type:input.checked?'date_start':'date_end',who:id});
          else p.consent=input.checked;
          renderState();
        };
        return make('label',{},input,label);
      };
      return make('div',{className:'who'},make('strong',{textContent:name(id)}),
        ...Object.keys(statNames).map(number),tick('dating','交際'),tick('consent','複数交際に合意'));
    }));
  }

  // Everything an event can say, with every branch, as plain text.
  const brief=v=>JSON.stringify(v).replace(/"/g,'');
  function script(def){
    const cast=def.cast??[def.character];
    const out=['■ '+(def.title??'')+'　['+def.id+']','登場：'+cast.map(name).join('、')+'　条件：'+brief(def.conditions??{})
      +(def.repeatable?'　再発：'+(def.cooldown??1)+'日後から':'')];
    const lines=(beats,pad)=>{
      for(const b of beats){
        if(Array.isArray(b)){out.push(pad+b[0]+'「'+b[1]+'」');continue;}
        const o=typeof b==='string'?{text:b}:b;
        const pose=o.outfit?standing[o.outfit]??o.outfit:o.face?standing[o.face]??o.face:'';
        const move=o.act?'〔'+(residentActs[o.who??cast[0]]?.[o.act]?.label??o.act)+'〕':'';
        out.push(pad+(o.player??name(o.who??cast[0]))+(pose?'（'+pose+'）':'')+move+'「'+o.text+'」'+(o.when?'　※'+brief(o.when):''));
        for(const c of o.choices??[]){
          out.push(pad+'　▶ '+c.label+(c.cost?'　−'+c.cost+'円':'')+(c.when?'　※'+brief(c.when):'')
            +((c.effects??[]).length?'　→ '+c.effects.filter(e=>e.type!=='fact').map(e=>(happenings[e.type]??e.type)+(e.shame?'・恥ずかしさ'+e.shame:'')).join('、'):''));
          lines(c.scene??[],pad+'　　　');
        }
      }
    };
    lines(def.scene,'');
    if((def.effects??[]).length)out.push('完了時 → '+def.effects.map(e=>happenings[e.type]??e.type).join('、'));
    return out.join('\n');
  }
  const log=text=>{
    const box=part('debug-log');
    box.textContent=(box.dataset.used?box.textContent+'\n':'')+text;
    box.dataset.used='1';
    box.scrollTop=box.scrollHeight;
  };
  function describe(reactions){
    return reactions.filter(r=>r.type!=='fact'&&r.type!=='tell'&&r.type!=='bond').map(r=>{
      const changes=Object.entries(r.changes??{}).map(([k,n])=>(statNames[k]??k)+(n>0?'+':'')+n).join(' ');
      return name(r.who)+'：'+(happenings[r.type]??r.type)+(changes?'（'+changes+'）':'')+(r.tone?' 反応:'+r.tone:'');
    }).join('　')||'（数値の変化なし）';
  }

  // Plays a definition in the real talk dialog, ignoring its conditions.
  let returning=false;
  function play(def){
    const cast=def.cast??[def.character], c=def.conditions??{};
    const first=v=>Array.isArray(v)?v[0]:v;
    const ctx={day:state.day,minute:state.minute,trigger:first(c.trigger)??'talk',location:first(c.location)??'hall',
      who:cast[0],period:Math.max(2,World.calendar(state).period),rent:'unpaid',money:10000000};
    const event=Events.begin(def,state,ctx);
    if(!event){log(def.id+'：今の仮の状態では表示できる台詞がありません（条件付きの台詞だけのイベントです）。');return;}
    log('▼ '+def.id);
    returning=true;
    panel.close();
    conversation={who:cast[0],kind:'event',index:0,event,state,
      onResult(reactions,choice){log((choice?'　選択「'+choice.label+'」 ':'　完了 ')+describe(reactions));}};
    updateTalk();
    call202.showModal();
  }
  call202.addEventListener('close',()=>{
    if(!returning)return;
    returning=false;
    renderState();
    renderEvents();
    panel.showModal();
  });

  function renderEvents(){
    renderCuts();
    renderDuel();
    part('debug-events').replaceChildren(...relationshipEvents.map(def=>{
      const seen=state.relations.seen[def.id]?.count??0;
      const start=make('button',{textContent:'再生'}), text=make('button',{textContent:'台本'});
      start.onclick=()=>play(def);
      text.onclick=()=>{part('debug-script').textContent=script(def);part('debug-script').scrollIntoView({block:'nearest'});};
      return make('li',{},
        make('div',{},make('strong',{textContent:(def.title??def.id)+'　'+(def.cast??[def.character]).map(name).join('・')}),
          make('small',{textContent:def.id+(seen?'　仮の状態で既読 '+seen+'回':'')})),
        make('span',{},start,text));
    }));
  }
  part('debug-all').onclick=()=>{part('debug-script').textContent=relationshipEvents.map(script).join('\n\n');};
  part('debug-copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(part('debug-script').textContent);part('debug-copy').textContent='コピーしました';}
    catch{part('debug-copy').textContent='コピーできません';}
  };
  part('debug-reset').onclick=reset;
  part('debug-close').onclick=()=>panel.close();
  // The trial numbers of the tug-of-war, on the real save, and every cut it can reach.
  function renderDuel(){
    const who='tamaki', p=Duel.view(game,who);
    part('debug-duel').textContent='理性 '+Duel.reason(game)+'　余裕 '+p.poise+'　貸し '+p.credit+'　痴女 '+p.pace+'　服従 '+p.obey
      +'　渡した権利：'+(Duel.rights.slice(0,p.rights).join('・')||'なし');
    const set=(label,change)=>{const b=make('button',{textContent:label});
      b.onclick=()=>{change(Duel.of(game,who),game.duel);saveWorld();renderStats();renderDuel();};return b;};
    part('debug-duel-set').replaceChildren(
      set('理性を0に',(p,d)=>{d.reason=0;}),set('理性を100に',(p,d)=>{d.reason=100;}),set('余裕を0に近く',p=>{p.poise=10;}),
      set('貸し＋1',p=>{p.credit++;}),set('痴女＋1',p=>{p.pace=Math.min(Duel.stages.attack,p.pace+1);}),
      set('服従＋1',p=>{p.obey=Math.min(Duel.stages.press,p.obey+1);}),
      set('今日もう一度会えるようにする',p=>{p.met=0;p.pressed=0;}),
      set('試作の数字を消す',()=>{delete game.duel;}));
    part('debug-slots').replaceChildren(...Duel.slots(game,who).map(x=>{
      const again=make('button',{textContent:'回想'});
      again.onclick=()=>play({id:'recall_'+x.cut,title:'回想',cast:[who],scene:[{text:'……',cut:x.cut},['大家','（——そこから先は、二人だけの話だ。）']]});
      return make('li',{className:'sub'},x.cut+'　'+(x.seen?'回収済み':'未回収')+'　'+(Events.ready(x.cut)?'追加あり':'暗転のみ')+'　'+x.hint+'　',again);
    }));
  }
  // Where a scene fades out, and whether this device has extra lines to continue it.
  function renderCuts(){
    part('debug-local').textContent=LocalScenes.on()
      ?'ローカルの追加場面：読み込み '+LocalScenes.loaded().length+' 件（dist/local/scenes.js）'
      :'ローカルの追加場面：オフ（?local=1 で開くと dist/local/scenes.js を探します）';
    part('debug-cuts').replaceChildren(...Events.cuts(relationshipEvents).map(c=>
      make('li',{className:'sub'},c.cut+'　'+(c.ready?'追加あり':'暗転のみ')+'　（'+c.event+'）')));
  }
  part('debug-title').onclick=()=>{panel.close();StartMenu.open();};
  // The two towns share one save; the choice is kept on this device.
  part('debug-map').textContent=Street.name==='town'?'新しい街を使用中 → 元の街に戻す':'元の街を使用中 → 新しい街に切り替える';
  part('debug-map').onclick=()=>{
    try{localStorage.setItem('evening-room.map',Street.name==='town'?'classic':'town');}catch{}
    const url=new URL(location.href);url.searchParams.delete('map');location.replace(url);
  };
  part('debug-newgame').onclick=()=>{
    if(confirm('セーブデータを消して、最初から始めます。元に戻せません。よろしいですか？'))StartMenu.restart('new');
  };

  // Every standing picture, and a walk through them in the real talk dialog.
  part('debug-faces').replaceChildren(...World.people.map(id=>{
    const button=make('button',{textContent:name(id)+'の表情と衣装を会話枠で見る'});
    button.onclick=()=>play({id:'debug_faces_'+id,title:'立ち絵の確認',cast:[id],
      scene:[...Object.entries(standing).map(([key,label])=>({text:label+'（'+key+'）',[outfits.includes(key)?'outfit':'face']:key})),
        ...Object.entries(residentActs[id]??{}).map(([key,a])=>({text:'動き：'+a.label+'（'+key+'）',act:key}))]});
    return button;
  }),' ');
  part('debug-figures').replaceChildren(...World.people.flatMap(id=>[
    make('figure',{},make('img',{src:residents[id].portrait,alt:'',className:'close',loading:'lazy'}),name(id)+' 顔アップ'),
    ...Object.entries(standing).map(([key,label])=>
      make('figure',{},make('img',{src:'standing/'+id+'/'+key+'.png',alt:'',loading:'lazy'}),name(id)+' '+label))
  ]));

  const open=make('button',{id:'debug-open',textContent:'デバッグ'});
  open.onclick=()=>{
    if(modalOpen()||trial)return;
    clear();
    reset();
    panel.showModal();
  };
  $('#life nav').append(open);
})();
