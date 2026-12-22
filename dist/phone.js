'use strict';

// All timestamps are minutes on the game clock, independent of device time.
const Phone = (() => {
  const contacts={
    tamaki:{
      place:'喫茶こはく前', destination:[378,439],
      hello:'201号室の環よ。お茶が飲みたくなったら、ここに連絡して。用事？　そんなの、会ってから考えればいいの。',
      morning:'おはよう、大家さん。昨日、気づいた？　いつもと香りを変えてみたの。',
      first:['白い花みたいな、甘い香りでした','正解！　……ふふ、ずいぶん近くにいたものね。'],
      second:['もう一度、確かめてもいいですか？','あら、そんな誘い方まで覚えたの？　今度は私から近づいてあげる。'],
      small:'お茶のおすすめ、教えてください',
      replies:['今は白桃の紅茶。香りを確かめたいなら、もっと近くにおいで。','今日はほうじ茶。急須が大きくて、一人だといつも余るのよね。……ここまで言えば、わかるでしょ？','ミルクティーはどう？　大家さんが淹れてくれたら、もっと好きになりそう。'],
      invite:'帰りに、喫茶店の前で会えませんか？',
      ready:'窓際にいるわ。あなたが見えたら、すぐ出る。……待たせたら、高くつくわよ？',
      missed:'もう、すれ違っちゃったじゃない。先に帰るわね。……次はちゃんと捕まえて。',
      thanks:'さっきの髪留め、気づいてくれて嬉しかった。明日はどれにしようかな。……当ててみて？'
    },
    ritsu:{
      place:'まちマート前', destination:[1294,439],
      hello:'202の律だよ。好きなアイスはチョコミント。これ、大家さんの必修科目ね。',
      morning:'ねえ大家さん、昨日の私さ。髪を耳にかけてたのと、おろしてたの、どっちが好き？',
      first:['ピアスが見えるほうが好きです','じゃ、今日は右だけかけとく。そっち側、大家さんの席ね。'],
      second:['どっちも似合ってました','よし。満点の大家さんには、私のアイスを買う権利をあげます。'],
      small:'今、何聴いてます？',
      replies:['片耳あいてるよ。聴きたい？　じゃ、こっち来て。','レコードの裏。曲名は内緒。次に会ったらイントロで当ててみて。','今は洗濯機の脱水。ちょっといいリズムで悔しい。'],
      invite:'帰りにコンビニ寄りませんか？',
      ready:'お店の前で待ってる。アイスはまだ買ってないよ。わかるよね？',
      missed:'先帰るね。アイスは自分で買いました。えらい？',
      thanks:'さっきの曲、もう一回聴いてる。次はもうちょっと遠回りしよ。'
    }
  };
  const ids=Object.keys(contacts);
  const now=s=>s.day*1440+s.minute;
  const initial=s=>Object.fromEntries(ids.map(id=>[id,{
    log:[{at:now(s),mine:false,text:contacts[id].hello}],read:0,used:{},pending:null,plan:null
  }]));
  const topics=['schedule','small','invite'];
  const answers=['first','second'];
  const stamp=n=>Number.isSafeInteger(n)&&n>=0&&n<1440*1000002;
  function valid(data){
    return ids.every(id=>{
      const t=data?.[id];
      return t&&Array.isArray(t.log)&&t.log.length>0&&t.log.length<=40&&
        t.log.every(m=>m&&stamp(m.at)&&typeof m.mine==='boolean'&&typeof m.text==='string')&&
        (stamp(t.read)&&t.read<=t.log.length)&&t.used&&typeof t.used==='object'&&!Array.isArray(t.used)&&
        [...topics,...answers,'morning'].every(k=>t.used[k]===undefined||stamp(t.used[k]))&&
        (t.pending===null||(t.pending&&[...topics,...answers].includes(t.pending.topic)&&stamp(t.pending.at)))&&
        (t.plan===null||(t.plan&&stamp(t.plan.start)&&stamp(t.plan.end)&&t.plan.end>t.plan.start&&typeof t.plan.reminded==='boolean'));
    });
  }
  function append(thread,at,text,mine=false){
    thread.log.push({at,text,mine});
    if(thread.log.length>40){thread.log.shift();thread.read=Math.max(0,thread.read-1);}
  }
  function unread(thread){
    return thread.log.slice(thread.read).filter(m=>!m.mine).length;
  }
  function read(s,id){
    const t=s.phone[id];
    t.read=t.log.length;
  }
  function replyTime(s,id){
    const stop=World.here(s,id);
    if(stop.label==='就寝中')return (s.day+1)*1440+World.initial().minute;
    // She answers at the first period after she is free again.
    if(stop.room===null){
      const free=World.slots.find(x=>x.minute>=stop.next);
      return free?s.day*1440+free.minute:(s.day+1)*1440+World.initial().minute;
    }
    return now(s);
  }
  function choices(s,id){
    const t=s.phone[id];
    if(t.pending)return [];
    const next=topics.filter(topic=>t.used[topic]!==s.day&&!(topic==='invite'&&t.plan));
    if(t.used.morning===s.day&&!answers.some(k=>t.used[k]===s.day)){
      return [...answers,...next.filter(k=>k!=='small')];
    }
    return next;
  }
  function prompt(id,topic){
    if(answers.includes(topic))return contacts[id][topic][0];
    return topic==='schedule'?'今日はいつごろ家にいますか？':contacts[id][topic];
  }
  function send(s,id,topic){
    if(!ids.includes(id)||!choices(s,id).includes(topic))return false;
    const t=s.phone[id];
    append(t,now(s),prompt(id,topic),true);
    t.used[topic]=s.day;
    t.pending={at:replyTime(s,id),topic};
    sync(s);
    return true;
  }
  // The period of that day in which she is by her shop. It lasts until the next period begins.
  function windowAt(day,id){
    const plan=World.dayPlan({day},id), i=plan.findIndex(x=>x.room==='street');
    const start=day*1440+plan[i].slot.minute;
    const end=day*1440+(plan[i+1]?.slot.minute??1440);
    return {start,end,reminded:false};
  }
  const slotName=at=>World.slot({minute:at%1440}).name;
  function reply(t,id){
    const {at,topic}=t.pending, day=Math.floor(at/1440), minute=at%1440;
    const c=contacts[id], tea=id==='tamaki';
    t.pending=null;
    if(answers.includes(topic))return c[topic][1];
    if(topic==='small')return c.replies[day%c.replies.length];
    if(topic==='schedule'){
      const plan=World.dayPlan({day},id), home=x=>x.room!==null&&x.room!=='street'&&x.room!=='hall';
      const now=plan.findLast(x=>x.slot.minute<=minute)??plan[0];
      const later=plan.filter(x=>x.slot.minute>now.slot.minute&&home(x)).map(x=>x.slot.name);
      if(home(now))return (tea?'今ならいるわ。':'今いるよ。')+(later.length?'今日はあと、'+later.join('と')+(tea?'もお部屋にいるわ。':'も部屋にいる。'):'');
      return tea?later[0]+'にはお部屋に戻るわ。お茶、二人分にしておく？':later[0]+'には帰るよ。ノックは曲の合間によろしく。';
    }
    const today=windowAt(day,id);
    t.plan=at<today.end?today:windowAt(day+1,id);
    const when=t.plan===today?'今日':'明日';
    const range=slotName(t.plan.start);
    return tea?when+'の'+range+'、'+c.place+'で。あなたを見つけるの、得意なの。':when+'の'+range+'ならいいよ。'+c.place+'ね。財布、忘れないでね？';
  }
  function sync(s){
    const time=now(s);
    for(const id of ids){
      const t=s.phone[id], c=contacts[id];
      // A resident can start a conversation once, on the morning after meeting.
      if(s.day>0&&s.bonds[id].last===s.day-1&&t.used.morning===undefined&&
          !t.pending&&!t.plan&&s.minute===World.initial().minute&&t.log[0].at<time){
        append(t,time,c.morning);
        t.used.morning=s.day;
      }
      if(t.pending&&time>=t.pending.at){
        const at=t.pending.at;
        append(t,at,reply(t,id));
      }
      if(!t.plan)continue;
      if(time>=t.plan.end){
        append(t,t.plan.end,c.missed);
        t.plan=null;
      }else if(!t.plan.reminded&&time>=t.plan.start){
        // No duplicate notification if the invitation was just accepted on site.
        if(t.log.at(-1).at<t.plan.start)append(t,t.plan.start,c.ready);
        t.plan.reminded=true;
      }
    }
  }
  function here(s,id){
    const plan=s.phone[id]?.plan;
    return !!plan&&now(s)>=plan.start&&now(s)<plan.end;
  }
  function complete(s,id){
    if(!here(s,id))return false;
    const t=s.phone[id];
    t.plan=null;
    append(t,now(s),contacts[id].thanks);
    return true;
  }
  return {contacts,ids,now,initial,valid,read,unread,choices,prompt,send,sync,here,complete};
})();
