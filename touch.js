// Touch commands produce ordinary left/right inputs for the shared replay engine.
(() => {
  class TouchControls {
    constructor(game,geometry) {
      this.game=game;
      this.geometry=geometry;
      this.active=new Map();
      this.left=document.getElementById('left');
      this.right=document.getElementById('right');
      this.clear();
    }
    clear() {
      this.active.clear();
      this.aim=null;
      this.direction=0;
      this.paint(0);
    }
    paint(direction) {
      if (direction===this.painted) return;
      this.painted=direction;
      this.left.classList.toggle('held',direction<0);
      this.right.classList.toggle('held',direction>0);
    }
    target(run,x,platform=null) {
      this.aim={x,platform,landing:platform?.landed,until:run.time+1.6,boss:run.boss,stage:run.stage};
    }
    locate(run,e,snap) {
      const {zoom,center,floor}=this.geometry();
      const x=(e.clientX-center)/zoom;
      let platform=null;
      if (snap && !run.boss) {
        // Give small islands a finger-sized hit area. A horizontal drag always
        // takes over from the initial tap, including on a moving platform.
        let nearest=Infinity;
        for (const p of run.platforms) {
          const dx=Math.abs(x-p.x)*zoom;
          const dy=Math.abs(e.clientY-(floor-(p.y-7)*zoom));
          if (p.broken || dy>Math.max(23,24*zoom) || dx>p.width*zoom/2+8) continue;
          const d=dy+dx*.25;
          if (d<nearest) { platform=p; nearest=d; }
        }
      }
      this.target(run,platform?.x??x,platform);
    }
    press(run,e,assist) {
      const arrow=e.target.closest('#left,#right');
      const mode=arrow?'arrow':assist?'aim':'side';
      const direction=arrow ? (arrow===this.left?-1:1) : e.clientX<innerWidth/2?-1:1;
      this.aim=null;
      this.direction=0;
      const command={mode,direction,start:e.clientX,time:run.time,x:run.pos.x};
      this.active.set(e.pointerId,command);
      if (mode==='aim') {
        this.locate(run,e,true);
        command.aim=this.aim;
      } else this.paint(direction);
      this.game.setPointerCapture(e.pointerId);
    }
    move(run,e) {
      const command=this.active.get(e.pointerId);
      if (!command || command!==this.latest()) return;
      if (command.mode==='aim') {
        if (!command.dragging && Math.abs(e.clientX-command.start)<6) return;
        command.dragging=true;
        this.locate(run,e,false);
        command.aim=this.aim;
      } else if (command.mode==='side') {
        command.direction=e.clientX<innerWidth/2?-1:1;
      } else {
        // Captured touches stay on the D-pad even if the thumb wanders.
        const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('#left,#right');
        if (over) command.direction=over===this.left?-1:1;
      }
      if (command.mode!=='aim') this.paint(command.direction);
    }
    latest() {
      if (this.active.size===1) return this.active.values().next().value;
      let last;
      for (const command of this.active.values()) last=command;
      return last;
    }
    release(run,e,assist) {
      const command=this.active.get(e.pointerId);
      if (!command) return;
      const wasLast=command===this.latest();
      this.active.delete(e.pointerId);
      if (!wasLast) return;
      const other=this.latest();
      this.aim=other?.aim??null;
      if (!other && e.type==='pointerup' && assist) {
        if (command.mode==='aim') this.aim=command.aim;
        // A tap between two frames still gets a useful step. Holding an arrow
        // is manual steering, with the usual deceleration on release.
        else if (command.mode==='arrow' && run.time-command.time<.14)
          this.target(run,command.x+command.direction*86);
      }
      if (!this.aim) this.direction=0;
      this.paint(other?.direction??0);
    }
    axis(run) {
      const command=this.latest();
      if (command && command.mode!=='aim') return command.direction;
      const aim=command?.aim??this.aim;
      if (!aim) return 0;
      if (run.boost || run.time<run.dashUntil || aim.boss!==run.boss ||
          aim.stage!==run.stage || (!command && run.time>aim.until)) {
        this.clear();
        return 0;
      }
      if (aim.platform) {
        aim.x=aim.platform.x;
        if (aim.platform.broken || aim.landing!==aim.platform.landed) aim.platform=null;
      }
      this.direction=run.steerTo(aim.x,this.direction);
      if (!command && !aim.platform && !this.direction && Math.abs(run.pos.vx)<1) this.aim=null;
      return this.direction;
    }
  }
  window.TouchControls=TouchControls;
})();
