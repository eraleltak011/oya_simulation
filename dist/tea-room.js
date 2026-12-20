'use strict';

// Keep the 2x artwork at source resolution. The room and its collisions use logical pixels.
const TeaRoom = (() => {
  const folder='rooms/201-tea/';
  async function load(){
    const response=await fetch(folder+'layout.json');
    if(!response.ok)throw new Error('201 layout: '+response.status);
    const {layers,previewStates,roomSize}=await response.json();
    const files=new Map();
    for(const {file} of layers){
      if(files.has(file))continue;
      const img=new Image();
      img.src=folder+file;
      files.set(file,img);
    }
    await Promise.all(Array.from(files.values(),img=>img.decode()));
    for(const layer of layers){
      const img=files.get(layer.file);
      const [w,h]=layer.sourceSize;
      if(img.naturalWidth!==w||img.naturalHeight!==h)throw new Error('201 size: '+layer.file);
    }
    return prepare(layers,previewStates,roomSize,files);
  }
  function prepare(layers,previewStates,roomSize,files){
    const sorted=layers.slice().sort((a,b)=>a.z-b.z);
    const art=sorted.map(layer=>{
      const {file,when,scale:[n,d],sourceSize:[w,h],position,anchor,solid}=layer;
      const ratio=n/d;
      const [x,y]=layer.topLeft??position.map((v,i)=>v-anchor[i]*ratio);
      const draw=ctx=>ctx.drawImage(files.get(file),x,y,w*ratio,h*ratio);
      return {file,when,draw,solid};
    });
    const sofa=art.find(l=>l.file==='sofa-base.webp').solid;
    const table=art.find(l=>l.file==='tea-table.webp').solid;
    const seat=sorted.find(l=>l.when==='tamaki-seated').position;
    const right=sorted.find(l=>l.when==='landlord-seated').position;
    const states={};
    for(const [id,active] of Object.entries(previewStates)){
      states[id]=art.filter(l=>l.when==='always'||active.includes(l.when));
    }
    function draw(ctx,state,motion=null){
      for(const layer of states[state]){
        if(motion&&layer.file==='tamaki-seat.webp'){RoomMotion.draw(ctx,motion.spec,motion.frame);continue;}
        if(motion?.spec.id==='tamaki-sip'&&layer.when==='tamaki-cup-on-table')continue;
        layer.draw(ctx);
      }
    }
    function foreground(ctx,state,y,motion=null){
      // Only redraw the sofa group over a player walking behind it.
      if(y<=sofa[1]+sofa[3]){
        for(const layer of states[state]){
          if(layer.file==='tea-table.webp')break;
          if(layer.file==='tamaki-seat.webp'&&motion)RoomMotion.draw(ctx,motion.spec,motion.frame);
          else if(layer.file!=='background.webp')layer.draw(ctx);
        }
      }
      // The rug belongs to the table bitmap but must stay under walking feet.
      if(y<=table[1]+table[3]){
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(127,306);ctx.lineTo(154,303);ctx.lineTo(158,284);
        ctx.lineTo(188,284);ctx.lineTo(194,303);ctx.lineTo(215,306);
        ctx.lineTo(215,352);ctx.lineTo(127,352);
        ctx.closePath();ctx.clip();
        for(const layer of states[state]){
          if((layer.file==='tea-table.webp'||layer.file==='teacup.webp')&&!(motion?.spec.id==='tamaki-sip'&&layer.when==='tamaki-cup-on-table'))layer.draw(ctx);
        }
        ctx.restore();
      }
    }
    function blocks(x,y){
      return [sofa,table].some(([l,t,w,h])=>x>=l&&x<l+w&&y>=t&&y<t+h);
    }
    function nearby(x,y){
      const [l,t,w,h]=sofa;
      return x>=l-28&&x<=l+w+40&&y>=t&&y<=t+h+53;
    }
    return {draw,foreground,blocks,nearby,roomSize,seat,center:(seat[0]+right[0])/2};
  }
  return {load,prepare};
})();
