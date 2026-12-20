'use strict';
const BedRoom=(()=>{
 async function load(){
  const folder='rooms/202-bed/', response=await fetch(folder+'layout.json');
  if(!response.ok)throw Error('202 layout: '+response.status);
  const {layers,previewStates,roomSize}=await response.json(), files=new Map();
  for(const layer of layers)if(!files.has(layer.file)){const img=new Image();img.src=folder+layer.file;files.set(layer.file,img);}
  await Promise.all([...files.values()].map(img=>img.decode()));
  for(const layer of layers){const img=files.get(layer.file);if(img.naturalWidth!==layer.sourceSize[0]||img.naturalHeight!==layer.sourceSize[1])throw Error('202 size: '+layer.file);}
  const sorted=layers.slice().sort((a,b)=>a.z-b.z), states={};
  for(const [id,active] of Object.entries(previewStates))states[id]=sorted.filter(l=>l.when==='always'||active.includes(l.when));
  function drawLayer(ctx,l){const r=l.scale[0]/l.scale[1], [w,h]=l.sourceSize,[x,y]=l.topLeft??l.position.map((v,i)=>v-l.anchor[i]*r);ctx.drawImage(files.get(l.file),x,y,w*r,h*r);}
  function draw(ctx,state){for(const l of states[state])drawLayer(ctx,l);}
  function foreground(ctx,state,y){for(const l of states[state]){const solid=l.solid;if(solid&&y<=solid[1]+solid[3]){if(l.file==='bed-base.webp'){for(const a of states[state]){if(a.z>=40)break;if(a.z>=10)drawLayer(ctx,a);}}else drawLayer(ctx,l);}}}
  function blocks(x,y){return sorted.some(l=>l.solid&&x>=l.solid[0]&&x<l.solid[0]+l.solid[2]&&y>=l.solid[1]&&y<l.solid[1]+l.solid[3]);}
  return {draw,foreground,blocks,roomSize,center:95,seat:[95,155],nearby:(x,y)=>x>=35&&x<=195&&y>=195&&y<=250};
 }
 return {load};
})();
