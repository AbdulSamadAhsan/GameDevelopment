// Distances are in world units, positive y points up, time is in seconds.
// A fixed simulation step keeps collisions consistent across refresh rates.
(() => {
  const gravity = 1300;
  const jump = 600;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b-a)*t;

  const levels = [
    {name:'Sky Meadow', start:0, end:50, kind:'puff', boss:'Briar King', hp:3},
    {name:'Sunset Ridge', start:50, end:120, kind:'bat', boss:'Duskwing', hp:4},
    {name:'Frost Peaks', start:120, end:210, kind:'frost', boss:'Glacier Fang', hp:5},
    {name:'Starfall', start:210, end:320, kind:'comet', boss:'Solaris', hp:6}
  ];

  const powers = {
    bunny: {name:'Double hop', cooldown:4, hint:'Jump again in midair'},
    fox: {name:'Flash dash', cooldown:5, hint:'Dash through foes'},
    penguin: {name:'Time freeze', cooldown:8, hint:'Freeze foes for 3s'},
    dragon: {name:'Starburst', cooldown:7, hint:'Blast nearby foes'}
  };

  // Short repeating lessons, with positions, widths and timing drawn from the seed.
  const routes = [
    ['grass','grass','grass','grass','spring'],
    ['moving','grass','moving','grass','moving','spring','grass'],
    ['ice','crumble','moving','ice','grass','crumble','ice','spring','moving'],
    ['moving','ice','moving','spring','crumble','moving','spring','moving','crumble','ice']
  ];

  // Sine approximation using only IEEE 754 arithmetic, so even different JS
  // engines agree on moving platform edges during server replay.
  function wave(radians) {
    const cycle = (radians / Math.PI) % 2;
    const x = cycle % 1;
    const arc = x * (1-x);
    return (cycle >= 1 ? -16 : 16) * arc / (5 - 4*arc);
  }

  // Sweep across the actual flight path. Leave the starting island clear,
  // and enough room on either side to change course before the next landing.
  function patrol(p,from,half) {
    const zone=p.level;
    const range=[64,82,86,100][zone];
    const margin=half-24-range;
    const center=clamp(mix(from,p.center,.46),-margin,margin);
    const h={row:p.row,kind:levels[zone].kind,phase:p.phase,
      base:p.y+(p.row===2 ? [24,36,46,36][zone] : 18),
      center,range,rate:[2.2,2.65,2.85,3.25][zone]};
    fly(h,0);
    return h;
  }

  function fly(h,t) {
    const phase=t*h.rate+h.phase;
    const sweep=wave(phase);
    const oldX=h.x;
    h.x=h.center+h.range*sweep;
    h.facing=h.x<oldX ? -1 : 1;
    if (h.kind==='puff') h.y=h.base+6*wave(phase*2);
    if (h.kind==='bat') h.y=h.base-18*wave(phase*2);
    if (h.kind==='frost') h.y=h.base+28*wave(phase*1.6);
    if (h.kind==='comet') h.y=h.base+18*sweep;
  }

  class Climb {
    static levelAt(meters) {
      for (let i=levels.length-1; i>0; i--) {
        if (meters >= levels[i].start) return i;
      }
      return 0;
    }

    // Per-run Mulberry32. Cosmetic randomness must never affect the route.
    #state;
    #random() {
      this.#state = (this.#state + 0x6d2b79f5) >>> 0;
      let n = this.#state;
      n = Math.imul(n ^ (n >>> 15), n | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    }

    constructor(width, height, emit, seed = Math.random()*4294967296, startMeters = 0, hero = 'bunny', heartPickups = true) {
      this.hero = hero;
      this.heartPickups = heartPickups;
      this.power = powers[hero];
      this.readyAt = this.dashUntil = this.freezeUntil = this.enemyTime = 0;
      this.stage = Climb.levelAt(startMeters);
      this.floorY = startMeters * 10;
      this.boss = null;
      this.clears = 0;
      this.seed = this.#state = seed >>> 0;
      this.arena = clamp(width, 420, 1110);
      this.emit = emit;
      this.time = this.count = this.stars = 0;
      this.startY = this.high = startMeters * 10;
      this.gliding = false;
      this.sinceJump = 1;
      this.pos = {x: 0, y: this.startY, vx: 0, vy: jump, face: 1};
      this.camera = {x: 0, y: 0};
      this.platforms = [];
      this.hurdles = [];
      this.nextPatrol = 2;
      this.hearts = 3;
      this.stomps = this.shieldUntil = 0;
      this.ended = false;
      this.top = {x: 0, y: this.startY, row: 0, width: 147, type: 'grass', landed: -1};
      this.platforms.push(this.top);
      this.resize(width,height);
    }
    resize(width,height) {
      this.width = width;
      this.height = height;
      this.camera.y = Math.max(this.floorY-height*.2,this.high-height*.56);
      this.follow(1);
      this.populate();
    }
    follow(factor) {
      const edge = Math.max(0, (this.arena-this.width)/2);
      const lead = clamp(this.pos.vx * .08,-20,20);
      this.camera.x = mix(this.camera.x,clamp(this.pos.x+lead,-edge,edge),factor);
    }
    get meters() {
      const limit=levels[this.stage]?.end ?? Infinity;
      return Math.min(limit-1,Math.floor(this.high/10));
    }
    populate() {
      const ceiling = this.camera.y + Math.max(1350, this.height+540);
      if (this.top.y >= ceiling) return;
      const range = (a,b) => mix(a,b,this.#random());
      while (this.top.y < ceiling) {
        const previous = this.top;
        const row = previous.row+1;
        const difficulty = Math.min((previous.y+90) / 4200,1);
        const half = this.arena / 2;
        const gap = row < 4 ? 87 : range(79,94) + 12*difficulty;
        const y = previous.y + gap;
        const level = Climb.levelAt(y/10);
        const index = level === previous.level ? previous.index+1 : 0;
        const route = routes[level];
        const type = route[index % route.length];
        const fast = level === 3 && type === 'moving';
        const width = fast ? range(66,82) : row < 4 ? 113 : range(96,121) - 29*difficulty;

        // Leave enough travel time even when neighboring islands drift apart.
        const drift = type === 'moving' ? range(15,27) : 0;
        const span = (previous.drift || 0) + drift;
        const offset = row < 4 ? 107 : range(87,Math.min(165-span,128 + 27*difficulty - span*.48));
        let direction = this.#random() > .5 ? 1 : -1;
        if (row === 1) direction = 1;
        if (row === 2 || row === 3) direction = -1;
        const limit = half - width/2 - drift - 6;
        let x = previous.center ?? previous.x;
        if (Math.abs(x+offset*direction) > limit) direction *= -1;
        x = clamp(x + offset*direction,-limit,limit);
        const star = row % 2 === 1 && type !== 'spring';
        this.top = {x, center: x, y, width, row, type, star, drift, level, index,
          phase: range(0,6.28), rate: fast ? range(2.4,3.1) : range(1.55,2.35), landed: -1};
        // Keep the original route and stars intact, including on moving islands.
        if (this.heartPickups && row%6===3 && y+41 < (levels[this.stage]?.end ?? Infinity)*10) {
          this.top.heart=true;
          this.top.heartOffset=star ? (x<0 ? 42 : -42) : 0;
        }
        this.platforms.push(this.top);

        // Longer detours let players choose extra stars or a safer landing.
        const spareX = x + (x > 0 ? -1 : 1)*range(217,267);
        let side;
        if (Math.abs(spareX) < half - 52 && (row % 3 !== 0 || this.arena > 700)) {
          const bonus = row%3 === 2;
          const sideLevel = Climb.levelAt((y-11)/10);
          side={x:spareX, y: y - 11, row, width:range(81,107)-difficulty*17,
            type: sideLevel>=2 && !bonus ? 'crumble' : 'grass', star:bonus, side:true, landed:-1};
          this.platforms.push(side);
        }
        if (row>=this.nextPatrol) {
          this.hurdles.push(patrol(this.top,previous.center??previous.x,half));
          // A second foe follows the first in short bursts on higher levels.
          this.nextPatrol=row+(level>=2 && row%5===2 ? 1 : 2);
        }
      }
    }
    heal() {
      if (this.hearts>=3 || this.hearts===0) return false;
      this.hearts++;
      this.emit('heal');
      return true;
    }
    takeHeart(x,y) {
      if (Math.abs(this.pos.x-x)>28 || Math.abs(this.pos.y+23-y)>30) return false;
      if (!this.heal()) return false;
      // Protect the restored heart if a patrol crosses the pickup.
      this.shieldUntil=Math.max(this.shieldUntil,this.time+.5);
      return true;
    }
    collect(source='star') {
      this.count++;
      this.stars++;
      this.emit(source);
      if (this.stars !== 5) return;
      this.heal();
      // Follow a smooth arc to a guaranteed landing, even over a wide gap.
      const to = this.platforms.find(p => !p.side && !p.broken && p.y >= this.pos.y + 240);
      this.gliding = false;
      this.boost = {x:this.pos.x,y:this.pos.y,to,age:0};
      this.emit('boost');
    }
    hurt() {
      if (this.time<this.shieldUntil || this.hearts===0) return;
      this.hearts--;
      this.shieldUntil=this.time+1.25;
      this.emit('hit');
    }
    activate(axis) {
      if (this.time<this.readyAt || this.boost || this.boss?.hp===0) return;
      const b=this.pos;
      this.readyAt=this.time+this.power.cooldown;
      this.emit('power');
      if (this.hero==='bunny') {
        b.vy=635;
        this.sinceJump=0;
        this.gliding=false;
      } else if (this.hero==='fox') {
        this.dashDir=axis || b.face;
        this.dashUntil=this.time+.19;
        this.shieldUntil=Math.max(this.shieldUntil,this.time+.46);
      } else if (this.hero==='penguin') {
        this.freezeUntil=this.time+3;
      } else if (this.hero==='dragon') {
        this.shieldUntil=Math.max(this.shieldUntil,this.time+.55);
        if (this.boss) {
          this.boss.attacks=[];
          this.hitBoss();
        } else {
          for (const h of this.hurdles) {
            if ((b.x-h.x)**2+(b.y+22-h.y)**2<=290**2) h.gone=true;
          }
        }
      }
    }
    // Predict where neutral input would stop the hero. steer() reduces speed
    // before moving each tick, so the remaining steps form an arithmetic sum.
    steerTo(targetX,previousAxis=0,dt=1/120) {
      if (!Number.isFinite(targetX) || !Number.isFinite(dt) || dt<=0) return 0;
      const wall=this.boss ? 183 : this.arena/2-12;
      const {x,vx}=this.pos;
      const speed=Math.abs(vx);
      const drag=(this.gliding ? 860 : 3030)*dt;
      const steps=Math.floor(speed/drag);
      const coast=Math.sign(vx)*steps*(speed-drag*(steps+1)/2)*dt;
      const error=clamp(targetX,-wall,wall)-clamp(x+coast,-wall,wall);
      // A slightly larger threshold to restart ignores minor finger jitter.
      const band=(this.gliding ? 5.2 : 2.6)+(previousAxis===0 ? 4 : 0);
      return Math.abs(error)<=band ? 0 : Math.sign(error);
    }
    steer(dt,axis,wall) {
      const b=this.pos;
      const dash=this.time<this.dashUntil;
      if (dash || axis) b.face=dash?this.dashDir:axis;
      const diff=axis*322-b.vx;
      // Ice carries momentum on release. A dash does not leave extra momentum.
      const change=(axis ? 2470 : this.gliding ? 860 : 3030)*dt;
      b.vx=dash ? 0 : b.vx+clamp(diff,-change,change);
      b.x=clamp(b.x+(dash?this.dashDir*780:b.vx)*dt,-wall,wall);
      b.y+=(b.vy-gravity*dt*.5)*dt;
      b.vy-=gravity*dt;
    }
    encounter() {
      const b=this.pos;
      for (const h of this.hurdles) {
        if (h.gone || Math.abs(b.y-h.y)>56) continue;
        const dx=b.x-h.x, feet=b.y-h.y;
        // Descending feet get priority over side damage. Wings, ears and tails
        // are decorative so every character has the same forgiving hit area.
        if (b.vy<0 && feet>=5 && feet<=19 && Math.abs(dx)<=26) {
          h.gone=true;
          this.stomps++;
          b.y=h.y+19;
          b.vy=660;
          this.gliding=false;
          this.sinceJump=0;
          this.collect('stomp');
          return;
        }
        if (dx*dx+(feet+21)**2>29**2) continue;
        if (this.time<this.dashUntil) { h.gone=true; continue; }
        if (this.sinceJump<.09 || this.time<this.shieldUntil || this.time<this.freezeUntil) continue;
        h.gone=true;
        this.hurt();
        return;
      }
    }
    bounce(p) {
      this.pos.y = p.y;
      this.pos.vy = p.type === 'spring' ? 876 : jump;
      this.gliding = p.type === 'ice';
      this.sinceJump = 0;
      p.landed = this.time;
      if (p.type === 'crumble') p.broken = true;
      this.emit(p.broken ? 'break' : p.type === 'spring' ? 'spring' : 'jump',p);
    }
    enterBoss() {
      const level=levels[this.stage];
      const floor=level.end*10;
      this.high=floor;
      this.boss={floor,age:0,x:115,y:54,face:-1,hp:level.hp,hurtUntil:0,
        next:1.1,attacks:[],clearAt:0};
      this.boost=null;
      if (this.stars===5) this.stars=0;
      this.gliding=false;
      this.dashUntil=this.freezeUntil=this.readyAt=0;
      this.shieldUntil=this.time+.75;
      this.pos={x:-85,y:floor,vx:0,vy:jump,face:1};
      this.sinceJump=0;
      this.emit('boss');
    }
    hitBoss() {
      const boss=this.boss;
      if (!boss.hp || this.time<boss.hurtUntil) return;
      boss.hp--;
      boss.hurtUntil=this.time+.57;
      if (this.heartPickups && boss.hp===Math.floor(levels[this.stage].hp/2)) {
        boss.heart={x:boss.x>=0 ? -135 : 135,y:100};
      }
      this.emit('bossHit');
      if (boss.hp) return;
      boss.attacks=[];
      boss.clearAt=this.time+.96;
      this.clears++;
      this.emit('bossClear');
    }
    leaveBoss() {
      this.floorY=this.boss.floor;
      this.boss=null;
      this.stage++;
      this.heal();
      this.gliding=false;
      this.dashUntil=this.freezeUntil=0;
      this.readyAt=this.time;
      this.shieldUntil=this.time+.85;
      this.pos={x:0,y:this.floorY,vx:0,vy:jump,face:1};
      this.top={x:0,y:this.floorY,row:0,width:147,type:'grass',landed:-1};
      this.platforms=[this.top];
      this.hurdles=[];
      this.nextPatrol=2;
      this.resize(this.width,this.height);
      this.bounce(this.platforms[0]);
    }
    // Each arena uses the same 396-unit island on every screen. The enemy
    // clock pauses during Pip's power, while the hero and cooldowns continue.
    fight(dt,axis,lastY) {
      const b=this.pos, boss=this.boss, i=this.stage;
      const previousTop=boss.floor+boss.y+46;
      const frozen=this.time<this.freezeUntil;
      if (boss.hp && !frozen) {
        boss.age+=dt;
        const phase=boss.age*[1.38,1.68,1.78,1.93][i]+Math.PI/2;
        const oldX=boss.x;
        const u=wave(phase);
        boss.x=[115*u,134*u,132*(1.48*u-.48*u**3),144*wave(phase+.38*wave(phase*2))][i];
        boss.y=[53+5*wave(phase*2),63+15*wave(phase*2),56+8*wave(phase*3),64+16*wave(phase*2)][i];
        boss.face=boss.x<oldX?-1:1;
        if (boss.age>=boss.next) {
          const x=clamp(b.x,-162,162);
          const targets=[x];
          if (i===3) targets.push(x>0 ? x-158 : x+158);
          for (const target of targets) {
            boss.attacks.push({x:target,start:boss.age,delay:[.88,.76,.79,.64][i],
              duration:[.42,.33,.46,.39][i],width:[30,32,36,32][i]});
          }
          boss.next=boss.age+[2.32,1.89,1.72,1.56][i];
          this.emit('danger');
        }
        for (const a of boss.attacks) {
          // Vertical span is shared with the renderer so warning stripes,
          // falling ice and rising thorns always match their contact areas.
          const t=(boss.age-a.start-a.delay)/a.duration;
          if (t<0) continue;
          a.bottom=i===2 ? Math.max(0,286-385*t) : 0;
          a.top=i===2 ? a.bottom+82 : [118,324,0,208][i]*Math.min(1,t*6,(1-t)*6);
        }
        boss.attacks=boss.attacks.filter(a=>boss.age-a.start<a.delay+a.duration);
      }
      this.steer(dt,axis,183);
      if (b.y<=boss.floor) {
        b.y=boss.floor;
        b.vy=jump;
        this.sinceJump=0;
        this.emit('jump');
      }
      if (!boss.hp) {
        if (this.time>=boss.clearAt) this.leaveBoss();
        return;
      }
      if (boss.heart && this.takeHeart(boss.heart.x,boss.floor+boss.heart.y)) boss.heart=null;
      const dx=Math.abs(b.x-boss.x), feet=b.y-boss.floor, crown=boss.y+46;
      if (this.time>=boss.hurtUntil && dx<=43 && b.vy<0 && feet<=crown && lastY>=previousTop-1) {
        b.y=boss.floor+crown;
        b.vy=516;
        this.sinceJump=0;
        this.hitBoss();
      } else if (dx<=42 && feet<crown-8 && feet+38>boss.y-36) {
        if (this.time<this.dashUntil) this.hitBoss();
        else if (!frozen && this.sinceJump>.105 && this.time>=boss.hurtUntil) this.hurt();
      }
      if (!frozen) for (const a of boss.attacks) {
        if (a.top>feet+3 && a.bottom<feet+39 && Math.abs(b.x-a.x)<a.width+8) this.hurt();
      }
    }
    advance(dt,axis,usePower=false) {
      if (this.ended) return;
      const b = this.pos;
      const lastY = b.y;
      this.time += dt;
      this.sinceJump += dt;
      if (usePower) this.activate(axis);
      if (this.time>=this.freezeUntil) this.enemyTime+=dt;
      if (this.boss) {
        this.fight(dt,axis,lastY);
        if (!this.hearts) {
          this.ended=true;
          this.emit('fall');
        }
        return;
      }

      for (const h of this.hurdles) {
        if (!h.gone) fly(h,this.enemyTime);
      }
      for (const p of this.platforms) {
        if (p.broken && this.time-p.landed >= 2.2) p.broken = false;
        if (p.drift) p.x = p.center + wave(this.time*p.rate+p.phase)*p.drift;
      }
      if (this.boost) {
        const a = this.boost;
        a.age += dt;
        const t = Math.min(1, a.age / .95);
        const smooth = t*t*(3-2*t);
        b.x = mix(a.x,a.to.x,smooth);
        b.y = mix(a.y,a.to.y,1-(1-t)*(1-t)) + 138*wave(t*Math.PI);
        b.vx = 0;
        b.vy = (b.y-lastY)/dt;
        b.face = a.to.x < a.x ? -1 : 1;
        if (t === 1) {
          this.boost = null;
          this.shieldUntil=this.time+.7;
          this.stars = 0;
          this.bounce(a.to);
        }
      } else {
        this.steer(dt,axis,this.arena/2-12);
        for (const p of this.platforms) {
          if (p.broken) continue;
          const dx = Math.abs(p.x-b.x);
          if (p.heart && this.takeHeart(p.x+p.heartOffset,p.y+41)) p.heart=false;
          if (p.star && dx < 28 && Math.abs(p.y+41-(b.y+23)) < 29) {
            p.star = false;
            this.collect();
            if (this.boost) break;
          }
          if (b.vy <= 0 && lastY >= p.y && b.y <= p.y && dx < p.width/2+9) {
            this.bounce(p);
            break;
          }
        }
        if (!this.boost) this.encounter();
      }
      this.high = Math.max(this.high,b.y);
      this.camera.y = Math.max(this.floorY-this.height*.2,this.high-this.height*.56);
      this.follow(17*dt / (1+8.5*dt));
      if (this.hearts===0 || b.y < this.camera.y - 55) {
        this.ended=true;
        this.emit('fall');
        return;
      }
      if (levels[this.stage] && this.high>=levels[this.stage].end*10) {
        this.enterBoss();
        return;
      }
      while (this.platforms.length && this.platforms[0].y < this.camera.y - 110) this.platforms.shift();
      while (this.hurdles.length && this.hurdles[0].base < this.camera.y - 110) this.hurdles.shift();
      this.populate();
    }
  }

  Climb.levels = levels;
  Climb.powers = powers;
  if (typeof module !== 'undefined' && module.exports) module.exports = Climb;
  if (typeof window !== 'undefined') window.Climb = Climb;
})();
