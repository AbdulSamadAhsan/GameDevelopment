// A completed run only leaves this browser if the player chooses to post it.
(() => {
  const $ = id => document.getElementById(id);
  const read = key => { try { return localStorage.getItem('skyhop.'+key); } catch { return null; } };
  function store(key,value) {
    try { localStorage.setItem('skyhop.'+key,value); } catch { /* The session can still play. */ }
  }
  let player=read('player');
  if (!player || !/^[a-f0-9]{32}$/.test(player)) {
    player=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    store('player',player);
  }
  const form=$('postScore'), notice=$('boardNotice'), remove=$('remove'), nickname=$('nickname');
  const better=(a,b)=>!b || a.meters>b.meters || (a.meters===b.meters && a.stars>b.stars);
  let replay, candidate, axis=0, busy=false, confirmDelete=false;
  try { candidate=JSON.parse(read('replay4')); } catch { candidate=null; }
  nickname.value=read('name') || 'Hopper'+(parseInt(player.slice(0,6),16)%900+100);
  const controls=[$('post'),nickname,remove,$('refresh')];
  function begin(game,practice=false) {
    axis=0;
    replay=game.startY || practice ? null : {
      seed:game.seed,heartPickups:true,width:game.width,height:game.height,ticks:0,moves:[],powers:[],sizes:[]
    };
  }
  function resize(w,h) {
    if (!replay) return;
    const previous=replay.sizes.at(-1);
    if (previous && previous[0]===replay.ticks) replay.sizes.pop();
    const current=replay.sizes.at(-1);
    if ((current?.[1]??replay.width)!==w || (current?.[2]??replay.height)!==h) {
      replay.sizes.push([replay.ticks,w,h]);
    }
  }
  function tick(direction,usePower=false) {
    if (!replay) return;
    if (axis!==direction) {
      axis=direction;
      replay.moves.push([replay.ticks,axis]);
    }
    if (usePower) replay.powers.push(replay.ticks);
    replay.ticks++;
  }
  function finish(run,hero) {
    const record=replay;
    replay=null;
    if (!record || !better({meters:run.meters,stars:run.count},candidate?.run) || record.ticks>432000 ||
        record.moves.length>20000 || record.powers.length>20000 || record.sizes.length>1000) return;
    record.meters=run.meters;
    record.stars=run.count;
    candidate={run:record,hero};
    store('replay4',JSON.stringify(candidate));
  }
  function setText(tag,content) {
    const el=document.createElement(tag);
    el.textContent=content;
    return el;
  }
  function fillBoard({rows,result}) {
    const list=$('scores');
    list.replaceChildren();
    const rank=rows.findIndex(row=>row.mine);
    for (const [i,row] of rows.entries()) {
      const line=document.createElement('div');
      line.className='row'+(row.mine?' mine':'');
      const portrait=document.createElement('canvas');
      portrait.width=86;portrait.height=60;
      drawHero(row.hero,portrait.getContext('2d'),48,56,52,.2);
      const name=document.createElement('span');
      name.append(portrait,setText('span',row.name));
      line.append(setText('span',i+1),name,setText('span',row.stars),setText('strong',row.meters+'m'));
      list.append(line);
    }
    if (!rows.length) {
      const empty=document.createElement('div');
      empty.id='empty';
      const trophy=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const use=document.createElementNS(trophy.namespaceURI,'use');
      use.setAttribute('href','#trophy');
      trophy.append(use);
      empty.append(trophy,setText('strong','Claim the first spot!'));
      list.append(empty);
    }
    $('table').scrollTop=0;
    if (result==='posted' && rank>3) list.querySelector('.mine').scrollIntoView({block:'nearest'});
    const canPost=candidate?.run && better(candidate.run,rows[rank]) &&
      (rows.length<50 || rank!==-1 || better(candidate.run,rows.at(-1)));
    form.hidden=!canPost;
    if (canPost) $('post').textContent='Post '+candidate.run.meters+'m';
    remove.hidden=rank===-1;
    remove.textContent='Remove my score';
    confirmDelete=false;
    if (result==='removed') notice.textContent='Your score was removed.';
    else if (rank>=0) notice.textContent=(result==='posted'?'Posted! ':'')+'You rank #'+(rank+1)+' with '+rows[rank].meters+'m.';
    else if (canPost) notice.textContent='Share your best completed climb.';
    else if (rows.length===50) notice.textContent='Beat '+rows.at(-1).meters+'m to reach the top 50.';
    else notice.textContent='Finish a run from Sky Meadow to post a score.';
  }
  async function request(method='GET') {
    if (busy) return;
    busy=true;
    controls.forEach(el=>el.disabled=true);
    notice.textContent=method==='GET'?'Loading scores…':method==='DELETE'?'Removing score…':'Verifying climb…';
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    const body=method==='POST' ? {...candidate,name:nickname.value.trim()} : null;
    try {
      const response=await fetch('/api/leaderboard',{
        method,headers:{'X-Skyhop-Player':player,...(body?{'Content-Type':'application/json'}:{})},
        body:body?JSON.stringify(body):undefined,cache:'no-store',signal:controller.signal
      });
      const data=await response.json();
      if (!response.ok) {
        notice.textContent=data.error || 'Can’t load scores. Please refresh.';
        return;
      }
      if (body) store('name',body.name);
      fillBoard(data);
    } catch {
      notice.textContent='Can’t reach the leaderboard. Tap Refresh to retry.';
    } finally {
      clearTimeout(timeout);
      busy=false;
      controls.forEach(el=>el.disabled=false);
    }
  }
  function open() {
    if (busy) return;
    form.hidden=remove.hidden=true;
    $('scores').replaceChildren();
    request();
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (!candidate || form.hidden) return;
    if (!/^[a-zA-Z0-9_][a-zA-Z0-9_ ]{0,11}$/.test(nickname.value.trim())) {
      notice.textContent='Use 1–12 letters, numbers, spaces or underscores.';
      nickname.focus();
      return;
    }
    request('POST');
  });
  remove.onclick=()=>{
    if (confirmDelete) request('DELETE');
    else {
      confirmDelete=true;
      remove.textContent='Confirm removal';
      notice.textContent='Remove your public score? Your local best will stay.';
    }
  };
  $('refresh').onclick=()=>request();
  window.scoreboard={begin,resize,tick,finish,open};
})();
