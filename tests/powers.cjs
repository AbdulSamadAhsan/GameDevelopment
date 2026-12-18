const {test}=require('node:test');
const assert=require('node:assert/strict');
const Climb=require('../engine.js');
const dt=1/120;
function setup(hero,level=0) {
  const events=[];
  const game=new Climb(420,900,e=>events.push(e),42,Climb.levels[level].start,hero);
  return {game,events};
}
test('Clover gains height again, but a second press during cooldown does nothing',()=>{
  const {game,events}=setup('bunny');
  for (let i=0;i<62;i++) game.advance(dt,0);
  assert.ok(game.pos.vy<0);
  game.advance(dt,0,true);
  const up=game.pos.vy;
  assert.ok(up>600);
  game.advance(dt,0,true);
  assert.ok(game.pos.vy<up);
  assert.equal(events.filter(e=>e==='power').length,1);
});
test('Finn can dash through a nearby foe and hit a boss once',()=>{
  const {game}=setup('fox');
  game.enterBoss();
  game.pos.x=50;
  game.advance(dt,1,true);
  for (let n=0;n<23;n++) game.advance(dt,1);
  assert.equal(game.pos.x,183);
  assert.equal(game.boss.hp,2);
  assert.equal(game.hearts,3);
});
test('Pip freezes advancing critters and the boss attack countdown',()=>{
  const {game}=setup('penguin');
  const foe=game.hurdles[0],oldX=foe.x;
  game.advance(dt,0,true);
  for (let n=0;n<120;n++) game.advance(dt,0);
  assert.equal(foe.x,oldX);
  assert.ok(game.pos.y>0);
  game.enterBoss();
  for (let n=0;n<150;n++) game.advance(dt,0);
  const age=game.boss.age, x=game.boss.x;
  assert.ok(game.boss.attacks.length);
  game.advance(dt,-1,true);
  for (let n=0;n<350;n++) game.advance(dt,0);
  assert.equal(game.boss.age,age);
  assert.equal(game.boss.x,x);
  for (let n=0;n<20;n++) game.advance(dt,0);
  assert.ok(game.boss.age>age);
});
test('Nova clears nearby threats and can stop an incoming attack',()=>{
  const {game}=setup('dragon');
  game.advance(dt,0,true);
  assert.ok(game.hurdles[0].gone);
  assert.ok(!game.hurdles.at(-1).gone);
  game.enterBoss();
  for (let n=0;n<150;n++) game.advance(dt,0);
  assert.equal(game.boss.attacks.length,1);
  const hp=game.boss.hp;
  game.advance(dt,0,true);
  assert.equal(game.boss.hp,hp-1);
  assert.equal(game.boss.attacks.length,0);
});
test('even a boost stops at each gate and unopposed attacks end a run',()=>{
  for(let i=0;i<4;i++) {
    const {game,events}=setup('bunny',i);
    const end=Climb.levels[i].end;
    game.high=game.pos.y=end*10-5;
    game.resize(420,900);
    game.stars=4;
    game.collect();
    for(let n=0;n<100&&!game.boss;n++) game.advance(dt,0);
    assert.ok(game.boss);
    assert.equal(game.stars,0);
    assert.equal(game.meters,end-1);
    for(let n=0;n<3200 && !game.ended;n++) game.advance(dt,1);
    assert.ok(events.includes('danger'));
    assert.equal(game.meters,end-1);
    assert.equal(game.hearts,0);
    assert.equal(events.at(-1),'fall');
  }
});
