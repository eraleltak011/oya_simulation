'use strict';
// Phone controls: the map fills the screen, a stick appears under the thumb, and a tap walks
// to that place. Used on touch screens; ?ui=touch or ?ui=classic chooses by hand and is kept.
// The keyboard and the old buttons keep working, and the walking itself stays in index.html:
// this file only says which way to go, through the same `keys` the buttons use.
const Touch=(()=>{
  const key='evening-room.ui';
  let choice=null;
  try{
    const asked=new URLSearchParams(location.search).get('ui');
    if(asked==='touch'||asked==='classic')localStorage.setItem(key,asked);
    choice=localStorage.getItem(key);
  }catch{}
  const on=choice?choice==='touch':typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
  // Which way the stick points: the stronger axis, or nothing inside the dead zone.
  const heading=(dx,dy,dead=14)=>Math.hypot(dx,dy)<dead?null:Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
  // The next step toward a goal: along the longer side first, the other one while that is blocked.
  function step(from,goal,blocked){
    const dx=goal.x-from.x,dy=goal.y-from.y,near=6;
    if(Math.abs(dx)<near&&Math.abs(dy)<near)return null;
    const wide=Math.abs(dx)>=Math.abs(dy);
    const first=wide?(dx>0?'right':'left'):(dy>0?'down':'up');
    const second=wide?(Math.abs(dy)<near?null:dy>0?'down':'up'):(Math.abs(dx)<near?null:dx>0?'right':'left');
    return blocked===first?second:first;
  }
  if(!on||typeof document==='undefined')return {on:false,heading,step};

  document.body.classList.add('touch-ui');
  const stick=document.createElement('div');
  stick.id='stick';stick.hidden=true;
  document.body.append(stick);
  const more=document.createElement('button');
  more.textContent='その他';
  more.onclick=()=>document.body.classList.toggle('touch-more');
  $('#life nav').append(more);

  // The view is as tall as the screen; rooms smaller than it sit in the middle (cameraTick).
  function fit(){VH=Math.round(VW*Math.min(2.4,Math.max(.5,innerHeight/innerWidth)));syncCanvas();camera.ready=false;}
  fit();
  addEventListener('resize',fit);

  let drag=null, goal=null, stuck=0, blocked=null, lastAt=null;
  const stop=()=>{goal=null;blocked=null;stuck=0;keys.delete('goal');};
  const toWorld=e=>{
    const r=cv.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width*VW/mapZoom+camera.x,y:(e.clientY-r.top)/r.height*VH/mapZoom+camera.y};
  };
  const inside=(x,y,[l,t,r,b],pad=0)=>x>=l-pad&&x<=r+pad&&y>=t-pad&&y<=b+pad;
  cv.addEventListener('pointerdown',e=>{
    if(modalOpen()||drag)return;
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    stop();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  });
  cv.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,d=heading(dx,dy);
    if(d&&!drag.moved){drag.moved=true;stick.hidden=false;stick.style.left=drag.x+'px';stick.style.top=drag.y+'px';}
    if(!drag.moved)return;
    const far=Math.hypot(dx,dy)||1,reach=Math.min(far,36);
    stick.style.setProperty('--dx',dx/far*reach+'px');stick.style.setProperty('--dy',dy/far*reach+'px');
    if(d)keys.set('stick',d);else keys.delete('stick');
  });
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(kind,e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const tapped=kind==='pointerup'&&!drag.moved;
    drag=null;stick.hidden=true;keys.delete('stick');
    if(!tapped||modalOpen())return;
    // A tap walks there. On a marked place or a resident it also does what the button would.
    const at=toWorld(e), place=layout[room].spots.find(s=>inside(at.x,at.y,s.slice(3),18));
    const person=[tamaki,ritsu,...Guests.here().map(g=>({x:g.at[0],y:g.at[1]}))].some(n=>Math.abs(at.x-n.x)<45&&at.y>n.y-125&&at.y<n.y+25);
    goal=place?{x:clamp(at.x,place[3]+4,place[5]-4),y:clamp(at.y,place[4]+4,place[6]-4),act:true}:{...at,act:person};
    stuck=0;blocked=null;lastAt=null;
  });
  // In a talk, tapping the text or the picture goes on, like the button does.
  const copy=document.querySelector('#call202 .talk-copy');
  for(const part of [copy,$('#illustration')])part.addEventListener('click',()=>{if(!next202.hidden)next202.click();});
  new MutationObserver(()=>copy.classList.toggle('more',!next202.hidden)).observe(next202,{attributes:true,attributeFilter:['hidden']});
  copy.classList.toggle('more',!next202.hidden);
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  for(const b of document.querySelectorAll('.pad button'))b.addEventListener('contextmenu',e=>e.preventDefault());

  function tick(){
    requestAnimationFrame(tick);
    if(!goal)return;
    if(modalOpen()||keys.has('stick')){stop();return;}
    const arrive=()=>{const g=goal;stop();if(g.act&&spot()&&!act.disabled)act.click();};
    // Near enough to a resident to talk: no need to walk into her.
    if(goal.act&&spot()&&Math.hypot(goal.x-p.x,goal.y-p.y)<70){arrive();return;}
    if(lastAt&&Math.hypot(p.x-lastAt.x,p.y-lastAt.y)<.2){
      if(++stuck>8){
        if(blocked){arrive();return;}
        blocked=keys.get('goal');stuck=0;
      }
    }else stuck=0;
    lastAt={x:p.x,y:p.y};
    const d=step(p,goal,blocked);
    if(!d){arrive();return;}
    keys.set('goal',d);
  }
  requestAnimationFrame(tick);
  return {on:true,heading,step,stop,walkTo:(x,y,act=false)=>{goal={x,y,act};stuck=0;blocked=null;lastAt=null;}};
})();
