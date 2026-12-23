'use strict';
// A second town, switchable with the first (street.js): open the page once with ?map=town, or
// ?map=classic to go back. The pictures were drawn for this game from the layout sketch in
// docs/images/town-blockout.png, one for each light. Coordinates are in the native pixels of
// the street picture; all tests use feet, not sprite bounds.
const StreetTown=(()=>{
  const size=[2576,1449], spawn=[1025,1212];
  const shops=[
    ['mart','コンビニで働く','コンビニ ・ 4時間 4,800円',575,1186,675,1228]
  ];
  const layout={floor:[0,0,...size],spawn,exit:null,spots:[...shops,
    ['home','アパートに入る','外階段の下。北の通りに銭湯、居酒屋、喫茶店。東にホテルと公園。',985,1186,1075,1236],
    ['park','ベンチで休む','公園のベンチで30分休憩 ・ 体力 ＋10',1990,336,2090,378],
    ['enter-izakaya','居酒屋に入る','赤ちょうちんの店。',650,566,755,606]
  ]};
  const meet={tamaki:[1150,592],ritsu:[625,1206]};
  const doors={izakaya:[702,590]};
  // Arriving by map puts the landlord beside a waiting resident, not on top of her.
  const beside=([x,y],dx)=>[x+dx,y];
  const places=[['喫茶店',...beside(meet.tamaki,70)],['居酒屋',...doors.izakaya],['銭湯',305,592],['公園',2190,420],
    ['コンビニ',...beside(meet.ritsu,70)],['ホテル',2035,1210],['アパート前',...spawn]];
  // Buildings that can be entered. Their pictures are 772 by 1030, like the rooms.
  const rooms={
    izakaya:{name:'居酒屋',hint:'居酒屋。左奥がカウンター、右奥が座敷。手前の引き戸から通りに戻れる。',image:'yunagi-izakaya.webp',size:[772,1030],layout:{floor:[36,300,744,846],exit:null,spawn:[390,716],
      spots:[['out-izakaya','店を出る','引き戸。',296,690,484,742],
             ['counter','カウンターで飲む','夕方から開く。一杯やると、その時間帯を使う。',95,500,360,530]],
      // Tamaki on a cushion at the tatami table, from the evening, when she has a scene here.
      guests:[{who:'tamaki',trigger:'drink',from:1050,at:[583,448],reach:150,label:'環と飲む',hint:'座敷で環さんが手を振っている。',
        idle:'poses/tamaki/tatami/front-idle.webp',busy:'poses/tamaki/tatami/front-drink.webp'}],
      solids:[[60,300,400,480],[90,480,360,500],[395,300,445,488],[485,300,745,522],[500,522,600,576],[600,522,712,592],
        [36,536,246,746],[536,606,745,826],[36,770,116,846],[118,780,250,846],[250,736,292,846],[488,736,520,846],[292,746,488,846]]}}
  };
  const walk=[0,172,2576,1449];
  const blocks=[
    // north row: bathhouse and pub, cafe and clothes shop, the things set out in front of them
    [0,250,860,565],[990,255,1670,560],[1010,560,1115,578],[1185,560,1300,582],[1535,560,1645,572],
    [505,205,600,245],[1355,205,1450,245],[660,205,710,250],[1490,225,1550,250],
    // the park's hedges, trees, benches, fountain and bin
    [1795,235,1840,565],[1795,495,2105,570],[2275,495,2576,570],[1795,235,2115,285],[2255,235,2576,285],
    [1915,300,1960,330],[1870,460,1910,500],[2400,300,2440,330],[2500,440,2545,480],
    [1995,288,2085,335],[2278,288,2365,335],[2365,370,2430,440],[1970,435,2015,475],
    // guard rails along the kerbs
    [35,592,150,612],[410,592,605,612],[1320,592,1530,612],[2370,592,2540,612],[30,745,200,765],[520,745,690,765],
    [35,1222,150,1240],[1355,1222,1535,1240],[2490,1222,2576,1240],[410,1378,590,1398],[1360,1378,1530,1398],
    // south row: estate agent and convenience store, the apartment, the hotel, the fenced lot
    [0,810,850,1185],[430,1185,550,1205],[990,790,1670,1185],[1795,725,2255,1185],[1835,1185,1965,1195],[2255,855,2576,1190],
    // utility poles
    [585,1240,615,1270],[1580,1240,1610,1270],[2320,1240,2350,1270]
  ];
  const within=(x,y,[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b;
  const walkable=(x,y)=>within(x,y,walk)&&!blocks.some(b=>within(x,y,b));
  // Down the outside stairs, then along the pavement; the cafe is across the north street.
  const commute={tamaki:[spawn,[925,1212],[925,600],[1150,600],meet.tamaki],ritsu:[spawn,[625,1212],meet.ritsu]};
  function position(id,returning,t){
    const path=commute[id],distances=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
    let left=(returning?1-t:t)*distances.reduce((a,b)=>a+b);
    for(let i=0;i<distances.length;i++){
      const n=distances[i];
      if(left<=n||i===distances.length-1){
        const [x,y]=path[i],dx=path[i+1][0]-x,dy=path[i+1][1]-y;
        const dir=Math.abs(dx)>Math.abs(dy)?((dx>0)!==returning?'right':'left'):((dy>0)!==returning?'down':'up');
        return {x:x+left*dx/n,y:y+left*dy/n,dir};
      }
      left-=n;
    }
  }
  // One picture for each light, fetched only when this town is in use. Until one has arrived
  // the base picture (sunset) is shown, and the game asks again the next time it looks.
  const lights={};
  function load(){
    for(const light of ['day','night']){
      const picture=new Image();
      picture.onload=()=>{lights[light]=picture;};
      picture.src='yunagi-'+light+'.webp';
    }
  }
  const bake=(image,light)=>light==='sunset'?image:lights[light];
  return {name:'town',image:'yunagi-sunset.webp',alt:'川沿いの街。北の通りに左から銭湯、居酒屋、喫茶店、服屋、公園。南の通りに不動産屋、コンビニ、アパート、ホテル、空き地。',
    hint:'北の通りに銭湯、居酒屋、喫茶店。東に公園とホテル。地図からも移動できる。',title:'夕凪町',
    size,layout,shops,places,meet,doors,rooms,walkable,position,bake,load};
})();
// Which town this device shows: this one, unless the device asked for the first (?map=classic).
// The choice is kept; ?map=town undoes it.
let StreetChoice='town';
try{
  const asked=new URLSearchParams(location.search).get('map');
  if(asked==='town'||asked==='classic')localStorage.setItem('evening-room.map',asked);
  if(localStorage.getItem('evening-room.map')==='classic')StreetChoice='classic';
}catch{}
if(StreetChoice==='town'){Street=StreetTown;if(typeof Image==='function')Street.load();}
