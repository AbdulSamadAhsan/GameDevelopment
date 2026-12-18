// Coordinates in the arena are relative to the center of the landing island.
(() => {
  'use strict';
  function frostRing(c,x,y,r) {
    c.save();
    c.translate(x,y);
    c.beginPath();
    for (let i=0;i<8;i++) c.lineTo(r*Math.cos(Math.PI*(i+.5)/4),r*Math.sin(Math.PI*(i+.5)/4));
    c.closePath();
    c.fillStyle='#77eeff60';
    c.fill();
    c.strokeStyle='#2672cd';
    c.lineWidth=5;
    c.stroke();
    c.strokeStyle='#e1ffff';
    c.lineWidth=2.5;
    c.stroke();
    c.restore();
  }

  function drawPower(c,game,x,y,age) {
    const p=age/.52;
    c.save();
    c.globalAlpha=1-p;
    if (game.hero==='fox') {
      for(let i=0;i<5;i++) {
        c.fillStyle=i%2?'#ff804b':'#fff384';
        c.fillRect(x-15*game.dashDir,y-42+i*9,-game.dashDir*(66+Math.sin(i*13)*21),4);
      }
    } else if (game.hero==='bunny') {
      for (const side of [-1,1]) for (let i=0;i<3;i++) {
        const dy=24*p-i*9;
        c.fillStyle=i===2?'#89ffe5':'#ffffff';
        c.fillRect(x+side*(12+16*p),y+dy,side*(14+i*4),6);
      }
    } else {
      const nova=game.hero==='dragon';
      const radius=18+(nova?272:138)*Math.sqrt(p);
      c.beginPath();
      c.arc(x,y-22,radius,0,2*Math.PI);
      c.lineWidth=12;
      c.strokeStyle=nova?'#ff9147':'#74dbff';
      c.stroke();
      c.lineWidth=5;
      c.strokeStyle='#fff9cb';
      c.stroke();
      for(let i=0;i<16;i++) {
        const a=i*Math.PI/8;
        const cx=x+Math.cos(a)*(radius+13),cy=y-22+Math.sin(a)*(radius+13);
        c.fillStyle=nova?'#fff365':'#a2f9ff';
        c.fillRect(cx-3,cy-10,6,20);
        c.fillRect(cx-8,cy-3,16,6);
      }
    }
    c.restore();
  }

  function attack(c,a,i,boss,warn,frozen) {
    const elapsed=boss.age-a.start;
    const w=a.width;
    c.save();
    c.translate(a.x,0);
    if (frozen) c.globalAlpha=.48;
    if (elapsed<a.delay) {
      // Fill the floor marker from the edges as the attack approaches.
      const height=[126,320,310,216][i], p=elapsed/a.delay;
      const grad=c.createLinearGradient(0,-height,0,0);
      grad.addColorStop(0,'#ff254700');
      grad.addColorStop(.6,'#ff224544');
      grad.addColorStop(1,'#ff2245ae');
      c.fillStyle=grad;
      c.fillRect(-w,-height,w*2,height);
      c.fillStyle='#531937';
      c.fillRect(-w-3,-9,w*2+6,13);
      c.fillStyle='#ff3256';
      c.fillRect(-w,-6,w*2,7);
      c.fillStyle='#ffe576';
      for (const side of [-1,1]) {
        c.fillRect(side*w,-6,-side*w*p,7);
        for (let k=12;k<height;k+=16) c.fillRect(side*w-1,-k,3,8);
      }
      warn(0,-height-4);
    } else {
      // Rounded game pixels keep the warning and the full impact aligned.
      const height=a.top-a.bottom;
      c.translate(0,-a.bottom);
      const colors=[
        ['#232342','#33853a','#a8ef35','#ffff94'],
        ['#4b1c77','#9447f7','#f328cf','#ffedff'],
        ['#183376','#2977dc','#53dfff','#efffff'],
        ['#811843','#ff3a32','#ff9b20','#fff987']
      ][i];
      for (let k=0;k<height;k+=4) {
        const p=k/height;
        const zigzag=Math.round(Math.sin(k/14)*2)*4;
        if (i===1) {
          const r=zigzag*2;
          c.fillStyle=colors[0]; c.fillRect(-w,-k-4,2*w,4);
          c.fillStyle=colors[1]; c.fillRect(2-w,-k-4,2*w-4,4);
          c.fillStyle=colors[2]; c.fillRect(r-14,-k-4,28,4);
          c.fillStyle=colors[3]; c.fillRect(r-6,-k-4,12,4);
        } else for (const n of [-1,0,1]) {
          const t=p*(n?1.32:1);
          if(t>1 && i!==2) continue;
          const d=i===2 ? Math.min(1,p*(n?1.6:1)) : 1-t;
          const r=Math.round(d*(n?4:5))*2+3;
          const x=n*w*.62+(i===3?zigzag*.55:0);
          for(let j=0;j<4;j++) {
            const size=r-j*2;
            if(size<=0) break;
            c.fillStyle=colors[j];c.fillRect(x-size,-k-4,size*2,4);
          }
        }
      }
    }
    c.restore();
  }

  function drawArena(c,game,vw,vh,platform,warn,reduced,drawHeart) {
    const boss=game.boss, i=game.stage, pos=game.pos;
    const floor=vh*.715;
    const t=reduced?0:boss.age;
    const frozen=game.time<game.freezeUntil;
    c.save();
    c.translate(vw/2,floor);
    const aura=c.createRadialGradient(0,-100,30,0,-100,385);
    aura.addColorStop(0,['#cbff994a','#ffc3b140','#a1feff57','#ff743a5c'][i]);
    aura.addColorStop(1,'#18145c63');
    c.fillStyle=aura;
    c.fillRect(-vw/2,-floor,vw,vh);
    const type=['grass','moving','ice','grass'][i];
    for (const side of [-1,1]) {
      c.globalAlpha=.72;
      platform(side*300,-114+Math.sin(t*1.4+side)*7,82,'grass');
      platform(side*368,42+Math.sin(t+side)*5,53,'grass');
    }
    c.globalAlpha=1;
    c.save();
    c.scale(1,.72);
    platform(0,0,428,type==='ice'?'ice':'grass',-1,true);
    c.restore();
    const frost=i===2;
    c.fillStyle='#242048';
    c.fillRect(-197,-3,394,11);
    c.fillStyle=frost?'#4edbff':'#89d425';
    c.fillRect(-194,0,388,6);
    c.fillStyle=frost?'#fff':'#e7ff7b';
    c.fillRect(-194,0,388,2);
    for (let n=-180;n<=180;n+=20) {
      c.fillStyle=frost?'#fff9':'#31702288';
      c.fillRect(n,3,6,3);
    }
    for (const who of [{x:boss.x,y:boss.y,w:36},{x:pos.x,y:pos.y-boss.floor,w:19}]) {
      c.globalAlpha=Math.max(.09,.36-who.y/730);
      c.fillStyle='#181052';
      c.fillRect(who.x-who.w,-2,who.w*2,7);
    }
    c.globalAlpha=1;
    for (const a of boss.attacks) attack(c,a,i,boss,warn,frozen);
    if (boss.hp && boss.heart) drawHeart(boss.heart.x,-boss.heart.y,game.time);
    const state=game.time<boss.hurtUntil?'hurt':boss.attacks.length?'charge':'idle';
    const size=boss.hp?92:92*Math.max(0,(boss.clearAt-game.time-.36)/.6);
    if (size>3) {
      const dy=state==='hurt'&&!reduced?Math.sin((boss.hurtUntil-game.time)*43)*2:0;
      drawBoss(c,i,boss.x,-boss.y+dy,size,t,boss.face,state);
      if (frozen) frostRing(c,boss.x,-boss.y,62);
      if (boss.hp && state!=='hurt' && Math.abs(boss.x-pos.x)>53) {
        const y=-boss.y-67+Math.sin(t*6)*3;
        for(let n=0;n<4;n++) {
          const l=12-3*n;
          c.fillStyle='#281844';c.fillRect(boss.x-l,y+n*3,l*2,6);
          c.fillStyle='#ffed55';c.fillRect(boss.x-l+2,y+n*3+1,l*2-4,3);
        }
      }
    }
    c.restore();
  }
  Object.assign(window,{drawArena,drawPower,frostRing});
})();
