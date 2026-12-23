'use strict';
// Shows the week's reckoning and the ends of the story (rules in sale.js).
const saleNames=()=>Object.fromEntries(World.people.map(id=>[id,RentLedger.rooms[residents[id].number].name]));
// Called by life.js when a new day begins. Returns the text for the morning notice.
function saleDay(){
  const told=Sale.settle(game,saleNames());
  if(told.length)renderStats();
  return told.length?' '+Sale.tell(told):'';
}
// Shows an end the first time it is reached; the game can go on afterwards.
function checkEnding(){
  if(!apartment||trial||modalOpen())return false;
  const end=Sale.ending(game,saleNames());
  if(!end)return false;
  Sale.close(game,end.kind);
  saveWorld();
  openMenu('結末　'+end.title,end.text,[
    ['このまま暮らしを続ける',()=>{}],
    ['スタートメニューへ',()=>StartMenu.open()]
  ]);
  return true;
}
if(apartment){
  Sale.of(game);
  // Giving the last right away or clearing the loan can happen inside a talk or the bank menu.
  call202.addEventListener('close',()=>setTimeout(checkEnding,0));
  lifeDialog.addEventListener('close',()=>setTimeout(checkEnding,0));
}
