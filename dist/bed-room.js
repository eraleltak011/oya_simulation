'use strict';
const BedRoom=(()=>{
 async function load(){
  const folder='rooms/202-bed/', response=await fetch(folder+'layout.json');
  if(!response.ok)throw Error('202 layout: '+response.status);
  const {layers:baseLayers,previewStates,roomSize}=await response.json(), files=new Map();
  let layers=baseLayers;
  try {
   const propResponse=await fetch(folder+'props.json');
   if(!propResponse.ok)throw Error('audio props: '+propResponse.status);
   const {variants}=await propResponse.json();
   const variant=variants.find(v=>v.id==='detachable-audio');
   if(!variant)throw Error('audio props missing');
   const extra=variant.layers.map(l=>({...l,when:'always'}));
   const extraFiles=new Map();
   await Promise.all(extra.map(async l=>{const img=new Image();img.src=folder+l.file;await img.decode();if(img.naturalWidth!==l.sourceSize[0]||img.naturalHeight!==l.sourceSize[1])throw Error('audio prop dimensions');extraFiles.set(l.file,img);}));
   for(const [name,img] of extraFiles)files.set(name,img);
   layers=baseLayers.filter(l=>!variant.replacesBaseLayers.includes(l.file)).concat(extra);
  } catch(error){console.warn('202の音響家具は一体版で表示します。',error);}
  for(const layer of layers)if(!files.has(layer.file)){const img=new Image();img.src=folder+layer.file;files.set(layer.file,img);}
  await Promise.all([...files.values()].map(img=>img.decode()));
  for(const layer of layers){const img=files.get(layer.file);if(img.naturalWidth!==layer.sourceSize[0]||img.naturalHeight!==layer.sourceSize[1])throw Error('202 size: '+layer.file);}
  const sorted=layers.slice().sort((a,b)=>a.z-b.z), states={};
  for(const [id,active] of Object.entries(previewStates))states[id]=sorted.filter(l=>l.when==='always'||active.includes(l.when));
  function drawLayer(ctx,l){const r=l.scale[0]/l.scale[1], [w,h]=l.sourceSize,[x,y]=l.topLeft??l.position.map((v,i)=>v-l.anchor[i]*r);ctx.drawImage(files.get(l.file),x,y,w*r,h*r);}
  function draw(ctx,state,motion=null){
   for(const l of states[state]){
    if(l.file==='ritsu-rest.webp'&&motion){RoomMotion.draw(ctx,motion.spec,motion.frame);continue;}
    drawLayer(ctx,l);
   }
  }
  function drawRecord(ctx,record){
    if(record.frame<2)ctx.drawImage(record.sleeve,429,112,record.sleeve.naturalWidth/2,record.sleeve.naturalHeight/2);
    RoomMotion.draw(ctx,record.spec,record.frame);
  }
  function foreground(ctx,state,y,motion=null,record=null){
   for(const l of states[state]){
    const solid=l.solid;
    if(!solid||y>=solid[1]+solid[3])continue;
    if(l.file==='bed-base.webp'){
     for(const a of states[state]){
      if(a.z>=40)break;
      if(a.z<10)continue;
      if(a.file==='ritsu-rest.webp'&&motion)RoomMotion.draw(ctx,motion.spec,motion.frame);
      else drawLayer(ctx,a);
     }
    }else{
     // Don't repaint the shelf over Ritsu's hands or the selected sleeve.
     if(record&&l.file==='record-shelf.webp'&&y>=record.spec.position[1])continue;
     drawLayer(ctx,l);
    }
   }
   if(record&&y<record.spec.position[1])drawRecord(ctx,record);
  }
  function blocks(x,y){return sorted.some(l=>l.solid&&x>=l.solid[0]&&x<l.solid[0]+l.solid[2]&&y>=l.solid[1]&&y<l.solid[1]+l.solid[3]);}
  return {draw,drawRecord,foreground,blocks,roomSize,center:95,seat:[95,155],nearby:(x,y)=>x>=35&&x<=195&&y>=195&&y<=250};
 }
 return {load};
})();
