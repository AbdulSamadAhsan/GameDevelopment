// Run with Node.js 22+ after npm ci. All score storage stays in memory.
const assert = require('node:assert/strict');
const { test, beforeEach } = require('node:test');
const { createRequire } = require('node:module');
const { setImmediate: tick } = require('node:timers/promises');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const app = createRequire(require.resolve('../package.json'));
const Climb = app('./engine.js');

// Always fail closed if a test accidentally tries to use a live service.
global.fetch = async () => { throw new Error('Network disabled in leaderboard tests'); };
process.env.BLOB_READ_WRITE_TOKEN = 'test-only';
const sdk = app('@vercel/blob');
let file, conflicts, writes;
beforeEach(() => { file = null; conflicts = writes = 0; });
app.cache[app.resolve('@vercel/blob')].exports = {
  ...sdk,
  async get(path, options) {
    assert.equal(options.access, 'private');
    assert.equal(options.useCache, false);
    const snapshot = file;
    await tick(); // Force simultaneous requests to see the same revision.
    if (!snapshot) return null;
    assert.equal(path, snapshot.path);
    return { statusCode: 200, blob: { etag: snapshot.etag }, stream: new Response(snapshot.data).body };
  },
  async put(path, data, options) {
    assert.equal(options.access, 'private');
    assert.ok(!options.addRandomSuffix);
    if (file && options.ifMatch !== file.etag) {
      if (!options.ifMatch) throw new sdk.BlobError('Blob already exists');
      conflicts++;
      throw new sdk.BlobPreconditionFailedError();
    }
    file = { path, data, etag: '"rev' + ++writes + '"' };
    return { etag: file.etag };
  }
};
const board = app('./api/leaderboard.js');
const alice = 'a1'.repeat(16);
const bob = 'b2'.repeat(16);
const cal = 'c3'.repeat(16);

// Produce real runs against the game engine, including a screen rotation.
function play(moves, sizes = [[57, 1180, 700]], seed = 2163, powers = [], hero = 'bunny', events = [], heartPickups = true) {
  const width = 420, height = 900;
  let ticks = 0, axis = 0, finished = false;
  const game = new Climb(width, height, e => {
    events.push(e);
    if (e === 'fall') finished = true;
  }, seed, 0, hero, heartPickups);
  while (!finished && ticks < 2000) {
    const size = sizes.find(([t]) => t === ticks);
    if (size) game.resize(size[1], size[2]);
    const input = moves.find(([t]) => t === ticks);
    if (input) axis = input[1];
    game.advance(1/120, axis, powers.includes(ticks));
    ticks++;
  }
  assert.ok(finished, 'The fixture must end in a fall.');
  return { seed, ...(heartPickups ? { heartPickups:true } : {}), width, height, ticks,
    moves, powers, sizes, meters: game.meters, stars: game.count };
}
const low = play([[0,-1]], []);
const mid = play([[0,1],[40,0],[102,1]]);
const high = play([[0,1],[40,0],[89,-1],[129,0],[178,-1]]);
assert.ok(high.meters > mid.meters && mid.meters > low.meters);

async function request(method, id, body, expectError = false) {
  const headers = {};
  if (id) headers['x-skyhop-player'] = id;
  if (body) {
    headers['content-type'] = 'application/json';
    headers['content-length'] = String(Buffer.byteLength(JSON.stringify(body)));
  }
  const res = {
    statusCode: 200, setHeader() {},
    status(code) { this.statusCode = code; return this; },
    json(data) { this.data = data; return this; }
  };
  await board({ method, headers, body }, res);
  const context = method + ' returned ' + res.statusCode + ' ' + JSON.stringify(res.data);
  if (expectError) {
    assert.ok(res.statusCode >= 400 && res.statusCode < 500, context);
    return;
  }
  assert.ok(res.statusCode >= 200 && res.statusCode < 300, context);
  assert.ok(Array.isArray(res.data.rows), context);
  for (const key of [alice, bob, cal]) assert.ok(!JSON.stringify(res.data).includes(key));
  for (const row of res.data.rows) {
    assert.deepEqual(Object.keys(row).sort(), ['hero', 'meters', 'mine', 'name', 'stars']);
  }
  return res.data.rows;
}
const score = (name, run) => ({ name, hero: 'bunny', run });
const post = (id, name, run) => request('POST', id, score(name, run));

test('anonymous reads, cross-browser ranking, ownership and private identifiers', async () => {
  assert.deepEqual(await request('GET'), []);
  await post(alice, 'Alice', low);
  await post(bob, 'Bob', high);
  const rows = await request('GET', alice);
  assert.deepEqual(rows.map(r => [r.name, r.meters, r.stars, r.hero, r.mine]), [
    ['Bob', high.meters, high.stars, 'bunny', false],
    ['Alice', low.meters, low.stars, 'bunny', true]
  ]);
  const publicRows = await request('GET');
  assert.ok(publicRows.every(r => !r.mine));
  assert.ok(!file.data.includes(alice) && !file.data.includes(bob));
  assert.ok(!JSON.stringify(publicRows).includes('moves'));
});

test('keep one best per player, then remove just that player', async () => {
  await post(alice, 'Alice', mid);
  await post(bob, 'Bob', low);
  await post(alice, 'Alice', high);
  await post(alice, 'Alice', low);
  assert.deepEqual((await request('GET')).map(r => r.meters), [high.meters, low.meters]);
  await request('DELETE', alice);
  assert.deepEqual((await request('GET', bob)).map(r => [r.name, r.mine]), [['Bob', true]]);
  await request('DELETE', bob);
  assert.deepEqual(await request('GET'), []);
});

test('reject invalid names, missing identity, inconsistent runs and unfinished replays', async () => {
  await post(alice, 'Alice', mid);
  const prior = writes;
  await request('POST', undefined, score('Bob', high), true);
  await request('DELETE', undefined, undefined, true);
  await request('POST', bob, score('', high), true);
  await request('POST', bob, { ...score('Bob', high), hero: 'unknown' }, true);
  for (const patch of [
    { meters: high.meters + 1 }, { stars: high.stars + 1 },
    { ticks: high.ticks - 1 }, { ticks: high.ticks + 1 },
    { width: 0 }, { moves: [[0, 2]] }, { moves: [[10, 1], [2, 0]] },
    { powers: undefined }, { powers: [0,0] }, { powers: [5,3] },
    { powers: [-1] }, { powers: [high.ticks] }, { powers: [1.5] },
    { powers: [[1]] }, { powers: ['1'] },
    { heartPickups: false }, { heartPickups: null }, { heartPickups: 1 },
    { heartPickups: 'true' }, { heartPickups: [201] }, { hearts: 3 }, { heartCount: 1 },
    { sizes: [[0, 420, 0]] }, { seed: -1 }
  ]) {
    await request('POST', bob, score('Bob', { ...high, ...patch }), true);
  }
  assert.equal(writes, prior);
});

function recorderFor(stored) {
  const window = {};
  runInNewContext(readFileSync(app.resolve('./scores.js'), 'utf8'), {
    window,
    document: { getElementById: () => ({ addEventListener() {} }) },
    localStorage: {
      getItem: key => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value)
    }
  });
  return window.scoreboard;
}

test('the client keeps only current-version ranked replays and records each power press', async () => {
  const old = JSON.stringify(score('Alice', high));
  const stored = new Map([['skyhop.player', alice], ['skyhop.replay3', old]]);
  const recorder = recorderFor(stored);
  recorder.begin({ startY: 500 });
  recorder.tick(-1, true);
  recorder.finish({ meters: 90, count: 3 }, 'fox');
  assert.equal(stored.has('skyhop.replay4'), false);

  recorder.begin(low);
  for (let i=0; i<20001; i++) recorder.tick(0, true);
  recorder.finish({ meters: 100, count: 5 }, 'fox');
  assert.equal(stored.has('skyhop.replay4'), false);

  const run = play([[0,-1]], [], 2163, [24,25], 'fox');
  recorder.begin(run);
  for (let i = 0; i < run.ticks; i++) recorder.tick(-1, run.powers.includes(i));
  recorder.finish({ meters: run.meters, count: run.stars }, 'fox');
  const saved = JSON.parse(stored.get('skyhop.replay4'));
  assert.deepEqual(saved, { run, hero: 'fox' });
  assert.equal(stored.get('skyhop.replay3'), old);
  const rows = await request('POST', alice, { name:'Alice', ...saved });
  assert.equal(rows[0].hero,'fox');
});

test('double hop must occur on the recorded tick, and a cooldown press is harmless', async () => {
  const run = play([[0,-1]], [], 2163, [24,25]);
  assert.ok(run.meters > low.meters);
  await post(alice, 'Alice', run);
  await request('POST', bob, score('Bob', { ...run, powers:[25] }), true);
  await request('POST', bob, { ...score('Bob', run), hero:'fox' }, true);
  assert.equal(writes, 1);
});

// Cross the meadow and launch into the first arena from the spring.
const meadow = [[0,1],[41,0],[90,-1],[131,0],[180,-1],[221,0],
  [270,1],[310,0],[361,-1],[408,0],[449,1]];

test('pending replays use the original rules while a pickup lets the same climb last longer', async () => {
  const past = [], now = [];
  const legacy = play(meadow, [], 2163, [], 'bunny', past, false);
  const current = play(meadow, [], 2163, [], 'bunny', now);
  assert.ok(!past.includes('heal') && now.includes('heal'));
  assert.ok(current.ticks > legacy.ticks);

  const pending = JSON.stringify({ hero:'bunny', run:legacy });
  const stored = new Map([['skyhop.player', alice], ['skyhop.replay4', pending]]);
  const recorder = recorderFor(stored);
  recorder.begin(low);
  for (let i=0; i<low.ticks; i++) recorder.tick(-1);
  recorder.finish({ meters:low.meters, count:low.stars }, 'bunny');
  assert.equal(stored.get('skyhop.replay4'), pending);
  await request('POST', alice, { name:'Alice', ...JSON.parse(pending) });
  await post(bob, 'Bob', current);
  await request('POST', cal, score('Cal', { ...legacy, heartPickups:true }), true);
  const { heartPickups, ...withoutFlag } = current;
  assert.equal(heartPickups, true);
  await request('POST', cal, score('Cal', withoutFlag), true);
  assert.equal(writes, 2);
});

test('ranked boss encounters replay the selected hero’s power and final loss', async () => {
  for (const [player,hero] of [[alice,'penguin'],[bob,'dragon']]) {
    const events = [];
    const run = play(meadow, [], 2163, [501,502], hero, events);
    assert.ok(events.includes('boss') && events.includes('bossHit'));
    assert.equal(events.filter(e => e==='power').length, 1);
    assert.equal(events.at(-1), 'fall');
    const rows = await request('POST', player, { name:hero, hero, run });
    assert.equal(rows.find(r => r.mine).hero, hero);
    if (hero==='penguin') {
      await request('POST', cal, { name:'Cal', hero, run:{ ...run, powers:[] } }, true);
    }
  }
});

test('a four-boss climb can finish on the victory tick or a later fall', async () => {
  const run = {seed:0, width:420, height:900, heartPickups:true, ticks:0, moves:[], powers:[], sizes:[]};
  const game = new Climb(run.width,run.height,()=>{},run.seed);
  let aim, axis = 0;
  function step(input) {
    if (input!==axis) run.moves.push([run.ticks,input]);
    axis = input;
    game.advance(1/120,axis);
    run.ticks++;
  }
  // Aim for the highest reachable main island after each bounce or follow the boss.
  while (game.stage<4 && !game.ended && run.ticks<6000) {
    if (!aim || game.sinceJump===0) {
      const peak = game.pos.y + game.pos.vy**2/2600;
      aim = game.platforms.findLast(p=>!p.side && !p.broken && p.y<=peak);
    }
    step(game.steerTo(game.boss?.x ?? aim?.x,axis));
  }
  assert.equal(game.stage,4);
  assert.equal(game.clears,4);
  run.meters = game.meters;
  run.stars = game.count;
  await request('POST', alice, score('Alice', {...run,ticks:run.ticks-1,meters:319}), true);
  await request('POST', alice, score('Alice', {...run,ticks:run.ticks+1}), true);
  assert.equal(writes,0);
  assert.equal((await post(alice,'Alice',run))[0].meters,320);
  while (!game.ended && run.ticks<6500) step(-1);
  assert.ok(game.ended);
  const rows = await post(alice,'Alice',{...run,meters:game.meters,stars:game.count});
  assert.ok(rows[0].meters>320);
});

test('overlapping writes retry with the newest version and preserve other players', async () => {
  await post(alice, 'Alice', low);
  await Promise.all([post(bob, 'Bob', high), post(cal, 'Cal', mid)]);
  assert.ok(conflicts > 0, 'expected at least one conditional write conflict');
  assert.deepEqual((await request('GET')).map(r => r.name), ['Bob', 'Cal', 'Alice']);
});

test('two simultaneous submissions can initialize an empty board', async () => {
  const tied = play([[0,1]], []);
  assert.equal(tied.meters, low.meters);
  assert.ok(tied.stars > low.stars);
  await Promise.all([post(alice, 'Alice', low), post(bob, 'Bob', tied)]);
  assert.deepEqual((await request('GET')).map(r => r.name), ['Bob', 'Alice']);
  const updated = await post(alice, 'Alice', tied);
  assert.equal(updated.find(r => r.mine).stars, tied.stars);
});

test('only the top 50 scores are retained, including at the cutoff', async () => {
  for (let n = 0; n < 50; n++) {
    await post(n.toString(16).padStart(32, '0'), 'Guest ' + n, mid);
  }
  const full = await request('GET');
  assert.equal(full.length, 50);
  assert.deepEqual(await post(alice, 'Alice', low), full);
  const next = await post(bob, 'Bob', high);
  assert.equal(next.length, 50);
  assert.equal(next[0].name, 'Bob');
  assert.ok(next[0].mine);
});
