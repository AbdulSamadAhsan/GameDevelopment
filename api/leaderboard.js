// Only this server-side function can access the private Vercel Blob store.
const { createHash } = require('node:crypto');
const { get, put, BlobPreconditionFailedError } = require('@vercel/blob');
const Climb = require('../engine.js');

const path = process.env.VERCEL_ENV === 'production' ? 'rankings/v1.json' : 'test/rankings-v1.json';
const capacity = 50;
const inRange = (x,min,max) => Number.isInteger(x) && x >= min && x <= max;
const dimensions = (w,h) => inRange(w,420,4096) && inRange(h,700,2048) && (w===420 || h===700);
const heroes = new Set(['bunny','fox','penguin','dragon']);
const replayFields = new Set(['seed','heartPickups','width','height','ticks','moves','powers','sizes','meters','stars']);

// Replay the game from the meadow, using the same fixed-step engine as the client.
// Never trust a height supplied by a browser or use the practice starting point.
function verify(run,hero) {
  if (!run || !inRange(run.seed,0,4294967295) || !dimensions(run.width,run.height)
      || !inRange(run.ticks,1,432000) || !Array.isArray(run.moves) || run.moves.length > 20000
      || !Array.isArray(run.powers) || run.powers.length > 20000
      || !Array.isArray(run.sizes) || run.sizes.length > 1000) return false;
  // Pending v3 replays predate pickups. Only the engine can award hearts.
  if (Object.keys(run).some(key=>!replayFields.has(key)) ||
      (Object.hasOwn(run,'heartPickups') && run.heartPickups!==true)) return false;
  const {moves,powers,sizes,ticks} = run;
  let lastPower = -1;
  for (const tick of powers) {
    if (!inRange(tick,lastPower+1,ticks-1)) return false;
    lastPower = tick;
  }
  for (const entries of [moves,sizes]) {
    let last = -1;
    for (const entry of entries) {
      if (!Array.isArray(entry) || !inRange(entry[0],last+1,ticks-1)) return false;
      if (entries === moves ? entry.length!==2 || !inRange(entry[1],-1,1)
                           : entry.length!==3 || !dimensions(entry[1],entry[2])) return false;
      last = entry[0];
    }
  }
  let ended = false, axis = 0, move = 0, size = 0, power = 0;
  const game = new Climb(run.width,run.height,event => {
    if (event==='fall') ended = true;
  },run.seed,0,hero,run.heartPickups===true);
  for (let tick=0;tick<ticks;tick++) {
    if (ended) return false;
    if (sizes[size]?.[0]===tick) {
      const [,w,h] = sizes[size++];
      game.resize(w,h);
    }
    if (moves[move]?.[0]===tick) axis = moves[move++][1];
    // Reproduce each button press. The game enforces each hero's cooldown.
    const usePower = powers[power]===tick;
    if (usePower) power++;
    const stage = game.stage;
    game.advance(1/120,axis,usePower);
    // A victory can stop exactly at the final transition. Endless runs must still end in a fall.
    if (tick===ticks-1 && stage===3 && game.stage===4 && game.clears===4) ended = true;
  }
  return ended && game.meters===run.meters && game.count===run.stars;
}

async function readBoard() {
  const object = await get(path,{access:'private',useCache:false});
  if (!object) return {rows:[],etag:null};
  if (!object.blob.etag || !object.stream) throw new Error('Incomplete read');
  return {rows:await new Response(object.stream).json(),etag:object.blob.etag};
}
const rank = (a,b) => b.meters-a.meters || b.stars-a.stars;

// A concurrent score may arrive while the list is being read. Merge again
// against the latest version instead of discarding the other player's run.
async function changeBoard(id,score) {
  for (let attempt=0;attempt<5;attempt++) {
    const {rows,etag} = await readBoard();
    const previous = rows.find(r=>r.id===id);
    if (!score && !previous) return {rows};
    if (score && previous && rank(previous,score)<=0) return {rows,result:'kept'};
    const next = rows.filter(r=>r.id!==id);
    if (score) {
      next.push(score);
      next.sort(rank);
      if (next.length>capacity && next.pop()===score) return {rows,result:'outside'};
    }
    try {
      await put(path,JSON.stringify(next),{
        access:'private',contentType:'application/json',addRandomSuffix:false,
        ...(etag ? {ifMatch:etag} : {allowOverwrite:false})
      });
      return {rows:next,result:score?'posted':'removed'};
    } catch (err) {
      const conflict = err instanceof BlobPreconditionFailedError || /already exists/i.test(err.message);
      if (!conflict || attempt===4) throw err;
      await new Promise(resolve=>setTimeout(resolve,40+Math.random()*120));
    }
  }
}

module.exports = async function leaderboard(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const error = (status,message)=>res.status(status).json({error:message});
  const method = req.method;
  if (!['GET','DELETE','POST'].includes(method)) {
    res.setHeader('Allow','GET, POST, DELETE');
    return error(405,'Method unavailable.');
  }
  const player=req.headers['x-skyhop-player'];
  const id=typeof player==='string' && /^[a-f0-9]{32}$/.test(player)
    ? createHash('sha256').update(player).digest('hex') : null;
  if (method!=='GET' && !id) return error(400,'Missing player ID.');
  let score;
  if (method==='POST') {
    if (!/^application\/json\b/i.test(req.headers['content-type']||'')) return error(415,'JSON required.');
    if (Number(req.headers['content-length'])>450000) return error(413,'This replay is too large.');
    const {name,hero,run}=req.body||{};
    if (typeof name!=='string' || !/^[a-zA-Z0-9_][a-zA-Z0-9_ ]{0,11}$/.test(name.trim())) {
      return error(400,'Use 1–12 letters, numbers, spaces or underscores.');
    }
    if (!heroes.has(hero) || !verify(run,hero)) return error(422,'Could not verify this run. Try a new climb.');
    score={id,hero,name:name.trim(),meters:run.meters,stars:run.stars};
  }
  try {
    const {rows,result}=method==='GET' ? await readBoard() : await changeBoard(id,score);
    return res.status(200).json({result,rows:rows.map(({id:owner,name,hero,meters,stars})=>({
      name,hero,meters,stars,mine:owner===id
    }))});
  } catch (err) {
    console.error('Score storage unavailable',err.name);
    return error(503,'Leaderboard unavailable. Please try again.');
  }
};
