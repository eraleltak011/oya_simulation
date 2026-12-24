'use strict';
// People walking through the town. They cannot be talked to and never block the way.
// The art is a stand-in, to try out the movement: the landlord's own walking sheet in other
// colours. To use a drawn person instead, give a look its own `sheet` (see `looks`).
const Passersby=(()=>{
  // Where they walk, in the coordinates of street-town.js. An end inside the picture is a door.
  // `when` lists the periods a route is used in; without it, all day.
  const out=2650, back=-74;
  const routes=[
    {name:'north',path:[[back,587],[out,587]]},
    {name:'south',path:[[back,1212],[out,1212]]},
    {name:'river',path:[[back,192],[out,192]],when:['morning','day','evening']},
    {name:'park',path:[[back,192],[2190,192],[2190,587],[out,587]],when:['day','evening']},
    {name:'mart',path:[[out,1212],[700,1212],[656,1208]]},
    {name:'clothes',path:[[back,587],[1500,587],[1500,566]],when:['day','evening']},
    {name:'pub',path:[[925,1500],[925,587],[706,587],[702,576]],when:['evening','night']},
    {name:'bath',path:[[out,1212],[1730,1212],[1730,587],[306,587],[305,574]],when:['evening','night']},
    {name:'home',path:[[925,1500],[925,776],[back,776]],when:['evening','night']}
  ];
  const crowd={morning:4,day:5,evening:6,night:2};
  // Hair, top and trousers. Muted, so that the residents stay the ones who catch the eye.
  // A look may be a finished picture instead: {sheet:'people/suzu-walk.webp'}, four walking
  // frames across and down, left, right, up from the top, like the landlord's. It is shown as
  // it is. Looks of both kinds can be mixed, and the list may grow or shrink.
  const looks=[
    {hair:[104,72,54],top:[74,88,116],legs:[150,132,104]},
    {hair:[158,154,150],top:[104,112,84],legs:[78,72,74]},
    {hair:null,top:[196,192,184],legs:[62,62,72]},
    {hair:[126,96,66],top:[176,138,72],legs:[70,84,112]},
    {hair:[70,54,50],top:[84,122,118],legs:[92,82,74]},
    {hair:null,top:[122,86,92],legs:[112,108,100]}
  ];
  const lengthOf=path=>path.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(x-path[i][0],y-path[i][1]),0);
  // The place and heading after walking `far` along a path.
  function along(path,far){
    for(let i=0;i<path.length-1;i++){
      const [x,y]=path[i],dx=path[i+1][0]-x,dy=path[i+1][1]-y,n=Math.hypot(dx,dy);
      if(far<=n||i===path.length-2){
        const t=Math.min(1,far/n);
        return {x:x+dx*t,y:y+dy*t,dir:Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')};
      }
      far-=n;
    }
  }
  const open=slot=>routes.filter(r=>!r.when||r.when.includes(slot));
  // Whether two figures, given by their feet, would cover each other on the screen.
  const covers=(a,b)=>Math.abs(a.x-b.x)<62&&Math.abs(a.y-b.y)<130;
  const passes=(path,spot)=>{
    for(let far=0,n=lengthOf(path);far<=n;far+=20)if(covers(along(path,far),spot))return true;
    return false;
  };
  // Someone new. `midway` puts them on the way already, for when the player arrives.
  // `residents` keep their places to themselves: nobody takes a way that leads past them.
  // `clear` lists the feet nobody should appear on top of.
  function person(slot,rnd,{taken=[],midway=false,residents=[],clear=[]}={}){
    const pick=list=>list[Math.floor(rnd()*list.length)];
    const free=looks.map((_,i)=>i).filter(i=>!taken.includes(i));
    const ways=open(slot).filter(r=>!residents.some(spot=>passes(r.path,spot)));
    if(!ways.length)return null;
    let path,length,far=0;
    for(let i=0;i<20;i++){
      const route=pick(ways);
      path=rnd()<.5?route.path:[...route.path].reverse();
      length=lengthOf(path);
      if(!midway)break;
      far=rnd()*length*.9;
      if(!clear.some(spot=>covers(along(path,far),spot)))break;
      far=0;
    }
    return {look:pick(free.length?free:[0]),path,length,far,
      pace:66+rnd()*26,phase:rnd()*4,wait:midway?0:1+rnd()*7,held:0,moving:true};
  }
  // One moment later. With the landlord in their way people stop at a distance, and turn back
  // if he stays there. Passing behind or in front of him they keep walking: nobody ever stands
  // still where the two pictures would overlap.
  function walk(who,dt,near){
    if(who.wait>0){who.wait-=dt;return who;}
    who.moving=true;
    if(near){
      const at=along(who.path,who.far), level=at.dir==='left'||at.dir==='right';
      const ahead={left:at.x-near.x,right:near.x-at.x,up:at.y-near.y,down:near.y-at.y}[at.dir];
      const beside=level?Math.abs(near.y-at.y)<26:Math.abs(near.x-at.x)<34;
      const stop=level?92:160, reach=level?64:132;
      if(beside&&ahead>reach&&ahead<stop){
        who.held+=dt;
        if(who.held<1.8){who.moving=false;return who;}
        who.path=[...who.path].reverse();who.far=who.length-who.far;who.held=0;
      }else if(!beside||ahead>=stop)who.held=0;
    }
    const n=who.pace*dt;
    who.far+=n;who.phase+=n/20;
    return who;
  }
  // Fading in and out only at a door; the edges of the picture are out of sight.
  function shown(who){
    if(who.wait>0||who.far>=who.length)return 0;
    const inside=([x])=>x>0&&x<2576, close=34;
    let a=1;
    if(inside(who.path[0])&&who.path[0][1]<1449)a=Math.min(a,who.far/close);
    if(inside(who.path.at(-1))&&who.path.at(-1)[1]<1449)a=Math.min(a,(who.length-who.far)/close);
    return Math.max(0,Math.min(1,a));
  }

  // Repaints one pixel of the sheet. `part` is how far down the figure it is, from 0 to 1.
  function repaint(r,g,b,part,look){
    const light=r*.3+g*.59+b*.11, warm=r?(r-b)/r:0;
    if(light<34)return null; // the outline
    const key=warm>.42&&light>45&&part>.62&&part<.72; // the key ring on his belt is the landlord's alone
    if(!key&&warm>.2&&r>125&&part<.82&&(part<.62||light>95))return null; // skin
    if(part>=.82||(part>.72&&light>125))return null; // shoes
    const [want,usual]=part<.437?[look.hair,70]:part<.635?[look.top,112]:[look.legs,72];
    if(!want)return null;
    const k=key?.8:light/usual;
    return want.map(v=>Math.max(0,Math.min(255,Math.round(v*(k>1?1+(k-1)*.7:k)))));
  }
  const sheets=[];
  function sheet(pic,i){
    if(sheets[i])return sheets[i];
    if(looks[i].sheet){
      const own=sheets[i]=new Image();
      own.src=looks[i].sheet;
      return own;
    }
    const canvas=document.createElement('canvas');
    canvas.width=pic.naturalWidth;canvas.height=pic.naturalHeight;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    g.drawImage(pic,0,0);
    const cell=canvas.height/4, image=g.getImageData(0,0,canvas.width,canvas.height), d=image.data;
    for(let o=0;o<d.length;o+=4){
      if(!d[o+3])continue;
      const y=Math.floor(o/4/canvas.width);
      const next=repaint(d[o],d[o+1],d[o+2],y%cell/cell,looks[i]);
      if(next)[d[o],d[o+1],d[o+2]]=next;
    }
    g.putImageData(image,0,0);
    return sheets[i]=canvas;
  }

  // Where the residents in the street are while this period lasts.
  const residentsHere=()=>World.people.filter(present).flatMap(id=>{
    const [x,y]=Street.meet[id];
    return [{x,y},{x:actors[id].x,y:actors[id].y}];
  });
  const rows={down:0,left:1,right:2,up:3};
  let key='', people=[], last=0;
  // Who is in the street now, moved on to this moment. Nobody moves while a window is open.
  function here(t){
    const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;
    if(!apartment||trial||room!=='street'||Street.name!=='town'){key='';return [];}
    const slot=World.slot(game).id, now=game.day+slot;
    if(now!==key){
      key=now;people=[];
      const clear=[p];
      for(let i=0;i<crowd[slot];i++){
        const who=person(slot,Math.random,{taken:people.map(w=>w.look),midway:true,residents:residentsHere(),clear});
        if(!who)break;
        people.push(who);clear.push(along(who.path,who.far));
      }
    }
    if(!modalOpen())people=people.map(who=>who.far>=who.length
      ?person(slot,Math.random,{taken:people.map(w=>w.look),residents:residentsHere()}):walk(who,dt,p)).filter(Boolean);
    return people.filter(who=>shown(who)>0).map(who=>({who,...along(who.path,who.far)}));
  }
  function draw(ctx,one){
    const pic=images.landlord;
    if(!pic)return;
    const {who,x,y,dir}=one, art=sheet(pic,who.look), w=(art.naturalWidth??art.width)/4, h=(art.naturalHeight??art.height)/4;
    if(!w)return; // a picture of their own that has not arrived
    const col=who.moving?Math.floor(who.phase)%4:1;
    ctx.save();
    ctx.globalAlpha=shown(who);
    ctx.fillStyle='#30223799';
    ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y)+1,12,3,0,0,Math.PI*2);ctx.fill();
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(art,col*w,rows[dir]*h,w,h,Math.round(x)-48,Math.round(y)-128,96,144);
    ctx.restore();
  }
  return {routes,crowd,looks,open,along,lengthOf,covers,passes,person,walk,shown,repaint,here,draw};
})();
