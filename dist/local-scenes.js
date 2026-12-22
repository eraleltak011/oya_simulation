'use strict';
// Optional scenes kept outside the repository (dist/local/ is ignored by git).
// Open the page once with ?local=1 to look for dist/local/scenes.js on this device, ?local=0 to
// stop. That file sets `localScenes`: lines keyed by the name of the cut they continue from.
// Without it, or on the public page, every scene simply fades out as written.
const LocalScenes=(()=>{
  const key='evening-room.local';
  let on=false, loaded=[];
  try{
    const asked=new URLSearchParams(location.search).get('local');
    if(asked==='1')localStorage.setItem(key,'1');
    if(asked==='0')localStorage.removeItem(key);
    on=localStorage.getItem(key)==='1';
  }catch{}
  if(on){
    const script=document.createElement('script');
    script.src='local/scenes.js';
    script.onload=()=>{loaded=Events.extend(typeof localScenes==='object'?localScenes:null);};
    script.onerror=()=>{loaded=[];};
    document.head.append(script);
  }
  return {on:()=>on,loaded:()=>loaded};
})();
