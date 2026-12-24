'use strict';
// All sounds are made here with WebAudio; there are no sound files. Nothing plays before the
// first tap or key, and the button in the header (or on the title screen) turns it all off.
// The game does not know about this file: it only watches the room, the period and the walk.
const Sound=(()=>{
  const key='evening-room.sound';
  const indoor={room:'home',entry:'home',ritsu:'home',izakaya:'pub'};

  // How loud each layer is for a room and a light. Kept free of the audio graph for the tests.
  function mix(room,light,talking=false){
    const place=room==='street'?'street':room==='hall'?'hall':indoor[room]??'home';
    const out={
      street:{air:.055,muffled:0,clock:0,murmur:0,birds:1},
      hall:{air:.04,muffled:0,clock:0,murmur:0,birds:.7},
      home:{air:0,muffled:.05,clock:room==='room'?1:0,murmur:0,birds:.12},
      pub:{air:0,muffled:.03,clock:0,murmur:.1,birds:0}
    }[place];
    const quiet=light==='night'?.7:1, under=talking?.55:1;
    return {place,air:out.air*quiet*under,muffled:out.muffled*quiet*under,
      clock:out.clock*under,murmur:out.murmur*under,birds:out.birds*under};
  }
  // What may be heard far away now and then, and how many seconds lie between two of them.
  const distant={
    day:{calls:['sparrow','sparrow','sparrow','train'],gap:[5,13]},
    sunset:{calls:['crow','crow','train','sparrow'],gap:[7,17]},
    night:{calls:['train','bell'],gap:[18,40]}
  };
  // The sprite touches the ground on every other of its four walking frames.
  const footfall=(before,after)=>Math.floor(after)>Math.floor(before)&&Math.floor(after)%2===0;
  // Which short sounds belong to a change between two looks at the game.
  function changes(old,now){
    if(!old)return [];
    const out=[];
    // Waking up the next morning is not a walk through a door.
    if(now.room!==old.room&&now.day===old.day){
      const between=(...rooms)=>rooms.includes(old.room)&&rooms.includes(now.room);
      if(between('street','hall'))out.push('stairs');
      else if(between('street','izakaya'))out.push('slide');
      // The living room and its kitchen have no door between them.
      else if(!between('room','entry'))out.push('door');
    }
    if(now.day!==old.day)out.push('morning');
    else if(now.slot!==old.slot&&now.slot==='evening')out.push('chime');
    if(now.unread>old.unread)out.push('message');
    if(now.wallet>old.wallet||now.debt<old.debt)out.push('coins');
    if(now.knock!==old.knock&&now.knock)out.push('knock');
    if(now.line!==old.line&&now.line&&old.line)out.push('line');
    return out;
  }

  // ---------------------------------------------------------------- the audio graph
  // ctx may be an AudioContext or an OfflineAudioContext (used to measure the levels).
  function build(ctx,rnd=Math.random){
    const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;if(to)g.connect(to);return g;};
    const filter=(type,hz,q,to)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(to);return f;};
    const limit=ctx.createDynamicsCompressor();
    limit.threshold.value=-10;limit.ratio.value=12;limit.attack.value=.003;limit.release.value=.2;
    limit.connect(ctx.destination);
    const master=gain(1,limit), low=filter('highpass',60,.7,gain(1.7,master));
    const near=gain(1,low), far=gain(1,low), music=gain(1,low);
    // Far sounds come back once, softly, from the buildings opposite.
    const echo=ctx.createDelay(1);echo.delayTime.value=.31;
    const wet=gain(.28,filter('lowpass',1500,.5,low));far.connect(echo);echo.connect(wet);
    const loop=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate), data=loop.getChannelData(0);
    let seed=7;
    for(let i=0;i<data.length;i++){seed=seed*16807%2147483647;data[i]=seed/1073741823-1;}
    const hiss=(to,at=ctx.currentTime,offset=0,len=0)=>{
      const s=ctx.createBufferSource();s.buffer=loop;s.loop=true;s.connect(to);s.start(at,offset);
      if(len)s.stop(at+len);
      return s;
    };
    // Two slow waves keep the air from sounding like a machine.
    const sway=(param,hz,depth)=>{const o=ctx.createOscillator(),g=gain(depth);o.frequency.value=hz;o.connect(g);g.connect(param);o.start();};
    const layers={air:gain(0,low),muffled:gain(0,low),murmur:gain(0,low)};
    const breeze=gain(.8,layers.air);sway(breeze.gain,.07,.3);sway(breeze.gain,.19,.15);
    hiss(filter('lowpass',520,.4,breeze));
    hiss(filter('lowpass',170,.5,layers.muffled),undefined,1.3);
    // A room full of people, too low to follow: three voices' worth of noise, each on its own rhythm.
    for(const [hz,rate,at] of [[310,2.3,.4],[520,3.1,1.7],[760,1.7,2.9]]){
      const voice=gain(.5,layers.murmur);
      sway(voice.gain,rate,.3);sway(voice.gain,rate*.31,.2);
      hiss(filter('bandpass',hz,3,voice),undefined,at);
    }
    const shape=(at,peak,len,to,attack=.004)=>{
      const g=gain(0,to);
      g.gain.setValueAtTime(0,at);
      g.gain.linearRampToValueAtTime(peak,at+attack);
      g.gain.exponentialRampToValueAtTime(peak*.001,at+attack+len);
      return g;
    };
    function tone(hz,at,len,peak,to=near,type='sine',slide=0,attack=.004){
      const o=ctx.createOscillator();
      o.type=type;o.frequency.setValueAtTime(hz,at);
      if(slide)o.frequency.exponentialRampToValueAtTime(hz*slide,at+len);
      o.connect(shape(at,peak,len,to,attack));
      o.start(at);o.stop(at+attack+len+.03);
    }
    function burst(hz,q,at,len,peak,to=near,type='bandpass',attack=.003){
      hiss(filter(type,hz,q,shape(at,peak,len,to,attack)),at,rnd()*3,attack+len+.03);
    }
    const about=(v,part)=>v*(1-part+rnd()*2*part);

    let foot=-1;
    const play={
      // Four takes, never the same one twice, each a little different again.
      step(at,surface){
        let k;do k=Math.floor(rnd()*4);while(k===foot);foot=k;
        const [hz,peak,body]={street:[1250,.05,95],hall:[950,.055,120],home:[430,.06,105],pub:[620,.05,110]}[surface];
        burst(about(hz+k*70,.07),1.1,at,.05,about(peak,.2));
        tone(about(body,.08),at,.06,about(peak*.9,.2),near,'sine',.7);
      },
      knock(at){for(const t of [0,.19]){burst(620,2.2,at+t,.07,.22);tone(172,at+t,.1,.15,near,'sine',.8);}},
      door(at){burst(1900,5,at,.03,.07);burst(260,1.2,at+.09,.2,.13,near,'bandpass',.05);tone(82,at+.34,.14,.16,near,'sine',.75);burst(1500,4,at+.36,.03,.09);},
      slide(at){burst(850,.9,at,.42,.075,near,'bandpass',.12);burst(1300,2,at+.5,.05,.09);tone(140,at+.5,.07,.08);},
      stairs(at){for(let i=0;i<4;i++){const t=at+i*.17;burst(1500,2.5,t,.05,.06);tone(about(415,.04),t,.16,.03,near,'triangle');tone(about(968,.04),t,.1,.012);}},
      tap(at){tone(660,at,.05,.08,near,'triangle',.8);},
      line(at){tone(520,at,.045,.06,near,'triangle',.9);},
      coins(at){for(const [t,hz] of [[0,2350],[.07,3130],[.15,2790]]){tone(hz,at+t,.22,.035);tone(hz*1.51,at+t,.12,.014);}},
      message(at){tone(1175,at,.16,.06,near,'triangle');tone(1568,at+.13,.3,.055,near,'triangle');},
      morning(at){for(const t of [.2,.95,1.3])play.sparrow(at+t,.7);},
      // Far away.
      sparrow(at,level=1){
        const n=2+Math.floor(rnd()*3),hz=about(4100,.1);
        for(let i=0;i<n;i++)tone(about(hz,.05),at+i*about(.13,.2),.06,.028*level,far,'sine',i%2?1.25:.78,.012);
      },
      crow(at,level=1){
        const n=2+Math.floor(rnd()*2),hz=about(505,.06);
        for(let i=0;i<n;i++){
          const t=at+i*.62,band=filter('bandpass',1150,1.3,far);
          tone(hz,t,.36,.055*level,band,'sawtooth',.8,.05);
          tone(hz*1.02,t,.34,.03*level,band,'square',.78,.05);
        }
      },
      train(at,level=1){
        const g=shape(at,.1*level,5.5,far,2.4);hiss(filter('lowpass',240,.6,g),at,rnd()*3,8);
        for(let i=0;i<9;i++)for(const t of [0,.13])burst(190,1.4,at+.8+i*.68+t,.07,.055*level*Math.sin(Math.PI*(i+1)/10),far);
      },
      // A bicycle bell in the next street.
      bell(at,level=1){for(const t of [0,.12]){tone(2640,at+t,.5,.011*level,far);tone(3990,at+t,.3,.005*level,far);}},
      // The town loudspeaker as the evening begins. The tune was made for this game.
      chime(at){
        const beat=.62;
        [[0,440],[1,523.25],[2,587.33],[3,698.46],[4.5,587.33],[5,523.25],[6,440],[8,392],[9,440],[10,523.25],[11,392],[12,349.23]].forEach(([b,hz])=>{
          const t=at+.4+b*beat;
          tone(hz,t,1.5,.05,far,'sine',0,.012);tone(hz*2,t,.9,.016,far,'sine',0,.012);tone(hz*3.01,t,.3,.006,far);
        });
      },
      tick(at,odd,level=1){burst(odd?2500:3100,6,at,.022,.075*level);},
      glass(at,level=1){tone(about(2900,.12),at,.12,.035*level);tone(about(4300,.12),at+.01,.07,.015*level);}
    };
    // What Ritsu puts on: eight slow bars with the needle's crackle. Returns how to lift the needle.
    function record(at){
      const out=gain(0,music), tint=filter('lowpass',1900,.6,out), bar=2.7;
      out.gain.setValueAtTime(0,at);out.gain.linearRampToValueAtTime(1,at+.8);
      const nodes=[];
      const note=(hz,t,len,peak,type)=>{
        const o=ctx.createOscillator();
        o.type=type;o.frequency.value=hz;o.connect(shape(t,peak,len,tint,.012));o.start(t);o.stop(t+len+.05);nodes.push(o);
      };
      const midi=n=>440*2**((n-69)/12);
      const chords=[[41,57,60,64],[40,55,59,62],[38,53,57,60],[43,53,59,62],[41,57,60,64],[40,55,59,62],[38,53,57,60],[36,55,59,64]];
      const tune=[[0,76],[1.5,72],[2.5,74],null,[0,71],[1,67],[2.5,69],null,[0,72],[1.5,69],[3,65],null,[0,67],[2,71],null,
        [0,76],[1,79],[2.5,76],null,[0,74],[1.5,71],[3,67],null,[0,69],[1.5,72],[2.5,71],null,[0,72]];
      chords.forEach((notes,i)=>{
        const t=at+1.2+i*bar;
        note(midi(notes[0]),t,bar*.9,.075,'triangle');
        for(const half of [0,bar/2])notes.slice(1).forEach((n,j)=>note(midi(n),t+half+j*.022,bar*.42,.024,'triangle'));
      });
      let i=0;
      for(const step of tune){if(!step){i++;continue;}note(midi(step[1]),at+1.2+i*bar+step[0]*bar/4,.95,.045,'sine');}
      const length=1.2+chords.length*bar+1;
      nodes.push(hiss(filter('highpass',2600,.4,gain(.0035,out)),at,.5,length));
      for(let t=.1;t<length-.3;t+=about(.21,.8))burst(about(3200,.3),3,at+t,.008,about(.02,.6),out);
      out.gain.setValueAtTime(1,at+length-1);out.gain.linearRampToValueAtTime(0,at+length);
      return {until:at+length,stop(){
        const t=ctx.currentTime;
        out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(0,t,.12);
        for(const n of nodes)try{n.stop(t+.7);}catch{}
      }};
    }
    const set=(m,slow=.5)=>{for(const k of ['air','muffled','murmur'])layers[k].gain.setTargetAtTime(m[k],ctx.currentTime,slow);};
    return {ctx,master,play,record,set};
  }

  const pure={mix,distant,footfall,changes,build};
  const Context=globalThis.AudioContext??globalThis.webkitAudioContext;
  if(typeof document==='undefined'||!Context||!apartment)return pure;

  // ---------------------------------------------------------------- watching the game
  let on=true;
  try{on=localStorage.getItem(key)!=='off';}catch{}
  let sound=null, old=null, phase=0, faraway=0, tick=0, odd=false, glass=0, playing=null, chosen=null, knocks=0, wasDoor=null, wasOpen=false;

  const icon='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8H3Z"/><path class="on" d="M13 7.5a3.6 3.6 0 0 1 0 5M15.4 5.2a6.8 6.8 0 0 1 0 9.6"/><path class="off" d="m13.2 8 4 4m0-4-4 4"/></svg>';
  const buttons=[];
  function button(place,text){
    const b=document.createElement('button');
    b.type='button';b.className='sound-toggle';b.innerHTML=icon+(text?'<span></span>':'');
    b.onclick=()=>choose(!on);
    place(b);buttons.push(b);
  }
  function label(){
    for(const b of buttons){
      b.setAttribute('aria-pressed',String(on));
      b.setAttribute('aria-label',on?'音を消す':'音を出す');
      const text=b.querySelector('span');if(text)text.textContent=on?'音：あり':'音：なし';
    }
  }
  function choose(value){
    on=value;
    try{localStorage.setItem(key,on?'on':'off');}catch{}
    label();
    if(sound)sound.master.gain.setTargetAtTime(on?1:0,sound.ctx.currentTime,.05);
    if(on)wake();else setTimeout(rest,400);
  }
  // Browsers allow sound only after the player has touched the page.
  function wake(){
    if(!on||document.hidden)return;
    if(!sound){
      try{sound=build(new Context());}catch{return;}
      sound.master.gain.value=0;sound.master.gain.setTargetAtTime(1,sound.ctx.currentTime,.4);
      faraway=sound.ctx.currentTime+2;old=null;
    }
    if(sound.ctx.state!=='running')sound.ctx.resume().catch(()=>{});
  }
  function rest(){if(sound&&(!on||document.hidden)&&sound.ctx.state==='running')sound.ctx.suspend().catch(()=>{});}
  for(const kind of ['pointerup','keydown'])window.addEventListener(kind,wake,true);
  document.addEventListener('visibilitychange',()=>document.hidden?rest():sound&&wake());
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('button');
    if(!sound||!on||!b||b===act||b===next202||b.dataset.dir)return;
    sound.play.tap(sound.ctx.currentTime);
  },true);

  const talking=()=>call202.open;
  function look(){
    // A knock is a talk that opened at a door, or a door nobody answered.
    if((call202.open&&!wasOpen&&conversation&&(room==='hall'||room==='entry')&&p.dir==='up'&&spot()?.[0].match(/^(knock|visit)/))
      ||(doorNotice&&doorNotice!==wasDoor))knocks++;
    wasOpen=call202.open;wasDoor=doorNotice;
    return {room,day:game.day,slot:World.slot(game).id,debt:game.debt,wallet:World.balance(game,rentTotal),
      unread:Phone.ids.reduce((n,id)=>n+Phone.unread(game.phone[id]),0),knock:knocks,
      line:conversation?conversation.who+conversation.kind+conversation.index:''};
  }
  function stopRecordTune(){playing?.stop();playing=null;}
  function watch(){
    requestAnimationFrame(watch);
    if(!sound||sound.ctx.state!=='running')return;
    const now=sound.ctx.currentTime, light=World.light(game.minute);
    const seen=look(), levels=mix(room,light,talking());
    // The title screen hides the hall, so only the air is heard there.
    const title=!!$('#start-menu')?.open||$('#intro').open;
    for(const name of changes(old,seen)){
      // The loudspeaker carries outdoors only.
      if(name==='chime'&&levels.birds<.5)continue;
      sound.play[name](now+.01);
    }
    if(!old||old.room!==seen.room)tick=now+.4;
    old=seen;
    sound.set(levels);
    if(p.moving&&footfall(phase,p.phase))sound.play.step(now,levels.place);
    phase=p.phase;
    if(recordStart!==chosen){
      chosen=recordStart;
      // The needle goes down once she has picked one.
      if(chosen!==null){stopRecordTune();playing=sound.record(now+1.6);}
    }
    if(playing&&(room!=='ritsu'||now>playing.until))stopRecordTune();
    if(levels.clock&&now>tick-.1){if(tick<now)tick=now;sound.play.tick(tick,odd=!odd,levels.clock);tick+=1;}
    if(levels.murmur&&now>glass){if(glass)sound.play.glass(now,1);glass=now+3+Math.random()*7;}
    if(now>faraway){
      const {calls,gap}=distant[light];
      if(levels.birds>.1&&!title)sound.play[calls[Math.floor(Math.random()*calls.length)]](now+.05,levels.birds);
      faraway=now+gap[0]+Math.random()*(gap[1]-gap[0]);
    }
  }
  const style=document.createElement('style');
  style.textContent=`.sound-toggle{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:40px}
.sound-toggle[aria-pressed=true] .off,.sound-toggle[aria-pressed=false] .on{display:none}
.start-card .sound-toggle{justify-self:center;min-height:40px;padding:0 14px;background:none;border-color:#6b5560;color:#d5bdad;font-size:.85rem}`;
  document.head.append(style);
  button(b=>$('.top-actions').append(b));
  if($('#start-menu .start-actions'))button(b=>$('#start-menu .start-actions').after(b),true);
  label();
  requestAnimationFrame(watch);
  return {...pure,get on(){return on;},get context(){return sound?.ctx??null;},get master(){return sound?.master??null;},choose};
})();
