'use strict';
const World = (() => {
  const key = 'evening-room.world.v1';
  const people = ['tamaki', 'ritsu'];
  const jobs = {
    cafe: {name:'喫茶店', slots:['morning','day'], pay:5200, cost:35},
    mart: {name:'コンビニ', slots:['morning','day','evening','night'], pay:4800, cost:30}
  };
  const start = 7*60+55;
  // The day has four periods. The clock stands still inside one and jumps to the next when the
  // landlord spends it. Each period has one clock time, so schedules and event hours still apply.
  const slots = [
    {id:'morning', name:'朝', minute:start},
    {id:'day', name:'昼', minute:12*60},
    {id:'evening', name:'夕方', minute:17*60+30},
    {id:'night', name:'夜', minute:20*60+30}
  ];
  const slot = s => slots.findLast(x=>x.minute<=s.minute) ?? slots[0];
  const nextSlot = s => slots[slots.indexOf(slot(s))+1] ?? null;
  const initial = () => ({
    day:0, minute:start, energy:100, debt:3000000, paid:0, wages:0,
    bonds:Object.fromEntries(people.map(id=>[id,{points:0,last:-1}]))
  });
  function valid(s) {
    const within = (n,min,max) => Number.isSafeInteger(n) && n>=min && n<=max;
    return s && within(s.day,0,1000000) && within(s.minute,start,1439)
      && within(s.energy,0,100) && within(s.debt,0,3000000)
      && within(s.paid,0,3000000-s.debt) && within(s.wages,0,Number.MAX_SAFE_INTEGER)
      && (s.studio===undefined||Studio.valid(s.studio,s.day,s.minute))
      && people.every(id=>within(s.bonds?.[id]?.points,0,100) && within(s.bonds[id].last,-1,s.day));
  }
  // April 1 is a Monday. Always use UTC so DST and device time cannot change a save.
  function calendar(s) {
    const date = new Date(Date.UTC(2024,3,1+s.day));
    const month = date.getUTCMonth()+1;
    return {period:(date.getUTCFullYear()-2024)*12+month-3,
      label:month+'月'+date.getUTCDate()+'日（'+'日月火水木金土'[date.getUTCDay()]+'）'};
  }
  const clock = m => [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');
  const light = m => m<16*60?'day':m<19*60?'sunset':'night';
  const balance = (s,rent) => 30000+s.wages+rent-(3000000-s.debt)
    +(s.studio?.income??0)-(s.studio?.spent??0)
    +(s.relations?.income??0)-(s.relations?.spent??0)
    +(s.sale?.income??0)-(s.sale?.spent??0);
  const due = s => Math.max(0,Math.min(s.debt,100000-s.paid));
  function repay(s,rent,amount) {
    if(!Number.isSafeInteger(amount)||amount<=0||amount>Math.min(balance(s,rent),s.debt))return false;
    s.debt-=amount;
    s.paid+=amount;
    return true;
  }
  function sleep(s) {
    const old = calendar(s).period;
    s.day++;
    s.minute=start;
    s.energy=100;
    if(calendar(s).period!==old)s.paid=0;
  }
  function advance(s,minutes) {
    if(!Number.isInteger(minutes)||minutes<=0)return;
    if(s.minute+minutes>=1440)sleep(s);
    else s.minute+=minutes;
  }
  // Moves to the next period; after the night, to the next morning.
  function pass(s) {
    const next = nextSlot(s);
    if(next)s.minute=next.minute;
    else sleep(s);
  }
  function unavailable(s,job) {
    if(!job.slots.includes(slot(s).id))return '受付時間外';
    if(s.energy<job.cost)return '体力不足';
    return '';
  }
  function customer(s,job) {
    const id=job===jobs.cafe?'tamaki':'ritsu';
    const stops=route(s,id);
    const until=nextSlot(s)?.minute??1440;
    return stops.some(([start,place],i)=>place==='street'&&start<until&&stops[i+1][0]>s.minute)?id:null;
  }
  function work(s,job) {
    if(unavailable(s,job))return false;
    const id=customer(s,job);
    if(id)meet(s,id);
    s.wages+=job.pay;
    s.energy-=job.cost;
    pass(s);
    return true;
  }
  function meet(s,id) {
    const b=s.bonds[id];
    if(b.last===s.day||b.points>=100)return false;
    b.last=s.day;
    b.points++;
    return true;
  }
  // Each stop lasts until the next one. Only the visible legs need coordinates.
  function route(s,id) {
    const tea=id==='tamaki', weekend=s.day%7>=5;
    // Chosen so that every period finds her somewhere definite. Weekdays: Tamaki is out by day
    // and by the cafe in the evening, Ritsu by the shop at midday and out in the evening.
    // Weekends: Tamaki by the cafe at midday, Ritsu home until after lunch and by the shop in the evening.
    const leave=tea?(weekend?11*60+30:8*60):(weekend?13*60:11*60);
    const back=(tea?(weekend?16:18):(weekend?18:20))*60;
    const home=tea?'room':'ritsu', door=tea?161:333;
    const place=tea?'喫茶店前':'コンビニ前';
    return [
      [0,home,'在宅'],
      [leave,'hall','出発',[door,205],[49,250]],
      [leave+10,'street',place],
      [leave+70,null,weekend?'外出中':'勤務中'],
      [back-40,'street',place,null,null,true],
      [back,'hall','帰宅',[49,250],[door,205]],
      [back+10,home,'在宅'],
      [tea?1320:1410,null,'就寝中']
    ];
  }
  function at(s,id) {
    const stops=route(s,id);
    const i=stops.findLastIndex(([t])=>t<=s.minute);
    const [time,room,label,from,to,returning=false]=stops[i];
    const next=stops[i+1]?.[0]??1440;
    // Walk for ten minutes at the beginning or end of a longer shop visit.
    const walkStart=returning?next-10:time;
    return {room,label,next,from,to,walkStart,returning};
  }
  // Where she is for the whole of the current period, whatever the exact minute.
  const here = (s,id) => at({day:s.day,minute:slot(s).minute},id);
  // Where she is in each of today's periods.
  const dayPlan = (s,id) => slots.map(x=>({slot:x,...at({day:s.day,minute:x.minute},id)}));
  return {key,people,jobs,slots,slot,nextSlot,pass,here,dayPlan,initial,valid,calendar,clock,light,balance,due,repay,sleep,advance,work,customer,unavailable,meet,route,at};
})();
