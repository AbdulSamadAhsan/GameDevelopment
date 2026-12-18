const {test} = require('node:test');
const assert = require('node:assert/strict');
const Climb = require('../engine.js');
const dt = 1/120;
const wall = 198;
const create = (hero='bunny') => new Climb(420,940,()=>{},0,0,hero);

test('target steering is a pure direction request and respects the current walls',()=>{
  const game=create();
  const before=JSON.stringify(game);
  assert.equal(game.steerTo(107),1);
  assert.equal(game.steerTo(-107),-1);
  assert.equal(game.steerTo(0),0);
  assert.equal(game.steerTo(null),0);
  assert.equal(JSON.stringify(game),before);
  for (const sign of [-1,1]) {
    game.pos.x=wall*sign;
    game.pos.vx=322*sign;
    assert.equal(game.steerTo(500*sign),0);
    assert.equal(game.steerTo(0),-sign);
  }
  game.enterBoss();
  game.pos.x=183;
  assert.equal(game.steerTo(500),0);
  assert.equal(game.steerTo(-500),-1);
});

test('braking uses the stop point from the actual neutral physics on grass and ice',()=>{
  for (const gliding of [false,true]) for (const step of [dt,1/60]) {
    for (const speed of [-322,-170,100,240,322]) {
      const game=create();
      game.gliding=gliding;
      game.pos.vx=speed;
      for (let i=0;i<60 && game.pos.vx;i++) game.steer(step,0,wall);
      const stop=game.pos.x;
      game.pos.x=0;
      game.pos.vx=speed;
      assert.equal(game.steerTo(stop,1,step),0);
      assert.equal(game.steerTo(stop-10,1,step),-1);
      assert.equal(game.steerTo(stop+10,1,step),1);
    }
  }
});

// Isolate horizontal steering so passing a platform cannot change the friction.
for (const ice of [false,true]) {
  test('one tap settles without oscillation despite finger jitter on '+(ice?'ice':'grass'),()=>{
    const game=create();
    game.gliding=ice;
    const band=ice ? 5.2 : 2.6;
    for (let distance=10; distance<=wall; distance+=.5) {
      for (const sign of [-1,1]) {
        Object.assign(game.pos,{x:0,vx:0});
        const goal=sign*distance;
        let axis=0, changes=0;
        for (let tick=0; tick<210; tick++) {
          const jitter=tick<120 ? 0 : Math.sin(tick*.4)*2;
          const next=game.steerTo(goal+jitter,axis);
          if (next!==axis) changes++;
          axis=next;
          game.steer(dt,axis,wall);
          assert.ok(sign*(game.pos.x-goal)<=band,'overshoot at '+goal);
        }
        assert.equal(game.pos.vx,0);
        assert.ok(Math.abs(game.pos.x-goal)<=band);
        assert.equal(changes,2,'only start and release should be recorded');
      }
    }
  });

  test('quick retargeting reverses immediately, preserving speed limits on '+(ice?'ice':'grass'),()=>{
    for (const hero of Object.keys(Climb.powers)) {
      const game=create(hero);
      game.gliding=ice;
      let axis=0, peak=0;
      for (let tick=0; tick<180; tick++) {
        const target=tick<13 ? 140 : tick<32 ? -140 : tick<44 ? 105 : -90;
        axis=game.steerTo(target,axis);
        if ([0,13,32,44].includes(tick)) assert.equal(axis,Math.sign(target));
        game.steer(dt,axis,wall);
        peak=Math.max(peak,Math.abs(game.pos.vx));
      }
      assert.equal(peak,322);
      assert.ok(Math.abs(game.pos.x+90)<=(ice ? 5.2 : 2.6));
      assert.equal(game.pos.vx,0);
    }
  });
}

test('a climb steered by taps replays exactly using just scoreboard axis changes',()=>{
  const game=create();
  const moves=[];
  let axis=0, ticks=0;
  const taps=[107,0,-107,wall];
  for (; ticks<600 && !game.ended; ticks++) {
    const x=taps[Math.min(taps.length-1,Math.floor(ticks/90))];
    const next=game.steerTo(x,axis);
    assert.ok([-1,0,1].includes(next));
    if (axis!==next) moves.push([ticks,next]);
    axis=next;
    game.advance(dt,axis);
  }
  assert.ok(game.ended && game.count>0 && game.meters>30);
  assert.ok(moves.length<=taps.length*2);

  const replay=create();
  axis=0;
  let change=0;
  for (let tick=0; tick<ticks; tick++) {
    if (moves[change]?.[0]===tick) axis=moves[change++][1];
    replay.advance(dt,axis);
  }
  assert.equal(change,moves.length);
  assert.equal(JSON.stringify(game),JSON.stringify(replay));
});
