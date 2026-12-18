const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Climb=require('../engine.js');

function setup() {
  const node=()=>({classList:{toggle(){}}});
  const left=node(),right=node();
  const window={};
  vm.runInNewContext(fs.readFileSync(require.resolve('../touch.js'),'utf8'),{
    window,innerWidth:390,
    document:{getElementById:id=>id==='left'?left:right,elementFromPoint:()=>null}
  });
  const run=new Climb(420,900,()=>{},2163);
  const geometry=()=>({center:195,zoom:.9,floor:648});
  const touch=new window.TouchControls({setPointerCapture(){}},geometry);
  const pointer=(id,x,y,arrow)=>({
    pointerId:id,clientX:x,clientY:y,target:{closest:()=>arrow},type:'pointerup'
  });
  return {run,touch,left,right,pointer};
}

test('a tap on the edge of an island centers the hero and releases after landing',()=>{
  const {run,touch,pointer}=setup();
  const tap=pointer(1,330,578);
  touch.press(run,tap,true);
  touch.release(run,tap,true);
  assert.equal(touch.aim.platform.row,1);
  for(let i=0;i<90;i++)run.advance(1/120,touch.axis(run));
  assert.equal(run.pos.y,87);
  assert.ok(Math.abs(run.pos.x-107)<4);
  assert.equal(touch.axis(run),0);
  assert.equal(touch.aim,null);
});

test('drag takes over a tap, release keeps the aim, cancel stops it',()=>{
  const {run,touch,pointer}=setup();
  const tap=pointer(1,330,578);
  touch.press(run,tap,true);
  touch.move(run,pointer(1,105,578));
  assert.equal(touch.aim.platform,null);
  assert.equal(touch.axis(run),-1);
  touch.release(run,tap,true);
  assert.equal(touch.axis(run),-1);
  touch.press(run,tap,true);
  touch.release(run,{...tap,type:'pointercancel'},true);
  assert.equal(touch.axis(run),0);
});

test('a brief arrow press works between frames, and two touches release independently',()=>{
  const {run,touch,pointer,right,left}=setup();
  const first=pointer(1,95,750,right),second=pointer(2,36,750,left);
  touch.press(run,first,true);
  touch.release(run,first,true);
  assert.equal(touch.axis(run),1);
  touch.press(run,first,true);
  touch.press(run,second,true);
  assert.equal(touch.axis(run),-1);
  touch.release(run,second,true);
  assert.equal(touch.axis(run),1);
  run.time+=.5;
  touch.release(run,first,true);
  assert.equal(touch.axis(run),0);
});

test('classic steering, pause and arena transitions leave no stale input',()=>{
  const {run,touch,pointer}=setup();
  const tap=pointer(1,290,575);
  touch.press(run,tap,false);
  assert.equal(touch.axis(run),1);
  touch.move(run,pointer(1,125,600));
  assert.equal(touch.axis(run),-1);
  touch.release(run,tap,false);
  assert.equal(touch.axis(run),0);
  touch.press(run,tap,true);
  touch.clear();
  assert.equal(touch.axis(run),0);
  touch.press(run,tap,true);
  run.enterBoss();
  assert.equal(touch.axis(run),0);
  assert.equal(touch.aim,null);
});
