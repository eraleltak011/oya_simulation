'use strict';
// A second town, switchable with the first (street.js): open the page once with ?map=town, or
// ?map=classic to go back. The picture and the blocked areas come from the city_story project
// and stand in until art drawn for this game replaces them. Coordinates are in the native
// pixels of town.webp; all tests use feet, not sprite bounds.
const StreetTown=(()=>{
  const size=[1505,846], spawn=[570,770];
  const shops=[
    ['mart','ダイナーで働く','DINER（まちマートの代わり）・ 4時間 4,800円',161,500,213,532]
  ];
  const layout={floor:[0,0,...size],spawn,exit:null,spots:[...shops,
    ['home','アパートに入る','二列目の建物がアパート。北の通りに喫茶店、西にダイナー。',543,754,596,786],
    ['park','ベンチで休む','広場のベンチで30分休憩 ・ 体力 ＋10',1244,392,1320,424],
    ['enter-cafe','喫茶店に入る','CAFE。中のカウンターで働ける。',765,492,812,529],
    ['enter-shop','店に入る','RECORDS の看板の店。今は雑貨店として使う。',593,500,649,529]
  ]};
  const meet={tamaki:[789,514],ritsu:[187,520]};
  const places=[['CAFE',...[789,514]],['広場',...[1282,409]],['DINER',...[187,520]],['アパート前',...spawn]];
  // Shops that can be entered. Their pictures are drawn at twice their size, like the rooms.
  const doors={cafe:meet.tamaki,shop:[622,517]};
  const rooms={
    cafe:{name:'喫茶店',image:'town-cafe.webp',size:[772,1030],layout:{floor:[51,288,720,796],exit:null,spawn:[388,744],
      spots:[['out-cafe','店を出る','入口のマット。',326,730,451,767],
             ['cafe','喫茶店で働く','カウンター。マスターに声をかけて働ける。',260,387,512,437]],
      solids:[[52,796,720,819],[267,781,326,796],[321,768,456,796],[451,781,509,796],[52,279,163,316],[205,279,558,373],[170,279,205,358],[558,279,592,352],[594,279,716,336],[51,314,163,458],[166,405,221,458],[55,460,222,796],[595,336,720,453],[563,446,720,528],[481,521,633,586],[481,632,633,763],[661,572,720,605],[670,651,720,686],[619,763,656,796],[665,744,709,796],[209,373,232,386],[271,373,294,386],[336,373,359,386],[402,373,426,386],[468,373,491,386],[530,373,553,386],[173,358,198,368],[562,352,587,362]]}},
    shop:{name:'雑貨店',image:'town-shop.webp',size:[772,1030],layout:{floor:[51,367,720,796],exit:null,spawn:[388,744],
      spots:[['out-shop','店を出る','入口のマット。',326,730,451,767],
             ['shelf','棚を見る','まだ準備中。品物はこれから並ぶ。',446,387,670,419]],
      solids:[[52,796,720,819],[267,781,326,796],[321,768,456,796],[451,781,509,796],[446,353,720,387],[674,395,709,430],[698,400,720,507],[682,507,720,556],[670,563,720,688],[52,381,107,681],[113,512,143,542],[113,651,143,673],[186,488,286,564],[343,488,443,554],[500,488,599,565],[186,651,286,728],[343,651,443,717],[500,651,599,728],[69,763,109,796],[616,770,653,796],[665,756,709,796]]}}
  };
  const walk=[0,167,1505,847];
  const blocks=[
    [32,169,61,190],[241,169,270,190],[444,169,473,190],[703,169,732,190],[961,169,990,190],[1236,169,1265,190],[1436,169,1465,190],[88,173,101,182],
    [294,173,307,182],[500,173,513,182],[665,173,678,182],[836,173,849,182],[1026,173,1039,182],[1197,173,1210,182],[1397,173,1410,182],[174,165,221,188],
    [367,165,415,188],[761,165,809,188],[897,165,945,188],[1288,165,1337,188],[13,206,96,225],[398,206,520,225],[646,206,727,225],[1010,206,1091,225],
    [1407,206,1490,225],[150,207,157,225],[220,207,227,225],[302,207,309,225],[369,207,376,225],[757,207,764,225],[821,207,828,225],[906,207,913,225],
    [1133,207,1140,225],[1216,207,1223,225],[1291,207,1298,225],[1358,207,1365,225],[962,202,974,224],[528,215,540,226],[625,215,638,226],[706,292,809,325],
    [58,328,81,340],[257,373,275,384],[982,367,1000,377],[1098,334,1119,345],[29,339,245,500],[80,496,99,515],[143,491,162,511],[263,508,278,519],
    [393,310,513,500],[448,448,513,504],[431,479,448,502],[513,479,529,502],[376,507,393,519],[376,333,391,344],[533,351,705,500],[668,479,696,502],
    [733,342,871,492],[745,476,765,504],[811,476,849,497],[868,466,886,494],[987,441,1109,496],[1003,306,1109,496],[1093,500,1138,519],[1176,342,1320,365],
    [1385,342,1505,365],[1204,362,1233,389],[1461,351,1505,409],[1257,365,1306,392],[1399,365,1448,392],[1319,408,1386,441],[1176,434,1202,492],[1275,456,1315,485],
    [1392,459,1505,485],[1209,446,1275,503],[1275,476,1309,503],[1195,506,1206,515],[1405,506,1417,515],[1421,500,1505,759],[26,584,113,675],[0,726,113,759],
    [199,609,248,740],[261,733,278,745],[374,748,391,760],[393,573,508,751],[455,733,508,766],[504,792,537,803],[535,561,699,751],[619,731,681,754],
    [696,611,714,622],[664,777,679,803],[0,781,84,803],[109,781,186,803],[256,792,266,803],[412,781,508,803],[540,781,620,803],[796,602,813,610],
    [800,655,828,724],[820,792,844,803],[833,550,1001,759],[1001,643,1028,759],[1028,573,1143,759],[1160,615,1215,759],[1262,545,1351,755],[1259,715,1362,771],
    [1351,561,1421,701],[965,781,1109,803],[1200,781,1234,803],[1234,792,1264,803],[1266,781,1348,803],[1443,792,1458,803],[1458,781,1505,803]
  ];
  const within=(x,y,[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b;
  const walkable=(x,y)=>within(x,y,walk)&&!blocks.some(b=>within(x,y,b));
  // Out of the apartment door, up the alley beside it, then along the shop fronts.
  const alley=[spawn,[522,770],[522,526]];
  const commute={tamaki:[...alley,[789,526],meet.tamaki],ritsu:[...alley,[187,526],meet.ritsu]};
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
  // The picture is a night scene; the other hours are a wash over it until day art exists.
  function bake(image,light){
    const canvas=document.createElement('canvas');
    [canvas.width,canvas.height]=size;
    const g=canvas.getContext('2d');
    g.filter=light==='day'?'brightness(185%) saturate(80%) contrast(88%)':light==='sunset'?'brightness(140%) saturate(95%)':'none';
    g.drawImage(image,0,0);
    g.filter='none';
    if(light==='day'){g.fillStyle='#bfe4ff26';g.fillRect(0,0,...size);}
    if(light==='sunset'){g.fillStyle='#ff9a5a30';g.fillRect(0,0,...size);}
    return canvas;
  }
  return {name:'town',image:'town.webp',alt:'北の通りに左からダイナー、レコード店、喫茶店。東に広場。南の列にアパート。',
    hint:'北の通りに喫茶店、西にダイナー、東に広場。地図からも移動できる。',title:'夕凪商店街',
    size,layout,shops,places,meet,doors,rooms,walkable,position,bake};
})();
// Which town this device shows. Without a choice it stays on the first one.
try{
  const asked=new URLSearchParams(location.search).get('map');
  if(asked==='town'||asked==='classic')localStorage.setItem('evening-room.map',asked);
  if(localStorage.getItem('evening-room.map')==='town')Street=StreetTown;
}catch{}
