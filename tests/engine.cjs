const assert = require('node:assert/strict');
const {test} = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const Climb = require('../engine.js');

const dt = 1/120;
const starts = [0, 50, 120, 210];
const ends = [50, 120, 210, 320];
const kinds = ['puff', 'bat', 'frost', 'comet'];
const heroes = ['bunny', 'fox', 'penguin', 'dragon'];

// Execute the browser branch in its own realm. A replay must not consult the
// browser's random source when the run already has a seed.
const browser = {window: {}};
const source = fs.readFileSync(require.resolve('../engine.js'), 'utf8');
vm.runInNewContext(`
  const Math = globalThis.Math;
  Math.random = () => { throw Error('Unseeded route generation'); };
` + source, browser);
const Client = browser.window.Climb;

test('Level boundaries and practice starts', () => {
  assert.deepEqual(Climb.levels.map(level => level.start), starts);
  assert.deepEqual(Climb.levels.map(level => level.kind), kinds);
  assert.deepEqual(Climb.levels.map(level => level.end), ends);
  for (const [i,m] of starts.entries()) {
    assert.equal(Climb.levelAt(m), i);
    assert.equal(Climb.levelAt(m-.1), Math.max(0,i-1));
    const game = new Climb(420,850,()=>{},0,m);
    assert.equal(game.pos.y, m*10);
    assert.equal(game.platforms[0].y, game.pos.y);
    assert.equal(game.hurdles[0].kind, kinds[i]);
    assert.ok(game.hurdles.every(h => h.row>=2));
  }
});

// Aim for the highest nearby landing, preferring the main route. A stomp
// changes the jump height, so choose a fresh destination on that event too.
function landing(game) {
  const b = game.pos;
  const maxY = b.y + b.vy**2/2600;
  const options = game.platforms.filter(q => !q.broken && q.y>b.y && q.y<=maxY);
  const reach = b.vy===876 ? 210 : 157;
  const nearby = options.filter(q => Math.abs(q.x-b.x)<reach + q.width/2);
  return nearby.findLast(q => !q.side) || nearby.at(-1) || options[0] || {x:b.x};
}

// The pilot observes motion and sends ordinary left/right inputs. No platform,
// hazard, health, or random state is altered to keep the pilot alive.
function steer(game, target, history) {
  const b = game.pos;
  let aim = game.boss?.x ?? target.x;
  const maxY = b.y + Math.max(0,b.vy)**2/2600;
  const h = game.hurdles.find(q => !q.gone && q.y>b.y+2 && q.y<maxY+52);
  if (!game.boss && h && b.vy>0 && game.time>=game.shieldUntil && !game.boost) {
    // Estimate where the nearest patrol will be when we rise past it.
    const delta = h.y - b.y - 21;
    const t = (b.vy-Math.sqrt(Math.max(0,b.vy*b.vy-2600*delta)))/1300;
    const vx = (h.x-(history.get(h)??h.x))/dt;
    const x = h.x + vx*Math.max(0,Math.min(t,.21));
    const gap = x-b.x;
    if (t<.18 && Math.abs(gap)<40+Math.abs(b.vx*.1)) aim = x-Math.sign(gap)*43;
  }
  for (const q of game.hurdles) history.set(q,q.x);
  const distance = aim-b.x;
  const braking = b.vx*b.vx/(2*(game.gliding ? 860 : 3030));
  if (Math.abs(distance)<3 || (distance*b.vx>=0 && Math.abs(distance)<=braking+1)) return 0;
  return Math.sign(distance);
}

function requestPower(game, hero) {
  if (game.boost || game.readyAt>game.time || game.boss?.hp===0) return false;
  const b = game.pos;
  if (hero==='bunny') return game.boss ? b.vy<85 && b.vy>0 && game.boss.age<1 : b.vy<30 && b.vy>-100;
  if (hero==='fox') return game.boss ? b.face*(game.boss.x-b.x)>25 : Math.abs(b.vx)>250;
  return !!game.boss || game.hurdles.some(h =>
    !h.gone && Math.abs(h.x-b.x)<125 && h.y>b.y && h.y-b.y<145);
}

function play(seed, level, hero, width, stats) {
  const start = starts[level];
  const height = width===420 ? 950 : 700;
  const history = new WeakMap();
  const events = [], replayEvents = [];
  let landings = 0, bossHits = 0, refreshTarget = false;
  let hearts = 3, stars = 0, stomps = 0, clears = 0;
  const game = new Client(width,height,(event,p) => {
    events.push([event,p?.row,p?.type]);
    stats.events[event] = (stats.events[event]||0)+1;
    if (event==='power') stats.powers[hero]++;
    if (event==='hit') hearts--;
    if (event==='heal') hearts++;
    if (event==='stomp') stomps++;
    if (event==='star' || event==='stomp') stars++;
    if (event==='boss') {
      stats.encounters[game.stage]++;
      bossHits = 0;
    }
    if (event==='bossHit') bossHits++;
    if (event==='bossClear') {
      assert.equal(bossHits,Climb.levels[game.stage].hp);
      assert.equal(game.boss.hp,0);
      stats.cleared[game.stage]++;
      clears++;
    }
    if (p && (event==='jump' || event==='spring' || event==='break')) {
      landings++;
      stats.tiles[p.type] = (stats.tiles[p.type]||0)+1;
      assert.equal(game.gliding,p.type==='ice');
    }
    if (['jump','spring','break','stomp','bossClear','power'].includes(event)) refreshTarget=true;
  },seed,start,hero);
  const replay = new Climb(width,height,(name,p) => replayEvents.push([name,p?.row,p?.type]),seed,start,hero);
  assert.equal(game.meters,start);
  assert.equal(game.camera.y,game.startY-height*.2);
  assert.equal(game.seed,seed);
  assert.equal(JSON.stringify(game),JSON.stringify(replay));
  assert.equal(game.hero,hero);
  let target = landing(game);
  assert.equal(target.row,1);
  for (let tick=0; tick<8500 && !game.ended; tick++) {
    if (tick%441===17) {
      const dims = tick%2===1 ? [420,940] : [1450,700];
      game.resize(...dims);
      replay.resize(...dims);
      stats.rotations++;
    }
    if (refreshTarget) {
      target = landing(game);
      refreshTarget = false;
    }
    const axis = steer(game,target,history);
    const usePower = requestPower(game,hero);
    const before = game.meters;
    const stage = game.stage;
    game.advance(dt,axis,usePower);
    replay.advance(dt,axis,usePower);
    assert.equal(game.pos.x,replay.pos.x);
    assert.equal(game.pos.y,replay.pos.y);
    assert.equal(game.meters,replay.meters);
    assert.equal(game.count,replay.count);
    assert.equal(game.ended,replay.ended);
    assert.equal(game.hearts,replay.hearts);
    assert.equal(game.boss?.hp,replay.boss?.hp);
    assert.ok(game.meters>=before);
    if (game.boss) {
      assert.equal(game.meters,ends[stage]-1);
      assert.equal(game.boss.hp,Climb.levels[stage].hp-bossHits);
      assert.ok(game.pos.y>=game.boss.floor);
    }
    if (game.stage!==stage) {
      // Rebuilding the next route also moves game.top. The first bounce
      // must land on its starting island, never the top of the new route.
      assert.equal(game.stage,stage+1);
      assert.equal(clears,game.stage-level);
      assert.equal(game.meters,ends[stage]);
      assert.equal(game.pos.y,ends[stage]*10);
      assert.equal(game.pos.y,game.platforms[0].y);
      assert.equal(game.platforms[0].row,0);
    }
    if (game.boost) assert.ok(game.boost.to, 'Boost must have a landing');
    if (game.stage<ends.length) assert.ok(game.meters<ends[game.stage]);
    assert.ok(game.hearts>=0 && game.hearts<=3);
    if (!game.boss) assert.ok(Math.abs(game.pos.x-game.camera.x)<=game.width/2);
    if (tick%601===0) assert.equal(JSON.stringify(game),JSON.stringify(replay));
    stats.frames++;
  }
  assert.deepEqual(events,replayEvents);
  assert.equal(JSON.stringify(game),JSON.stringify(replay));
  assert.equal(game.hearts,hearts);
  assert.equal(game.count,stars);
  assert.equal(game.stomps,stomps);
  assert.equal(game.clears,clears);
  assert.equal(game.ended,events.at(-1)?.[0]==='fall');
  assert.ok(landings>0, 'The first jump must be reachable');
  if (!game.ended) stats.survived++;
  else if (!game.hearts) stats.outOfHearts++;
  else stats.fell++;
  if (game.meters>320) stats.endless++;
}

test('All four heroes replay identically during climbs, boss fights and rotations', t => {
  const stats = {
    frames:0, rotations:0, survived:0, outOfHearts:0, fell:0, endless:0,
    events:{}, tiles:{}, encounters:starts.map(()=>0), cleared:starts.map(()=>0),
    powers:Object.fromEntries(heroes.map(h=>[h,0]))
  };
  // Sixteen courses per hero/stage pairing, including narrow and wide starts.
  const runs = 256;
  for (let i=0; i<runs; i++) {
    const seed = [0,4294967295,3071080201,1][i] ?? (0x378AF5A9*i>>>0);
    const hero = heroes[Math.floor(i/4)%4];
    play(seed,i%4,hero,[420,809,1045,1408,520][i%5],stats);
  }
  t.diagnostic(JSON.stringify({runs,...stats}));
  // Measure coverage rather than requiring a particular survival rate.
  for (const hero of heroes) assert.ok(stats.powers[hero]>0, 'Missing power for '+hero);
  for (const [i,n] of stats.cleared.entries()) {
    assert.ok(n>0 && n<=stats.encounters[i], 'Level '+(i+1)+' boss did not resolve');
  }
  assert.ok(stats.endless>0, 'No player reached the endless climb');
  for (const e of ['star','jump','spring','break','hit','stomp','heal','boost','fall',
    'danger','power','boss','bossHit','bossClear']) {
    assert.ok(stats.events[e]>0, 'Missing event '+e);
  }
  for (const tile of ['grass','moving','spring','ice','crumble']) {
    assert.ok(stats.tiles[tile]>0, 'Missing landing on '+tile);
  }
});
