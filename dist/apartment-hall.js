'use strict';
// Uses the supplied 2x layers at their logical room coordinates.
const ApartmentHall=(()=>{
 const folder='rooms/apartment-hall/';
 async function load(){
  const response=await fetch(folder+'layout.json');
  if(!response.ok)throw Error('hall layout: '+response.status);
  const data=await response.json(),images=new Map();
  if(data.coordinateSpace.width!==480||data.coordinateSpace.height!==344)throw Error('hall dimensions');
  await Promise.all(data.layers.map(async layer=>{
   const image=new Image();
   image.src=folder+layer.src;
   await image.decode();
   if(image.naturalWidth!==layer.pixelSize[0]||image.naturalHeight!==layer.pixelSize[1])throw Error('hall image dimensions: '+layer.id);
   images.set(layer.id,image);
  }));
  return prepare(data,images);
 }
 function prepare(data,images){
  const layers=new Map(data.layers.map(layer=>[layer.id,layer]));
  const order=data.drawOrder.filter(id=>id!=='actors');
  const front=new Set(data.layers.filter(layer=>layer.stage==='front').map(layer=>layer.id));
  function paint(ctx,ids){
   for(const id of ids){
    const layer=layers.get(id);
    if(!layer)throw Error('missing hall layer: '+id);
    ctx.drawImage(images.get(id),...layer.origin,...layer.drawSize);
   }
  }
  function draw(ctx,light){
   const preset=light==='sunset'?'evening':light;
   const hide=new Set(data.brightnessPresets[preset].hide);
   paint(ctx,order.filter(id=>!front.has(id)&&!hide.has(id)));
  }
  function foreground(ctx){paint(ctx,order.filter(id=>front.has(id)));}
  // Include polygon edges so the player can turn around on a boundary.
  function contains(poly,x,y){
   let inside=false;
   for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,ay]=poly[j],[bx,by]=poly[i];
    const cross=(x-ax)*(by-ay)-(y-ay)*(bx-ax);
    if(Math.abs(cross)<1e-7&&x>=Math.min(ax,bx)&&x<=Math.max(ax,bx)&&y>=Math.min(ay,by)&&y<=Math.max(ay,by))return true;
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
   }
   return inside;
  }
  const walkable=(x,y)=>data.walkableHints.some(({polygon})=>contains(polygon,x,y));
  return {draw,foreground,walkable};
 }
 return {load,prepare};
})();
