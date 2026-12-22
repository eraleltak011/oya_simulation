'use strict';
// A first-time prologue. Existing saves and the standalone wardrobe are left alone.
if(apartment&&lastSave===null&&!stale){
 const intro=$('#intro'),title=$('#intro-title'),body=$('#intro-body'),label=$('#intro-label'),portrait=$('#intro-character');
 const next=$('#intro-next'),skip=$('#intro-skip'),art=intro.querySelector('.intro-art'),artImage=art.querySelector('img');
 const pages=[
  {label:'はじまり',title:'夕方のアパート',body:'新米大家として、今日からこのアパートを任されることになった。\nまずは、住人の二人に挨拶をしよう。'},
  {label:'201号室・環',title:'最初の挨拶',cg:'events/tamaki-first-meeting.webp',cgAlt:'201号室の扉を開けて微笑む環',portrait:'tamaki-portrait.png',alt:'環',body:'環「あら。新しい大家さん？　はじめまして、201号室の環よ。\nやだ、そんなに緊張しないで。……ふふ、挨拶は、私の目を見て言って？」'},
  {label:'大家の第一印象',title:'201号室・環',cg:'events/tamaki-first-meeting.webp',cgAlt:'201号室の扉を開けて微笑む環',portrait:'tamaki-portrait.png',alt:'環',body:'目が合うと、自然と姿勢が正された。\nきれいな人だ。近づいたときにふわりと香って、挨拶の言葉が少し遅れる。\n環さんは、その間さえ楽しそうに待っていた。'},
  {label:'202号室・律',title:'もう一人の住人',portrait:'ritsu-portrait.png',alt:'律',body:'律「大家さん、はじめまして。ねえ、挨拶のついでにお願い聞いてくれる？\n……まだ内容も言ってないのに、もう断れなさそうな顔してる」'},
  {label:'大家の第一印象',title:'202号室・律',portrait:'ritsu-portrait.png',alt:'律',body:'人を困らせるように笑うのに、不思議と嫌な感じがしない。\n律さんは僕の反応を確かめて、満足そうに笑った。\nこれから、どんな毎日になるんだろう。'},
  {label:'これからの暮らし',title:'大家の一日へ',body:'借金を返しながら、住人たちと街で暮らしていく。\n不動産屋からは「売るなら早いほうがいい」と言われている。まだ、返事はしていない。\n部屋を訪ねたり、バイトをしたり。二人と過ごす時間を、自分で選ぼう。'}
 ];
 let index=0,finished=false;
 function render(){
  const page=pages[index];label.textContent=page.label;title.textContent=page.title;body.textContent=page.body;
  const image=page.cg??'apartment-hall.png';
  art.classList.toggle('intro-cg',!!page.cg);
  if(artImage.getAttribute('src')!==image)artImage.src=image;
  artImage.alt=page.cgAlt??'';
  portrait.hidden=!page.portrait||!!page.cg;
  if(page.portrait){portrait.src=page.portrait;portrait.alt=page.alt;}
  next.textContent=index===pages.length-1?'暮らしを始める':index===0?'はじめる':'次へ';
 }
 function finish(){
  if(finished)return;
  finished=true;
  if(intro.open)intro.close();
  saveWorld();
  $('#notice').textContent='住人の部屋を訪ねたり、街で働いたりしてみよう。';
 }
 next.onclick=()=>{if(index===pages.length-1){finish();return;}index++;render();next.focus();};
 skip.onclick=finish;
 intro.addEventListener('cancel',event=>{event.preventDefault();finish();});
 const begin=()=>{render();intro.showModal();next.focus();};
 // The title screen starts the opening when the player picks はじめから.
 if(typeof StartMenu==='object'&&StartMenu)StartMenu.onNew(begin);else begin();
}
