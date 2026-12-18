(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const game = $('game');
  const canvas = $('scene');
  const ctx = canvas.getContext('2d');
  const sound = window.audioFX;
  const island = new Image();
  const star = new Image();
  const heartArt=Array.from($('heart').querySelectorAll('path'),p=>new Path2D(p.getAttribute('d')));
  const heartColors=['#29163e','#bd1647','#ff3556','#ffe7d9'];
  island.src = 'island.webp';
  star.src = 'star.svg';

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const keys = new Set();
  const mobileUI=matchMedia('(pointer: coarse), (max-width: 600px), (any-pointer: coarse) and (max-width: 1024px)');
  const touch=new TouchControls(game,()=>field);
  let field, compact=false, assisted=load('steering')!=='hold';
  const savedPace=Number(load('pace'));
  let pace=[60,75,100].includes(savedPace)?savedPace:null;
  let lastCharge;
  const panels = { guide: $('guide'), paused:$('pausePanel'), over:$('endPanel'), victory:$('victoryPanel'),
    levels:$('levelPanel'), characters:$('heroPanel'), board:$('boardPanel') };
  const heroes = [
    {name:'Clover',id:'bunny'}, {name:'Finn',id:'fox'},
    {name:'Pip',id:'penguin'}, {name:'Nova',id:'dragon'}
  ];
  let bossOnly=false, wantPower=false, lastPower=-10, lastStage=-1;
  let view = 'menu', run = null, effects = [], time = 0;
  let w, h, scale, ratio, unit, logo, frameTime, remaining = 0, toastTime = 0;
  let lastMeters, lastStars, lastZone, lastHearts, feedback, lastHit;
  let best = Number(load('height')) || 0;
  let hero = heroes.findIndex((p,i)=>p.id===load('hero') && best>=Climb.levels[i].start);
  if (hero<0) hero=0;
  let startZone=0, personalAtStart=0, guideRow=0;
  let audioOn = load('sound') !== 'off';
  const step = 1/120;

  function load(key) {
    try { return localStorage.getItem('skyhop.'+key); } catch { return null; }
  }
  function save(key,value) {
    try { localStorage.setItem('skyhop.'+key,String(value)); } catch { /* Private session. */ }
  }
  function showBest() {
    document.querySelectorAll('.record').forEach(node => node.textContent = best+'m');
  }
  function portrait(canvas,id,size) {
    const c=canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    drawHero(id,c,canvas.width*.54,canvas.height*.5+size*.5,size,.25);
  }
  function showHero() {
    portrait($('sample'),heroes[hero].id,56);
    $('powerGuide').textContent=Climb.powers[heroes[hero].id].name;
    const preview=heroes[hero===0?1:hero].id;
    portrait($('menuHero'),preview,60);
  }
  function picker(mode,duel=false) {
    const crew=mode==='characters', list=crew?$('crew'):$('maps');
    const level=Climb.levelAt(best);
    if (!crew) {
      $('climbs').setAttribute('aria-pressed',!duel);
      $('duels').setAttribute('aria-pressed',duel);
      $('mapHint').textContent=duel?'Face a boss right away. Practice won’t change your records or unlocks.':
        'Beat each boss to unlock the next level. Only climbs from Sky Meadow count toward records.';
    }
    $('unlocked').textContent=(level+1)+' of 4 unlocked';
    $('heroHint').textContent=level===3?'All friends unlocked! Pick your favorite.':
      'Climb to '+Climb.levels[level+1].start+'m to unlock '+heroes[level+1].name+'.';
    list.replaceChildren();
    Climb.levels.forEach(({name,start:meters},i)=>{
      const locked=i>level;
      const button=document.createElement('button');
      button.type='button';
      button.className='pick choice'+i;
      button.disabled=locked;
      if (crew) {
        button.setAttribute('aria-pressed',i===hero);
        const canvas=document.createElement('canvas');
        canvas.width=164;
        canvas.height=116;
        portrait(canvas,heroes[i].id,104);
        button.append(canvas);
      }
      const label=document.createElement('strong');
      label.textContent=crew?heroes[i].name:(i+1)+'. '+name;
      const status=document.createElement('span');
      if (locked) {
        status.innerHTML='<svg aria-hidden="true"><use href="#padlock"/></svg> '+meters+'m';
      } else if (crew) status.textContent=i===hero?'Selected':'Choose';
      else status.textContent=duel?'Fight':i?'Practice · '+meters+'m':'Play · 0m';
      if (!crew) {
        const foe=document.createElement('canvas');
        foe.width=112;
        foe.height=66;
        foe.className='foe';
        foe.setAttribute('aria-hidden','true');
        drawBoss(foe.getContext('2d'),i,56,33,64,.2,i%2?-1:1);
        const hint=document.createElement('span');
        if (duel) {
          label.textContent=Climb.levels[i].boss;
          hint.textContent=['Thorns','Lightning','Falling ice','Solar flares'][i];
        } else hint.textContent=Climb.levels[i].boss+' · '+Climb.levels[i].end+'m';
        button.append(foe,label,hint,status);
      } else {
        const power=Climb.powers[heroes[i].id];
        const title=document.createElement('span'), hint=document.createElement('small');
        title.textContent=power.name;
        hint.textContent=power.hint;
        button.append(label,title,hint,status);
      }
      button.onclick=()=>{
        if (locked) return;
        if (crew) {
          hero=i;
          save('hero',heroes[i].id);
          showHero();
          sound.play('star');
          closePanel();
        } else start(i,duel);
      };
      list.append(button);
    });
    sound.play('click');
    setView(mode);
  }
  function openBoard() {
    sound.play('click');
    setView('board');
    scoreboard.open();
  }
  function closePanel() {
    if (run && (view==='board' || view==='characters')) setView('over');
    else if (view==='victory') finish(true);
    else if (view==='paused') resume();
    else home();
  }
  function updateSound() {
    sound.setEnabled(audioOn);
    $('sound').setAttribute('aria-pressed',audioOn);
    $('sound').title = audioOn ? 'Mute (M)' : 'Unmute (M)';
  }
  function toggleSound() {
    audioOn = !audioOn;
    updateSound();
    save('sound',audioOn ? 'on':'off');
    sound.play('click');
  }

  function refreshPreferences() {
    const current=pace??(mobileUI.matches?75:100);
    for(const button of $('pace').children) button.setAttribute('aria-pressed',Number(button.dataset.pace)===current);
    for(const button of $('steering').children) button.setAttribute('aria-pressed',button.dataset.steer===(assisted?'aim':'hold'));
    $('touchTip').textContent=assisted?'Auto-jump · Tap an island to steer':'Auto-jump · Hold either side to steer';
    $('touchGuide').textContent=assisted?'Jump automatically. Tap an island or drag to steer. Change speed in Pause.':'Jump automatically. Hold either side to steer. Change speed in Pause.';
  }
  for (const button of $('pace').children) button.onclick=()=>{
    pace=Number(button.dataset.pace);
    save('pace',pace);
    refreshPreferences();
    sound.play('click');
  };
  for (const button of $('steering').children) button.onclick=()=>{
    assisted=button.dataset.steer==='aim';
    save('steering',button.dataset.steer);
    refreshPreferences();
    sound.play('click');
  };
  function resize() {
    const width=game.clientWidth,height=game.clientHeight;
    if (!width || !height) return;
    const density=Math.min(mobileUI.matches?1.5:2,window.devicePixelRatio||1);
    if (w===width && h===height && ratio===density) return;
    const rotated=w && (w>h)!==(width>height);
    w=width;
    h=height;
    ratio=density;
    compact=mobileUI.matches && w>h && h<=540;
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    scale=Math.min(w/420,h/700);
    unit=Math.min(w/470,h/820,1.56);
    if (!$('menu').hidden) logo=$('wordmark').getBoundingClientRect();
    if (run && (view==='play' || view==='paused')) {
      const dims=dimensions();
      run.resize(...dims);
      scoreboard.resize(...dims);
      if(rotated && (mobileUI.matches || navigator.maxTouchPoints>0)) pause();
    }
    draw();
  }
  function dimensions() {
    return [Math.min(4096,Math.round(w/scale)),Math.min(2048,Math.round(h/scale))];
  }
  new ResizeObserver(resize).observe(game);
  addEventListener('resize',resize);
  mobileUI.addEventListener('change',()=>{refreshPreferences();resize();});
  function setView(next) {
    view = next;
    game.dataset.view = next;
    const menu = !run;
    $('menu').hidden = !menu;
    $('instructions').hidden = !menu;
    document.querySelector('.best').hidden=!menu;
    $('score').hidden = menu;
    $('levelHud').hidden=menu;
    $('ability').hidden=next!=='play';
    $('bossHud').hidden=next!=='play'||!run.boss;
    game.classList.toggle('fighting',!!run?.boss);
    sound.battle(!!run?.boss);
    $('pause').hidden = document.querySelector('.touch').hidden = next!=='play';
    $('hint').hidden = next!=='play' || !!run.boss || run?.high>150 || run?.time>6;
    $('message').hidden = next!=='play';
    for (const panel of Object.values(panels)) if (panel.open) panel.close();
    if (panels[next]) panels[next].showModal();
    else if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    clearInput();
    remaining = 0;
    frameTime = performance.now();
    sound.music(next==='play');
    if (menu) {
      game.dataset.zone = 0;
      logo = $('wordmark').getBoundingClientRect();
    }
    draw();
  }
  function start(zone=0,duel=false) {
    bossOnly=duel;
    lastStage=-1;
    lastPower=-10;
    startZone=zone;
    personalAtStart=best;
    guideRow=!zone && !duel && best<Climb.levels[0].end ? 1 : 0;
    run = new Climb(...dimensions(),event,undefined,Climb.levels[zone].start,heroes[hero].id);
    scoreboard.begin(run,duel);
    $('powerName').textContent=run.power.name;
    $('power').title=run.power.hint+' (Space) · '+run.power.cooldown+'s recharge';
    $('power').dataset.hero=run.hero;
    effects = [];
    lastStars = lastMeters = lastZone = lastHearts = -1;
    feedback=null;
    lastHit=-10;
    toastTime = 0;
    $('message').textContent = '';
    if (duel) run.enterBoss();
    syncScore();
    setView('play');
    sound.play('start');
  }
  function home() {
    if (run && !startZone && !bossOnly && run.meters>best) {
      best = run.meters;
      save('height',best);
      showBest();
    }
    run = null;
    setView('menu');
    sound.play('click');
  }
  function pause() {
    if (view!=='play') return;
    $('current').textContent = run.meters+'m';
    setView('paused');
    sound.play('pause');
  }
  function resume() {
    if (view!=='paused') return;
    setView('play');
    sound.play('click');
  }
  function victory() {
    $('summitHeight').textContent=run.meters+'m';
    $('summitStars').textContent=run.count;
    const lineup=$('bossLineup');
    if (!lineup.childElementCount) {
      for (let i=0;i<4;i++) {
        const sprite=document.createElement('canvas');
        sprite.width=112;
        sprite.height=70;
        drawBoss(sprite.getContext('2d'),i,56,35,63,.2,i<2?1:-1);
        lineup.append(sprite);
      }
    }
    setView('victory');
    sound.play('record');
  }
  function finish(won=false) {
    scoreboard.finish(run,heroes[hero].id);
    const record = !startZone && !bossOnly && run.meters>best;
    if (record) {
      best = run.meters;
      save('height',best);
      showBest();
    }
    $('newBest').hidden = !record;
    $('viewBoard').hidden=!!startZone || bossOnly;
    const newlyUnlocked=Climb.levelAt(best)>Climb.levelAt(personalAtStart);
    $('earned').hidden=!newlyUnlocked;
    if(newlyUnlocked) $('earned').textContent=heroes[Climb.levelAt(best)].name+' unlocked!  Choose →';
    $('final').textContent = run.meters+'m';
    $('collected').textContent = run.count;
    $('stomps').textContent = run.stomps;
    $('clears').textContent=run.clears;
    $('over').textContent = won ? 'Summit cleared!' : bossOnly && run.clears ? 'Boss cleared!' : run.hearts ? 'Game over' : 'Out of hearts!';
    setView('over');
    sound.play(won?'click':record || (bossOnly && run.clears)?'record':'fall');
  }
  function toast(text,sec) {
    toastTime = run.time+sec;
    $('message').textContent = text;
  }
  function syncScore() {
    if (lastStage!==run.stage) {
      if (lastStage>=0) {
        $('bossHud').hidden=true;
        game.classList.remove('fighting');
        sound.battle(false);
        if (!bossOnly && run.stage===4) toast('Solaris defeated! Endless climb unlocked',2.8);
      }
      lastStage=run.stage;
    }
    if (run.boss) {
      const boss=run.boss;
      if (boss.hp) {
        const tip=boss.heart && run.hearts<3 ? 'Grab the red heart to heal!' : 'Bounce on the crown! Dodge the red lanes.';
        if ($('battleTip').textContent!==tip) $('battleTip').textContent=tip;
      }
      const label=boss.hp+' / '+Climb.levels[run.stage].hp;
      if ($('bossHp').textContent!==label) {
        $('bossHp').textContent=label;
        Array.from($('bossTrack').children).forEach((el,i)=>el.classList.toggle('empty',i>=boss.hp));
      }
    }
    const remain=Math.max(0,run.readyAt-run.time);
    const busy=remain>0 || !!run.boost || run.boss?.hp===0;
    const power=$('power');
    const charge=Math.round(100*(1-remain/run.power.cooldown));
    if(charge!==lastCharge) {
      power.style.setProperty('--charge',charge+'%');
      lastCharge=charge;
    }
    const timer=run.boost?'Boost':remain>0?Math.ceil(remain)+'s':'';
    if ($('cooldown').textContent!==timer) $('cooldown').textContent=timer;
    if (power.getAttribute('aria-disabled')!==String(busy)) {
      power.classList.toggle('recharging',busy);
      power.setAttribute('aria-disabled',busy);
    }

    if (lastHearts!==run.hearts) {
      const bar=$('hearts');
      bar.setAttribute('aria-label',run.hearts+' of 3 hearts');
      Array.from(bar.children).forEach((heart,i)=>{
        heart.classList.toggle('lost',i>=run.hearts);
        heart.classList.toggle('restored',i===lastHearts && lastHearts<run.hearts);
      });
      lastHearts=run.hearts;
    }
    if (lastMeters !== run.meters) {
      $('height').textContent = run.meters+'m';
      lastMeters = run.meters;
      const zone = bossOnly?startZone:Climb.levelAt(run.meters);
      const level=Climb.levels[zone];
      const fraction=Math.min(1,(run.meters-level.start)/(level.end-level.start));
      $('progress').style.width=fraction*100+'%';
      if (zone!==lastZone) {
        game.dataset.zone = zone;
        const prefix=startZone || bossOnly?'Practice':'Lv. '+(zone+1);
        const label=prefix+' · '+level.name;
        const title=document.createElement('span');
        title.textContent=' · '+level.name;
        $('levelName').replaceChildren(prefix,title);
        document.querySelectorAll('.statusLevel').forEach(el=>el.textContent=label);
        if (lastZone!==-1) {
          const reward=!startZone && !bossOnly && personalAtStart<level.start;
          toast(level.name+(reward?' · '+heroes[zone].name+' unlocked!':''),2);
          sound.play('record');
        }
        lastZone = zone;
      }
    }
    if (view==='play' && !bossOnly && run.stage===4 && $('levelName').textContent!=='Endless · Starfall') {
      $('levelName').textContent='Endless · Starfall';
      document.querySelectorAll('.statusLevel').forEach(el=>el.textContent='Endless · Starfall');
    }
    if (lastStars!==run.stars) {
      lastStars = run.stars;
      const bar = $('stars');
      bar.setAttribute('aria-label',run.stars+' of 5 stars');
      Array.from(bar.children).forEach((img,i) => img.classList.toggle('filled',i<run.stars));
    }
    if (toastTime && run.time>=toastTime) {
      toastTime = 0;
      $('message').textContent = '';
    }
    if (!$('hint').hidden && (run.high>150 || run.time>6)) $('hint').hidden = true;
  }

  // Draw at CSS pixel coordinates on the title screen and world coordinates in play.
  function imageReady(image) { return image.complete && image.naturalWidth>0; }
  function sparkle(x,y,size,color,phase,outline) {
    const s = size*(.85+.15*Math.sin(phase));
    if (s<1) return;
    const a = Math.round(x), b = Math.round(y);
    const d = Math.max(1,Math.round(s/10));
    function cross(c,l) {
      ctx.fillStyle = c;
      ctx.fillRect(a-d-l,b-5*d-l,2*(d+l),10*d+2*l);
      ctx.fillRect(a-4*d-l,b-d-l,8*d+2*l,2*(d+l));
      ctx.fillRect(a-2*d-l,b-2*d-l,4*d+2*l,4*d+2*l);
    }
    if (outline) cross('#dd782e',d);
    cross(color,0);
    if (outline) {
      ctx.fillStyle='#fffcd7';
      ctx.fillRect(a-d,b-2*d,2*d,3*d);
    }
  }
  const flecks = Array.from({length:50},(_,i) => ({
    x:Math.random(), y:Math.random(), rate:Math.random()*.012+.003, size:i%7 ? 2+Math.random()*2 : 10
  }));
  function atmosphere(t) {
    const rise = run ? run.camera.y*.12*scale : 0;
    const count=mobileUI.matches?24:flecks.length;
    for (let i=0;i<count;i++) {
      const p=flecks[i];
      const snow=run && lastZone===2;
      const x = (p.x*w+Math.sin(t*p.rate*20+p.y*12)*(snow?42:10)+w)%w;
      const y = ((p.y + t*p.rate*(snow?7:-1))*h+rise + 9999*h)%h;
      ctx.globalAlpha = .5+.37*Math.sin(p.x*100+t*2.1);
      if (p.size>6) sparkle(x,y,10,'#fffee8',t,false);
      else {
        ctx.fillStyle = 'white';
        const d = Math.max(1,Math.round(unit*p.size));
        ctx.fillRect(Math.round(x),Math.round(y),d,d);
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawStar(x,y,size,t) {
    if(!imageReady(star)) return;
    const bottom = y + Math.sin(t*3)*size*.09;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(star,Math.round(x-size/2),Math.round(bottom-size/2),size,size);
    ctx.globalAlpha = .66 + .34*Math.cos(t*4);
    sparkle(x+size*.52,bottom-size*.42,size*.25,'#fffee1',t*3,false);
    sparkle(x-size*.57,bottom+size*.14,size*.25,'#fffee1',t*3+2,false);
    ctx.restore();
  }

  function drawHeart(x,y,t) {
    if (reduced.matches) t=0;
    const cy=y+Math.sin(t*3)*3;
    const size=1.9+Math.sin(t*5)*.08;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(cy));
    ctx.scale(size,size);
    ctx.translate(-9,-8);
    ctx.strokeStyle='#fff9d7';
    ctx.lineWidth=1.8;
    ctx.stroke(heartArt[0]);
    heartArt.forEach((path,i)=>{
      ctx.fillStyle=heartColors[i];
      ctx.fill(path);
    });
    ctx.fillStyle='#fff';
    ctx.fillRect(8,5,2,6);
    ctx.fillRect(6,7,6,2);
    ctx.restore();
    sparkle(x+15,cy-16,11,'#fff79c',t*4,true);
    sparkle(x-16,cy+10,10,'#fff',t*4+2,false);
  }

  // Cache a smaller, high-contrast copy of the platform for the moving playfield.
  const tiles = {};
  function tile(type) {
    if (!tiles[type]) {
      const c = document.createElement('canvas');
      c.width=256; c.height=144;
      const layer = c.getContext('2d');
      if(type==='crumble') layer.filter = 'grayscale(0.8) sepia(0.6) brightness(0.85)';
      if(type==='moving') layer.filter = 'hue-rotate(66deg)';
      if(type==='ice') layer.filter = 'hue-rotate(115deg) brightness(1.28) saturate(.8)';
      layer.imageSmoothingQuality='high';
      layer.drawImage(island,0,0,256,144);
      tiles[type]=c;
    }
    return tiles[type];
  }
  function platform(x,y,width,type='grass',age=-1,hero=false) {
    const height = width*(hero ? .57 : .51);
    const left = x-width/2;
    if (imageReady(island)) {
      ctx.drawImage(hero ? island : tile(type),left,y-height*.39,width,height);
    } else {
      ctx.fillStyle = '#663d62'; ctx.fillRect(left+5,y,width-10,width*.14);
      ctx.fillStyle = '#89dc2b'; ctx.fillRect(left,y-3,width,8);
    }
    if(type==='spring') {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,age>0 && age<.12 ? .58 : 1);
      ctx.fillStyle='#19254b'; ctx.fillRect(-13,-17,26,18);
      ctx.fillStyle='#7587cc'; ctx.fillRect(-10,-15,20,15);
      ctx.fillStyle='#e3f8ff';
      ctx.fillRect(-10,-11,20,3); ctx.fillRect(-10,-5,20,3);
      ctx.fillStyle='#19254b'; ctx.fillRect(-19,-22,38,12);
      ctx.fillStyle='#ef3852'; ctx.fillRect(-16,-20,32,8);
      ctx.fillStyle='#ffaf88'; ctx.fillRect(-14,-20,26,3);
      ctx.restore();
    } else if (type==='moving') {
      for(const direction of [-1,1]) {
        ctx.save(); ctx.translate(x,y+9); ctx.scale(direction,1);
        ctx.fillStyle='#172451'; ctx.fillRect(5,-3,10,6);ctx.fillRect(9,-6,4,12);ctx.fillRect(15,-1,2,2);
        ctx.fillStyle='#fff'; ctx.fillRect(5,-1,9,3);ctx.fillRect(10,-4,2,8);
        ctx.restore();
      }
    } else if(type==='ice') {
      ctx.fillStyle='#3981be';
      ctx.fillRect(left+2,y-4,width-4,13);
      ctx.fillStyle='#73e9ff';
      ctx.fillRect(left+3,y-4,width-6,10);
      ctx.fillStyle='#f3ffff';
      ctx.fillRect(left+4,y-4,width-8,3);
      for(const offset of [-.28,-.18,.15,.33]) {
        const icicle=x+width*offset;
        ctx.fillStyle='#b5f8ff';
        ctx.fillRect(icicle,y-2,5,13);
        ctx.fillRect(icicle+1,y+10,3,5);
      }
    } else if (type==='crumble') {
      ctx.fillStyle='#392438';
      for (const offset of [-.25,.08,.3]) {
        let start= x+offset*width;
        for (let j=0;j<6;j++) ctx.fillRect(start+(j%3)*2,y-2+j*3,4,3);
      }
    }
  }

  function titleScene(t) {
    const cx = w/2;
    const mobile = w/h<.91;
    const top = h*(h<540 && w>h ? .49 : mobile ? .505 : .503) + Math.sin(t*2)*3*unit;
    const base = Math.min(296*unit,w*.59);
    const pos = mobile ? .129:.181;
    const small = mobile ? Math.min(w*.20,h*.105) : Math.min(w*.155,136*unit);
    const outer = [
      [pos*w, h*(mobile ? .585 : .475), 1.02],
      [w*(1-pos), h*(mobile ? .422 : .418), .85]
    ];
    for (let i=0;i<2;i++) {
      const [x,y,k] = outer[i];
      const dy = y + Math.sin(t*1.3+i*5)*6*unit;
      const size = small*k;
      platform(x,dy,size);
      const floatX=x+Math.sin(t*1.7+i)*size*.096;
      drawBoss(ctx,i?3:0,mobile?x:floatX,dy-size*(mobile ? .51 : .55),size*(mobile ? .68 : .83),t+i,i?-1:1);
      if (!mobile && w/h>1.2) {
        drawStar(x+(i?-1:1)*size*.84,dy-size*.22,size*.23,t+i);
      }
    }
    if (logo) {
      const l=logo.left,r=logo.right,y=logo.top;
      const u=logo.width/720;
      const shine = [
        [l+80*u,y-3*u,25], [l+53*u,y+10*u,10],
        [r-32*u,y+124*u,23], [r-13*u,y+107*u,12],
        [r-122*u,y-11*u,16], [l+153*u,y+172*u,15]
      ];
      shine.forEach(([x,y,size],i)=>sparkle(x,y,size*u,'#ffe332',t*3+i,true));
    }
    platform(cx,top,base,'grass',-1,true);
    ctx.fillStyle='#3b740dc9';
    ctx.fillRect(cx-base*.132,top-1,base*.27,base*.018);
    ctx.fillRect(cx-base*.098,top+base*.018-1,base*.2,base*.009);
    drawHero(heroes[hero].id,ctx,cx,top+2*unit,unit*119,t);
  }

  function burst(x,y,colors,amount,spread) {
    if (reduced.matches) return;
    if (mobileUI.matches) amount=Math.ceil(amount*.6);
    for(let i=0;i<amount;i++) {
      effects.push({x,y, dx:(Math.random()-.5)*spread, dy:Math.random()*spread*.62,
        life: .27+Math.random()*.24, start:run.time, size:2+Math.random()*5, color:colors[i%colors.length]});
    }
  }
  function event(name,p) {
    if (name==='fall') return finish();
    if (guideRow && p?.row>=guideRow) {
      if (guideRow===1 && p.row===1) {
        $('hint').hidden=true;
        toast('Bounce on critters for stars!',1.8);
      }
      guideRow=p.row>=3 ? 0 : p.row+1;
    }
    const b = run.pos;
    if (name==='boss') {
      guideRow=0;
      effects=[];
      feedback=null;
      lastPower=-10;
      toastTime=0;
      $('message').textContent='';
      $('bossHud').hidden=false;
      $('hint').hidden=true;
      game.classList.add('fighting');
      const level=Climb.levels[run.stage];
      $('bossName').textContent=level.boss;
      $('bossHp').textContent='';
      $('bossTrack').replaceChildren(...Array.from({length:level.hp},()=>document.createElement('i')));
      $('battleTip').textContent='Bounce on the crown! Dodge the red lanes.';
      sound.battle(true);
    }
    sound.play(name);
    if (name==='bossHit' || name==='bossClear') {
      const boss=run.boss;
      burst(boss.x,boss.floor+boss.y+38,['#ffe12f','#fffde2','#ffa328'],24,285);
      if (name==='bossClear') {
        burst(boss.x,boss.floor+boss.y,['#8af3ff','#fff','#ff4383','#ffcd21'],65,540);
        $('battleTip').textContent=Climb.levels[run.stage].boss+' defeated!';
      }
      return;
    }
    if (name==='boss' || name==='danger') return;
    if (name==='power') {
      lastPower=run.time;
      burst(b.x,b.y+18,['#fff','#75faff','#ffe534'],18,230);
      return;
    }
    if (name==='hit' || name==='stomp' || name==='heal') {
      const hit=name==='hit', heal=name==='heal';
      const color=hit?'#ff868e':heal?'#98ffd3':'#ffe749';
      feedback={text:hit?'−1 HEART':heal?'+1 HEART':'+1 STAR',color,
        start:run.time,x:b.x,y:b.y+32};
      if (hit) lastHit=run.time;
      burst(b.x,b.y+(hit?20:0),[color,'#fff5dc',hit?'#fe415e':'#ffd240'],18,235);
    } else if (name==='star' || name==='boost') {
      burst(b.x,b.y+28,['#fffef0','#ffc51d','#fff67b'],15,230);
      if(name==='boost') toast('Star boost!',.95);
    } else if (name==='break') {
      burst(p.x,p.y,['#915964','#4c3254','#d88b65'],23,270);
    } else {
      burst(b.x,b.y+3,['#ddff8f','#fffefb','#aff665'],8,145);
    }
  }
  function drawWarning(x,y) {
    ctx.fillStyle='#291639';
    ctx.fillRect(x-5,y-11,10,14);
    ctx.fillRect(x-5,y+3,10,9);
    ctx.fillStyle='#ffdf35';
    ctx.fillRect(x-2,y-8,4,10);
    ctx.fillRect(x-2,y+5,4,4);
  }
  function shield(x,y,t) {
    ctx.save();
    const radius=35+(reduced.matches?0:Math.sin(t*11)*1.6);
    ctx.beginPath();
    ctx.arc(x,y,radius,0,2*Math.PI);
    ctx.fillStyle='#72eeff47';
    ctx.fill();
    ctx.strokeStyle='#2966bc';
    ctx.lineWidth=5;
    ctx.stroke();
    ctx.lineWidth=2.5;
    ctx.strokeStyle='#c3ffff';
    ctx.stroke();
    sparkle(x-22,y-24,12,'white',t*6,false);
    ctx.restore();
  }
  function runScene() {
    const boss=run.boss;
    // Widen the view for a high double hop to keep the hero below the HUD.
    const peak=boss?Math.max(0,run.pos.y-boss.floor-225):0;
    const arenaHeight=reduced.matches?790:580+peak*1.85;
    // In short landscape windows, enlarge the useful part of the field and
    // follow the hero horizontally. The simulation and replay dimensions stay fixed.
    const zoom=boss?Math.min(w/438,h/arenaHeight,2.65):compact?h/515:scale;
    const vw=w/zoom, vh=h/zoom;
    const edge=Math.max(0,(run.arena-vw)/2);
    const cam=compact?Math.max(-edge,Math.min(edge,run.pos.x)):run.camera.x;
    const sx=vw/2-(boss?0:cam);
    const crop=compact?(run.height-vh)*.7:0;
    const floor=boss?vh*.715+boss.floor:run.height+run.camera.y-crop;
    const screenY=y=>floor-y;
    field={zoom,center:sx*zoom,floor:floor*zoom};
    ctx.scale(zoom,zoom);
    const t = run.time;
    if (boss) drawArena(ctx,run,vw,vh,platform,drawWarning,reduced.matches,drawHeart);
    for (const p of boss?[]:run.platforms) {
      const y=screenY(p.y), x=p.x+sx;
      if (p.broken || y < -55 || y>run.height+80 || x<-100 || x>run.width+100) continue;
      const age=t-p.landed;
      const dy=age<.18?Math.sin(age/.18*Math.PI)*5:0;
      platform(x,y+dy,p.width,p.type,age);
      if (p.star) drawStar(x,y-41,30,t+p.row);
      if (p.heart) drawHeart(x+p.heartOffset,y-41,t+p.row);
      if (guideRow && p.row===guideRow && !p.side && view==='play' && !touch.aim) {
        const tip=x+(p.x<0?-36:36);
        const bottom=y-10-(reduced.matches?0:4+4*Math.sin(t*7));
        // Keep the marker to one side of the collectible.
        ctx.fillStyle='#18204b';
        ctx.fillRect(tip-8,bottom-33,16,13);
        for (let i=0;i<5;i++) ctx.fillRect(tip-18+i*4,bottom-23+i*4,36-i*8,7);
        ctx.fillStyle='#ffdf33';
        ctx.fillRect(tip-4,bottom-29,8,12);
        for (let i=0;i<3;i++) ctx.fillRect(tip-12+i*4,bottom-19+i*4,24-i*8,4);
      }
      if (touch.aim?.platform===p && view==='play') {
        // Pixel brackets keep the selected landing visible around a fingertip.
        for (const side of [-1,1]) {
          ctx.fillStyle='#14204a';
          const edge=x+side*(p.width/2+4);
          ctx.fillRect(edge-4,y-6,8,17);
          ctx.fillRect(edge+4*side,y-6,-17*side,8);
          ctx.fillStyle='#fff76c';
          ctx.fillRect(edge-2,y-4,4,13);
          ctx.fillRect(edge+2*side,y-4,-13*side,4);
        }
      }
    }
    const b = run.pos;
    const x = b.x+sx, y=screenY(b.y);
    const guarded=run.boost || t<run.shieldUntil || t<run.freezeUntil;
    for (const foe of boss?[]:run.hurdles) {
      if (foe.gone) continue;
      const fx=sx+foe.x, fy=screenY(foe.y);
      if (fy<-42 || fy>run.height+46 || fx<-50 || fx>run.width+50) continue;
      drawHurdle(ctx,foe.kind,fx,fy,42,reduced.matches?0:run.enemyTime,foe.facing);
      if(t<run.freezeUntil) frostRing(ctx,fx,fy,28);
      // Signal the upcoming danger while there's still room to steer away.
      if (!guarded && y-fy>42 && y-fy<190 && Math.abs(x-fx)<125) drawWarning(fx,fy-35);
    }
    if (touch.aim && !touch.aim.platform && view==='play') {
      const wall=boss?183:run.arena/2-12;
      const goal=sx+Math.max(-wall,Math.min(wall,touch.aim.x));
      if (Math.abs(x-goal)>22) {
        const dy=y-22;
        ctx.fillStyle='#15285d';
        ctx.fillRect(goal-7,dy-4,14,8); ctx.fillRect(goal-4,dy-7,8,14);
        ctx.fillStyle='#fff891';
        ctx.fillRect(goal-5,dy-2,10,4); ctx.fillRect(goal-2,dy-5,4,10);
      }
    }
    if (run.boost && !reduced.matches) {
      for (let n=0;n<9;n++) {
        ctx.globalAlpha=1-n/9;
        sparkle(x+Math.sin(n+t*14)*16,y+n*9,12,'#ffe952',t+n,false);
      }
      ctx.globalAlpha=1;
    }
    for (const e of effects) {
      const age=t-e.start;
      const px = sx+e.x+e.dx*age;
      const py = screenY(e.y+e.dy*age-270*age*age);
      ctx.globalAlpha = Math.max(0,1-age/e.life);
      ctx.fillStyle=e.color;
      ctx.fillRect(px,py,e.size,e.size);
    }
    ctx.globalAlpha=1;
    const squash = run.sinceJump<.055;
    const pose = squash ? 'squish' : b.vy>0?'jump':'fall';
    if (guarded) shield(x,y-25,t);
    if (t-lastPower<.52 && !reduced.matches) drawPower(ctx,run,x,y,t-lastPower);
    drawHero(heroes[hero].id,ctx,x,y,53,t,pose,b.face);
    if (t-lastHit<.16 && !reduced.matches) {
      ctx.fillStyle='rgba(255,45,68,'+(.18*(1-(t-lastHit)/.16))+')';
      ctx.fillRect(0,0,vw,vh);
    }
    if (feedback && t-feedback.start<.8) {
      const age=t-feedback.start;
      const sign=feedback.x+sx>vw/2?-1:1;
      const px=sx+feedback.x+sign*73;
      const py=screenY(feedback.y)-(reduced.matches?0:age*62);
      ctx.save();
      ctx.textAlign='center';
      ctx.font='bold 24px Jersey, sans-serif';
      ctx.lineJoin='round';
      ctx.globalAlpha=Math.min(1,(.8-age)*5);
      ctx.strokeStyle='#18224b'; ctx.lineWidth=6;
      ctx.strokeText(feedback.text,px,py);
      ctx.fillStyle=feedback.color;
      ctx.fillText(feedback.text,px,py);
      ctx.restore();
    }
  }
  function draw() {
    if (!w || !h) return;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    const t = run ? run.time : reduced.matches ? 0 : time;
    atmosphere(t);
    if (run) runScene();
    else titleScene(t);
  }

  function frame(now) {
    const elapsed = Math.min(.08, Math.max(0,(now - (frameTime || now))/1000));
    frameTime = now;
    if (view==='play') {
      // Pace changes real time between steps, never the physics or replay clock.
      remaining+=elapsed*(pace??(mobileUI.matches?75:100))/100;
      while (remaining>=step && view==='play') {
        remaining-=step;
        const input=axis();
        touch.paint(input);
        scoreboard.tick(input,wantPower);
        const stage=run.stage;
        run.advance(step,input,wantPower);
        wantPower=false;
        if (bossOnly && run.clears && !run.boss) finish();
        // Stop on the exact final clear so the leaderboard can verify the replay.
        else if (!startZone && stage===3 && run.stage===4) victory();
      }
      effects=effects.filter(e => run.time-e.start<e.life);
      syncScore();
      draw();
    } else if (view==='menu') {
      time+=elapsed;
      draw();
    }
    requestAnimationFrame(frame);
  }

  function axis() {
    const left=keys.has('ArrowLeft') || keys.has('KeyA');
    const right=keys.has('ArrowRight') || keys.has('KeyD');
    return left || right ? Number(right)-Number(left) : touch.axis(run);
  }
  function clearInput() {
    wantPower=false;
    keys.clear();
    touch.clear();
  }
  for (const [id,direction] of [['left',-1],['right',1]]) {
    $(id).onclick=e=>{
      if (e.detail===0 && view==='play') touch.target(run,run.pos.x+direction*86);
    };
  }
  function triggerPower() {
    if(view==='play' && run.readyAt<=run.time && !run.boost && run.boss?.hp!==0) wantPower=true;
  }
  $('power').addEventListener('pointerdown',e=>{
    e.preventDefault();
    if(e.button===0) triggerPower();
  });
  $('power').onclick=e=>{ if(!e.detail) triggerPower(); };
  game.addEventListener('pointerdown',e=>{
    if (view!=='play' || e.target.closest('header,dialog,#ability') || e.button!==0) return;
    e.preventDefault();
    $('hint').hidden=true;
    touch.press(run,e,assisted && (mobileUI.matches || e.pointerType!=='mouse'));
  });
  game.addEventListener('pointermove',e=>{ if(view==='play') touch.move(run,e); });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) {
    game.addEventListener(name,e=>touch.release(run,e,assisted));
  }
  game.addEventListener('contextmenu',e=>e.preventDefault());

  const full = $('fullscreen');
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) full.hidden=true;
  const isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  async function fullscreen() {
    if (full.hidden) return;
    try {
      if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (game.requestFullscreen || game.webkitRequestFullscreen).call(game);
    } catch { full.hidden=true; }
  }
  function syncFullscreen() {
    full.querySelector('use').setAttribute('href',isFull()?'#shrink':'#expand');
    full.title = isFull()?'Exit full screen (F)':'Full screen (F)';
    full.setAttribute('aria-label',isFull()?'Exit full screen':'Full screen');
    resize();
  }
  document.addEventListener('fullscreenchange',syncFullscreen);
  document.addEventListener('webkitfullscreenchange',syncFullscreen);
  document.addEventListener('pointerdown',()=>sound.unlock(),{capture:true});
  document.addEventListener('keydown',e=>{
    if(e.metaKey || e.ctrlKey || e.altKey) return;
    if(e.target.tagName==='INPUT' && e.code!=='Escape') return;
    if (!e.repeat) sound.unlock();
    if (e.code==='KeyM' && !e.repeat) return toggleSound();
    if (e.code==='KeyF' && !e.repeat) return fullscreen();
    if (view==='play' && e.code==='Space') {
      e.preventDefault();
      if (!e.repeat) triggerPower();
      return;
    }
    if (view==='play' && ['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)) {
      e.preventDefault();
      touch.clear();
      keys.add(e.code);
      $('hint').hidden=true;
      return;
    }
    if (e.code==='Escape') {
      e.preventDefault();
      if(e.repeat) return;
      if (view==='play') pause();
      else if (view!=='menu') closePanel();
    } else if (e.code==='KeyP' && !e.repeat) {
      if (view==='play') pause();
      else if(view==='paused') resume();
    } else if (e.code==='Space' || e.code==='Enter') {
      if (e.repeat) { e.preventDefault(); return; }
      if (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
      e.preventDefault();
      if (view==='menu' || view==='over') start(view==='over'?startZone:0,view==='over' && bossOnly);
      else if(view==='play') pause();
      else if(view==='paused') resume();
    }
  });
  document.addEventListener('keyup',e=>{ keys.delete(e.code); });
  window.addEventListener('blur',()=>{ clearInput();pause(); });
  window.addEventListener('pagehide',()=>{
    if (run && !startZone && !bossOnly && run.meters>best) save('height',run.meters);
  });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); });
  $('start').onclick = $('go').onclick = ()=>start();
  $('retry').onclick = ()=>start(startZone,bossOnly);
  $('finishRun').onclick = ()=>finish(true);
  $('continueClimb').onclick = ()=>{
    // Apply rotation during the result dialog only if the climb continues.
    const dims=dimensions();
    run.resize(...dims);
    scoreboard.resize(...dims);
    setView('play');
  };
  $('climbs').onclick = ()=>picker('levels');
  $('duels').onclick = ()=>picker('levels',true);
  $('characters').onclick = $('earned').onclick = ()=>picker('characters');
  $('levels').onclick = ()=>picker('levels');
  $('leaderboard').onclick = $('viewBoard').onclick = openBoard;
  $('sound').onclick = toggleSound;
  full.onclick = fullscreen;
  $('instructions').onclick = () => { sound.play('click');setView('guide'); };
  $('pause').onclick = pause;
  $('resume').onclick = resume;
  document.querySelectorAll('.home').forEach(button => button.onclick=home);
  document.querySelectorAll('.close').forEach(button => button.onclick=closePanel);
  for (const panel of Object.values(panels)) {
    panel.addEventListener('cancel',e=>{
      e.preventDefault();
      closePanel();
    });
  }
  showHero();
  drawHurdle($('foeSample').getContext('2d'),'puff',48,35,54,.2);
  showBest();
  refreshPreferences();
  updateSound();
  resize();
  requestAnimationFrame(frame);
})();
