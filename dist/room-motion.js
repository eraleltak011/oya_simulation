'use strict';
const RoomMotion=(()=>{
 async function load(folder){
  const response=await fetch(folder+'animations.json');
  if(!response.ok)throw Error('animation metadata: '+response.status);
  const {animations}=await response.json(), entries={};
  await Promise.all(animations.map(async spec=>{
   const image=new Image();image.src=folder+spec.file;await image.decode();
   if(image.naturalWidth!==spec.frameWidth*spec.frames.length||image.naturalHeight!==spec.frameHeight)throw Error('animation size: '+spec.file);
   entries[spec.id]={...spec,image};
  }));
  if(entries['ritsu-record']){
   const image=new Image();image.src=folder+'selected-sleeve.webp';await image.decode();entries.sleeve=image;
  }
  return entries;
 }
 function frame(spec,ms){
  if(!spec||ms<0)return null;
  let elapsed=ms;
  for(let i=0;i<spec.frames.length;i++){
   if(elapsed<spec.durationsMs[i])return spec.frames[i];
   elapsed-=spec.durationsMs[i];
  }
  return null;
 }
 function draw(ctx,spec,index){
  const r=spec.scale[0]/spec.scale[1],w=spec.frameWidth,h=spec.frameHeight;
  ctx.drawImage(spec.image,index*w,0,w,h,spec.position[0]-spec.anchor[0]*r,spec.position[1]-spec.anchor[1]*r,w*r,h*r);
 }
 return {load,frame,draw};
})();
