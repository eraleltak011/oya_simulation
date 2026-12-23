const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
const source=name=>readFileSync(path.join(__dirname,'../dist',name),'utf8');
const {W,S,D}=runInNewContext(['studio.js','world.js','duel.js','sale.js'].map(source).join('\n')+'\n({W:World,S:Sale,D:Duel})');
const fresh=()=>{const s=W.initial();s.day=0;return s;};
const names={tamaki:'環'};

test('the week is reckoned on Monday morning: paid in full or one more warning',()=>{
  const s=fresh();
  S.of(s);
  assert.equal(S.status(s).days,7);
  assert.equal(S.status(s).left,25000);
  s.day=6;
  assert.deepEqual([...S.settle(s)],[]);
  s.day=7;
  const told=S.settle(s);
  assert.equal(told[0].type,'strike');
  assert.equal(S.status(s).strikes,1);
  // Paying this week's share keeps the count where it is.
  s.debt-=25000;s.paid+=25000;
  assert.equal(S.status(s).left,0);
  s.day=14;
  assert.equal(S.settle(s)[0].type,'met');
  assert.equal(S.status(s).strikes,1);
  assert.deepEqual([...S.settle(s)],[]);
  assert.match(S.line(s),/催促 1／3/);
});
test('rights she holds cost him each week, and her obedience pays',()=>{
  const s=fresh();
  S.of(s);
  const p=D.of(s,'tamaki');
  p.rights=2;p.obey=1;
  const before=W.balance(s,0);
  s.debt-=25000;s.paid+=25000;
  s.day=7;
  const told=S.settle(s,names);
  assert.deepEqual([...told.map(t=>t.type)],['met','kept','extra']);
  assert.equal(W.balance(s,0),before-25000-7000+2000);
  assert.match(S.tell(told),/環に渡した権利のぶん、7,000円/);
});
test('her spare key costs him rest at night',()=>{
  const s=fresh();
  D.of(s,'tamaki');s.duel.reason=0;
  s.day=1;
  assert.equal(D.reason(s),40);
  s.duel.people.tamaki.rights=3;
  assert.equal(D.reason(s),25);
  D.rest(s,0);
  assert.equal(s.duel.reason,25);
});
test('three unpaid weeks sell the building; the end is told once',()=>{
  const s=fresh();
  S.of(s);
  assert.equal(S.ending(s),null);
  for(const day of [7,14,21]){s.day=day;S.settle(s);}
  const end=S.ending(s);
  assert.equal(end.kind,'sold');
  S.close(s,end.kind);
  assert.equal(S.ending(s),null);
  assert.equal(S.status(s).strikes,0);
});
test('the last right makes it her building; a cleared loan ends by who leads',()=>{
  let s=fresh();
  D.of(s,'tamaki').rights=5;
  assert.equal(S.ending(s,names).kind,'hers');
  assert.match(S.ending(s,names).title,/環/);
  s=fresh();s.debt=0;
  assert.equal(S.ending(s).kind,'free');
  D.of(s,'tamaki').obey=3;
  assert.equal(S.ending(s,names).kind,'his');
  s.duel.people.tamaki.pace=3;
  assert.equal(S.ending(s,names).kind,'both');
  // With nothing left to pay, no week is counted against him.
  s.day=7;
  assert.equal(S.settle(s).some(t=>t.type==='strike'),false);
});
