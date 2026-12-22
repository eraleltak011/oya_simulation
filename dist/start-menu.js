'use strict';
// A provisional title screen: continue, start over, or erase the save.
// Starting over wipes the save and reloads, so every script starts from a clean state.
const StartMenu=(()=>{
  if(!apartment)return null;
  const flag='evening-room.start', rentPrefix='evening-room.rent.v1.';
  let asked=null;
  try{asked=sessionStorage.getItem(flag);sessionStorage.removeItem(flag);}catch{}
  const dialog=document.createElement('dialog');
  dialog.id='start-menu';
  dialog.setAttribute('aria-labelledby','start-title');
  dialog.innerHTML=`<div class="start-art"><img src="apartment-hall.png" alt=""></div>
<div class="start-card">
 <p class="start-label">大家ライフシミュレーション（仮）</p>
 <h2 id="start-title">夕方のアパート</h2>
 <p id="start-save" class="start-save"></p>
 <div class="start-actions">
  <button id="start-continue" type="button">つづきから</button>
  <button id="start-new" type="button">はじめから</button>
  <button id="start-erase" type="button">セーブデータを消す</button>
 </div>
 <p id="start-note" class="start-note" role="status"></p>
</div>`;
  document.body.append(dialog);
  const part=id=>dialog.querySelector('#'+id);
  const hasSave=()=>lastSave!==null;
  let begin=null, armed=null;

  function wipe(){
    stale=true; // stops this tab from saving again before the reload
    try{
      localStorage.removeItem(World.key);
      for(let i=localStorage.length-1;i>=0;i--){
        const key=localStorage.key(i);
        if(key.startsWith(rentPrefix))localStorage.removeItem(key);
      }
      return true;
    }catch{return false;}
  }
  // next: 'new' goes straight to the opening after the reload, 'menu' shows this screen again.
  function restart(next){
    if(!wipe()){part('start-note').textContent='セーブデータを消せませんでした。ブラウザの保存設定を確認してください。';return;}
    try{sessionStorage.setItem(flag,next);}catch{}
    location.reload();
  }
  function render(){
    const saved=hasSave();
    part('start-continue').hidden=!saved;
    part('start-erase').hidden=!saved;
    part('start-save').textContent=stale?'セーブを読み込めませんでした。':saved?'セーブ：'+dateTime()+'　所持金 '+money(World.balance(game,rentTotal)):'セーブデータはありません。';
    part('start-new').textContent=armed==='new'?'消して、はじめから':'はじめから';
    part('start-erase').textContent=armed==='erase'?'本当に消す':'セーブデータを消す';
    part('start-note').textContent=armed?'いまのセーブデータは消えて、元に戻せません。もう一度押すと実行します。':'';
    part('start-new').classList.toggle('primary',!saved);
    part('start-continue').classList.toggle('primary',saved);
  }
  function open(){
    armed=null;render();
    if(!dialog.open)dialog.showModal();
    part(hasSave()?'start-continue':'start-new').focus();
  }
  part('start-continue').onclick=()=>dialog.close();
  part('start-new').onclick=()=>{
    if(hasSave()){
      if(armed==='new')restart('new');else{armed='new';render();}
      return;
    }
    dialog.close();
    begin?.();
  };
  part('start-erase').onclick=()=>{
    if(armed==='erase')restart('menu');else{armed='erase';render();}
  };
  // Esc continues a saved game. Without a save there is nothing to go back to.
  dialog.addEventListener('cancel',event=>{if(!hasSave())event.preventDefault();});

  const skip=asked==='new'&&!hasSave();
  if(!skip)open();
  return {
    open, restart,
    // The opening story registers itself here and plays when a new game starts.
    onNew(fn){begin=fn;if(skip)fn();}
  };
})();
