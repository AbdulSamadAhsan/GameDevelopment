const {test} = require('node:test');
const assert = require('node:assert/strict');
const Climb = require('../engine.js');
const dt = 1/120;

function setup(start=0) {
  const events = [];
  const game = new Climb(420,900,e=>events.push(e),42,start);
  game.stars = 3;
  game.count = 8;
  return {game,events};
}

// Place the middle of the player's body at the requested world coordinate.
// Each contact still runs through the normal fixed-step collision pass.
function contact(game,x,y) {
  Object.assign(game.pos,{x,y:y-23,vx:0,vy:0});
  game.advance(dt,0);
}

test('hearts start on row 3 and repeat every sixth main row up to each gate',()=>{
  for (const {start,end} of Climb.levels) {
    for (const width of [420,920]) {
      const game = new Climb(width,900,()=>{},47,start);
      assert.equal(game.platforms.find(p=>p.heart).row,3);
      for (const p of game.platforms) {
        assert.equal(Boolean(p.heart),!p.side && p.row%6===3 && p.y+41<end*10);
        if (p.heart) {
          assert.ok(Number.isFinite(p.heartOffset));
          assert.ok(Math.abs(p.x+p.heartOffset)+p.drift < game.arena/2);
          if (p.star) assert.ok(Math.abs(p.heartOffset)>28);
        }
      }
    }
  }
  const {game}=setup(210);
  game.enterBoss();
  game.leaveBoss();
  game.resize(420,2500);
  assert.deepEqual(game.platforms.filter(p=>p.heart).slice(0,3).map(p=>p.row),[3,9,15]);
});

test('a heart stays at full health, heals once on overlap and preserves stars',()=>{
  const {game,events} = setup();
  const p = game.platforms.find(p=>p.row===3 && !p.side);
  const x = p.x+p.heartOffset, y = p.y+41;
  contact(game,x,y);
  assert.equal(game.hearts,3);
  assert.equal(p.heart,true);
  game.hearts=1;
  contact(game,x,y+58);
  assert.equal(game.hearts,1);
  assert.equal(p.heart,true);
  contact(game,x,y);
  assert.equal(game.hearts,2);
  assert.ok(!p.heart);
  contact(game,x,y);
  assert.equal(game.hearts,2);
  assert.deepEqual(events,['heal']);
  assert.equal(p.star,true);
  assert.equal(game.stars,3);
  assert.equal(game.count,8);
});

test('a crossing foe cannot undo healing on the pickup frame',()=>{
  const {game,events} = setup();
  const p = game.platforms.find(p=>p.heart);
  const x = p.x+p.heartOffset, y = p.y+41;
  game.hearts=2;
  game.hurdles=[{kind:'puff',x,y,base:y,center:x,rate:0,range:0,phase:0}];
  contact(game,x,y);
  assert.equal(game.hearts,3);
  assert.equal(game.shieldUntil,game.time+.5);
  assert.deepEqual(events,['heal']);
  game.time=game.shieldUntil;
  contact(game,x,y);
  assert.equal(game.hearts,2);
  assert.deepEqual(events,['heal','hit']);
});

test('contact with a star and heart together awards both',()=>{
  const {game,events}=setup();
  const p=game.platforms.find(p=>p.heart);
  game.hearts=1;
  contact(game,p.x+p.heartOffset/2,p.y+41);
  assert.equal(game.hearts,2);
  assert.equal(game.stars,4);
  assert.equal(game.count,9);
  assert.deepEqual(events.sort(),['heal','star']);
  assert.ok(!p.heart && !p.star);
});

test('a heart on a moving island follows its current position',()=>{
  const {game,events} = setup(50);
  const p = game.platforms.find(p=>!p.side && p.row===3);
  assert.equal(p.type,'moving');
  game.hearts=2;
  // Use both ends of the patrol so the first contact misses after the move.
  game.time=(Math.PI*2.5-p.phase)/p.rate-dt;
  contact(game,p.center-p.drift+p.heartOffset,p.y+41);
  assert.equal(game.hearts,2);
  assert.equal(p.heart,true);
  contact(game,p.x+p.heartOffset,p.y+41);
  assert.equal(game.hearts,3);
  assert.equal(events.filter(e=>e==='heal').length,1);
});

test('each boss drops one heart at half HP with a floor-relative pickup position',()=>{
  for (const level of Climb.levels) {
    const {game,events} = setup(level.start);
    game.enterBoss();
    const boss = game.boss;
    const half = Math.floor(level.hp/2);
    while (boss.hp>half) {
      assert.ok(!boss.heart);
      game.time=boss.hurtUntil;
      game.hitBoss();
    }
    assert.equal(boss.hp,half);
    const drop = boss.heart;
    assert.ok(drop && Math.abs(drop.x)<=183 && drop.y>0);
    const y = boss.floor+drop.y;
    contact(game,drop.x,y);
    assert.equal(game.hearts,3);
    assert.ok(boss.heart);
    game.hearts=2;
    contact(game,drop.x>0 ? -160 : 160,y);
    assert.equal(game.hearts,2);
    assert.ok(boss.heart);
    contact(game,drop.x,y);
    assert.equal(game.hearts,3);
    assert.ok(!boss.heart);
    game.hearts=2;
    contact(game,drop.x,y);
    assert.equal(game.hearts,2);
    while (boss.hp>0) {
      game.time=boss.hurtUntil;
      game.hitBoss();
      assert.ok(!boss.heart);
    }
    assert.equal(events.filter(e=>e==='heal').length,1);
    assert.equal(game.stars,3);
    assert.equal(game.count,8);
  }
});

test('legacy replays have no pickups and preserve the seeded route',()=>{
  const legacy = new Climb(420,900,()=>{},42,0,'bunny',false);
  const {game} = setup();
  const route = game.platforms.map(({heart,heartOffset,...p})=>p);
  assert.deepEqual(legacy.platforms,route);
  assert.deepEqual(legacy.hurdles,game.hurdles);
  legacy.enterBoss();
  while (legacy.boss.hp>0) {
    legacy.time=legacy.boss.hurtUntil;
    legacy.hitBoss();
    assert.ok(!legacy.boss.heart);
  }
});
