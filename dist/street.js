'use strict';
// Coordinates are in the native pixels of river.webp. All tests use feet, not sprite bounds.
const StreetClassic=(()=>{
  const size=[1672,941], spawn=[845,898];
  const shops=[
    ['cafe','喫茶店で働く','喫茶こはく ・ 4時間 5,200円',227,405,426,468],
    ['mart','コンビニで働く','まちマート ・ 4時間 4,800円',1200,405,1420,468]
  ];
  const layout={floor:[0,0,...size],spawn,exit:null,spots:[...shops,
    ['home','アパートに入る','左右の路地を上へ。通りの向こうに喫茶店とコンビニ。',764,870,928,922],
    ['park','ベンチで休む','川辺公園で30分休憩 ・ 体力 ＋10',746,290,974,365],
    ['books','店先を眺める','古本屋の店先。',476,410,609,458],
    ['post','ポストを見る','赤いポストが立っている。',351,870,450,922]
  ]};
  const lanes=[
    [26,878,1646,914], [449,425,507,910], [1152,425,1209,910],
    [26,427,1646,539], [809,314,891,434], [735,325,986,343]
  ];
  const walkable=(x,y)=>lanes.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
  const commute={
    tamaki:[spawn,[477,898],[477,439],[338,439]],
    ritsu:[spawn,[1180,898],[1180,439],[1334,439]]
  };
  function position(id,returning,t){
    const path=commute[id],distances=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
    let left=(returning?1-t:t)*distances.reduce((a,b)=>a+b);
    for(let i=0;i<distances.length;i++){
      const n=distances[i];
      if(left<=n||i===distances.length-1){
        const [x,y]=path[i],dx=path[i+1][0]-x,dy=path[i+1][1]-y;
        const dir=dx?((dx>0)!==returning?'right':'left'):(returning?'down':'up');
        return {x:x+left*dx/n,y:y+left*dy/n,dir};
      }
      left-=n;
    }
  }
  function bake(image,light){
    const canvas=document.createElement('canvas');
    [canvas.width,canvas.height]=size;
    const g=canvas.getContext('2d');
    g.filter=light==='night'?'saturate(70%) brightness(72%)':light==='day'?'brightness(110%) saturate(75%)':'none';
    g.drawImage(image,0,0);
    g.filter='none';
    if(light==='night'){
      g.fillStyle='#12184f88';g.fillRect(0,0,...size);
      for(const [x,y,r] of [[307,351,180],[1320,350,185],[1472,369,100],[170,310,60],[676,230,95],[1027,230,95],[108,250,80],[1604,250,80],[551,666,80],[1137,666,80],[850,808,115],[175,808,124],[1360,815,115],[700,641,85],[1010,640,85]]){
        g.save();
        const mask=g.createRadialGradient(x,y,0,x,y,r);
        mask.addColorStop(0,'#fff0a9cc');mask.addColorStop(1,'#ffbc6300');
        g.globalCompositeOperation='screen';
        g.fillStyle=mask;g.fillRect(x-r,y-r,2*r,2*r);
        g.restore();
      }
    }else if(light==='day'){
      g.fillStyle='#87d6ff20';g.fillRect(0,0,...size);
    }
    return canvas;
  }
  const places=[['喫茶こはく',383,440],['川辺公園',844,334],['まちマート',1290,440],['アパート前',845,898]];
  return {name:'classic',image:'river.webp',alt:'南にアパート、北は左から喫茶店、公園、コンビニ',
    hint:'北西に喫茶店、北東にコンビニ。地図からも移動できる。',title:'夕凪商店街',
    size,layout,shops,places,meet:null,walkable,position,bake};
})();
// The town in use. street-town.js may switch it to the second one.
let Street=StreetClassic;
