const {test} = require('node:test');
const assert = require('node:assert/strict');
const Climb = require('../engine.js');
const dt = 1/120;

// A stationary puff makes it possible to test the exact contact boundaries.
const puff = (x,y) => ({x,y,center:x,base:y,range:0,rate:0,phase:0,kind:'puff'});
function fixture() {
  const events=[];
  const game=new Climb(420,900,name=>events.push(name),57);
  game.pos.y=100;
  game.pos.vy=0;
  game.hurdles=[puff(0,121)];
  return {game,events};
}
test('a side hit breaks one heart, removes the critter and protects the player',()=>{
  const {game,events}=fixture();
  game.advance(dt,0);
  assert.deepEqual(events,['hit']);
  assert.equal(game.hearts,2);
  assert.equal(game.hurdles[0].gone,true);
  game.hurdles.push(puff(0,121));
  game.advance(dt,0);
  assert.equal(game.hearts,2);
  assert.equal(game.hurdles[1].gone,undefined);
  game.time=game.shieldUntil;
  game.advance(dt,0);
  assert.equal(game.hearts,1);
});
test('only the body can hurt the player, and takeoff is safe',()=>{
  const {game}=fixture();
  game.pos.x=32;
  game.advance(dt,0);
  assert.equal(game.hearts,3);
  game.pos.x=0;
  game.sinceJump=0;
  game.advance(dt,0);
  assert.equal(game.hearts,3);
});
test('landing on a flying critter awards a star and launches a new jump',()=>{
  const {game,events}=fixture();
  game.pos.y=142;
  game.pos.vy=-490;
  game.gliding=true;
  game.advance(dt,0);
  assert.deepEqual(events,['stomp']);
  assert.ok(game.pos.vy>600 && !game.gliding);
  assert.equal(game.hearts,3);
  assert.equal(game.stomps,1);
  assert.equal(game.count,1);
  assert.equal(game.stars,1);
  assert.ok(game.hurdles[0].gone);
  game.advance(dt,0);
  assert.equal(game.count,1);
});
test('a fifth star from a stomp heals once and protects the whole boost',()=>{
  const {game,events}=fixture();
  game.hearts=1;
  game.stars=game.count=4;
  game.pos.y=142;
  game.pos.vy=-490;
  game.advance(dt,0);
  assert.deepEqual(events,['stomp','heal','boost']);
  assert.equal(game.hearts,2);
  assert.equal(game.count,5);
  assert.ok(game.boost);
  for (let i=0;i<180 && game.boost;i++) {
    game.hurdles=[puff(game.pos.x,game.pos.y+22)];
    game.advance(dt,0);
  }
  assert.ok(game.shieldUntil>game.time);
  assert.equal(game.stars,0);
  assert.equal(game.hearts,2);
  assert.ok(!events.includes('hit'));
});
test('the last heart ends the game exactly once and a fresh climb has three',()=>{
  const {game,events}=fixture();
  game.hearts=1;
  game.advance(dt,0);
  const atEnd=game.time;
  game.advance(dt,0);
  assert.deepEqual(events,['hit','fall']);
  assert.equal(game.time,atEnd);
  assert.equal(game.hearts,0);
  assert.ok(game.ended);
  assert.equal(fixture().game.hearts,3);
});
test('patrols cross the climbing path but stay clear of a waiting player',()=>{
  const kinds=new Set();
  for (const level of Climb.levels) for (const width of [420,675,1240]) {
    for(let seed=0;seed<100;seed++) {
      const game=new Climb(width,780,()=>{},seed,level.start);
      assert.ok(game.hurdles.length);
      let previous=0;
      for(const h of game.hurdles) {
        kinds.add(h.kind);
        assert.ok(Math.abs(h.center)+h.range+20<=game.arena/2);
        assert.ok(h.row-previous<=2);
        previous=h.row;
        const from=game.platforms.find(p=>p.row===h.row-1 && !p.side);
        const to=game.platforms.find(p=>p.row===h.row && !p.side);
        const path=(from.x+to.x)/2;
        assert.ok(Math.abs(h.center-path)<h.range);
      }
      for(let i=0;i<400;i++) game.advance(dt,0);
      assert.equal(game.hearts,3);
    }
  }
  assert.deepEqual([...kinds].sort(),['bat','comet','frost','puff']);
});
