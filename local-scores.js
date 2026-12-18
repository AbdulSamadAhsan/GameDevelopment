// Standalone build. Only completed climbs from Sky Meadow count.
(() => {
  const $ = id => document.getElementById(id);
  const key = 'skyhop.localScores1';
  const heroes = {bunny:'Clover', fox:'Finn', penguin:'Pip', dragon:'Nova'};
  const valid = row => row && typeof row.hero==='string' && Object.hasOwn(heroes,row.hero) &&
    Number.isSafeInteger(row.meters) && row.meters>=0 && Number.isSafeInteger(row.stars) && row.stars>=0;
  const best = rows => rows.sort((a,b)=>b.meters-a.meters || b.stars-a.stars).slice(0,10);
  let rows = [], memoryOnly = false, active = null;

  function load() {
    if (memoryOnly) return;
    let data;
    try { data = localStorage.getItem(key); }
    catch { memoryOnly = true; return; }
    let saved;
    try { saved = JSON.parse(data); }
    catch { saved = []; }
    rows = Array.isArray(saved) ? best(saved.filter(valid).map(({hero,meters,stars})=>({hero,meters,stars}))) : [];
  }

  function begin(run,practice=false) {
    active = practice || run.startY ? null : run;
  }
  function finish(run,hero) {
    if (!active || run!==active) return;
    active = null;
    const score = {hero,meters:run.meters,stars:run.count};
    if (!valid(score)) return;
    load();
    rows = best([score,...rows]);
    if (memoryOnly) return;
    try { localStorage.setItem(key,JSON.stringify(rows)); }
    catch { memoryOnly = true; }
  }

  function text(tag,value) {
    const node = document.createElement(tag);
    node.textContent = String(value);
    return node;
  }
  function open() {
    load();
    const list = $('scores');
    list.replaceChildren();
    for (const [i,row] of rows.entries()) {
      const line = document.createElement('div');
      line.className = i===0 ? 'row mine' : 'row';
      const portrait = document.createElement('canvas');
      portrait.width = 86;
      portrait.height = 60;
      drawHero(row.hero,portrait.getContext('2d'),48,56,52,.2);
      const hero = document.createElement('span');
      hero.append(portrait,text('span',heroes[row.hero]));
      line.append(text('span',i+1),hero,text('span',row.stars),text('strong',row.meters+'m'));
      list.append(line);
    }
    if (!rows.length) {
      const empty = document.createElement('div');
      empty.id = 'empty';
      const trophy = document.createElementNS('http://www.w3.org/2000/svg','svg');
      const use = document.createElementNS('http://www.w3.org/2000/svg','use');
      use.setAttribute('href','#trophy');
      trophy.append(use);
      empty.append(trophy,text('strong','No completed climbs yet'));
      list.append(empty);
    }
    $('table').scrollTop = 0;
    $('boardNotice').textContent = memoryOnly ? 'New scores last until you leave this page.' :
      rows.length ? 'Saved in this browser. Stars break ties.' : 'Finish a climb from Sky Meadow to save a score.';
  }
  for (const id of ['postScore','remove']) {
    const control = $(id);
    if (control) control.hidden = true;
  }
  $('refresh').onclick = open;
  window.scoreboard = {begin,tick(){},resize(){},finish,open};
})();
