'use strict';
// Residents seated inside a shop (the list is with the shop, in street-town.js). A guest is
// there when a scene of hers can start in that place; walking up to her starts it.
const Guests=(()=>{
  const pictures=new Map();
  const picture=src=>{
    if(!pictures.has(src)){const image=new Image();image.src=src;pictures.set(src,image);}
    const image=pictures.get(src);
    return image.complete&&image.naturalWidth?image:null;
  };
  let key='', list=[];
  // Who is seated in this room now. Worked out again only when the place, time or story moved.
  function here(){
    const seats=Street.rooms?.[room]?.layout.guests;
    if(!apartment||trial||!seats)return [];
    const now=room+'|'+game.day+'|'+game.minute+'|'+Object.keys(game.relations.seen).length;
    if(now!==key){
      key=now;
      list=seats.filter(g=>game.minute>=g.from&&Events.pick(relationshipEvents,game,
        {day:game.day,minute:World.slot(game).minute,trigger:g.trigger,location:room,who:g.who}));
      for(const g of list){picture(g.idle);if(g.busy)picture(g.busy);}
    }
    return list;
  }
  // The seated figures are drawn like the walking ones: 96 by 144, feet at (48,128).
  function draw(ctx,g,time){
    const sip=g.busy&&time%5200<1300, image=picture(sip?g.busy:g.idle)??picture(g.idle);
    if(image)ctx.drawImage(image,g.at[0]-48,g.at[1]-128,96,144);
  }
  const near=()=>here().find(g=>Math.hypot(p.x-g.at[0],p.y-g.at[1])<g.reach)??null;
  return {here,draw,near};
})();
