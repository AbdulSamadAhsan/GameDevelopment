const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const source = readFileSync(require.resolve('../local-scores.js'),'utf8');
const key = 'skyhop.localScores1';

function setup(storage=new Map()) {
  const node = () => ({
    children:[], append(...items){ this.children.push(...items); },
    replaceChildren(){ this.children=[]; }, getContext(){}, setAttribute(){}
  });
  const ids = ['postScore','remove','refresh','scores','boardNotice','table'];
  const ui = Object.fromEntries(ids.map(id=>[id,node()]));
  const window = {}, portraits = [];
  runInNewContext(source,{
    window, drawHero:hero=>portraits.push(hero),
    document:{getElementById:id=>ui[id],createElement:node,createElementNS:node},
    localStorage:{getItem:id=>storage.get(id)??null,setItem:(id,data)=>storage.set(id,data)}
  });
  const board = window.scoreboard;
  function climb(meters,count=0,hero='bunny',startY=0,practice=false) {
    const run = {meters,count,startY};
    board.begin(run,practice);
    board.tick(-1,true);
    board.resize(420,900);
    board.finish(run,hero);
    return run;
  }
  return {board,ui,portraits,climb,storage};
}

test('empty board ignores practice, abandoned runs and duplicate finishes',()=>{
  const {board,climb,ui,storage} = setup();
  board.begin({startY:0});
  climb(50,3,'fox',500);
  climb(80,4,'bunny',0,true);
  board.open();
  assert.equal(storage.size,0);
  assert.ok(ui.postScore.hidden && ui.remove.hidden);
  assert.equal(ui.scores.children[0].id,'empty');
  assert.match(ui.boardNotice.textContent,/Sky Meadow/);
  board.finish(climb(22,1),'fox');
  assert.deepEqual([...storage.keys()],[key]);
  assert.deepEqual(JSON.parse(storage.get(key)),[{hero:'bunny',meters:22,stars:1}]);
});

test('top ten persist by height then stars and refresh sees new climbs',()=>{
  const {storage,climb} = setup();
  for (let i=1;i<=12;i++) climb(i,13-i);
  climb(12,3,'dragon');
  const {board,ui,portraits} = setup(storage);
  board.open();
  const rows = ui.scores.children;
  assert.equal(rows.length,10);
  assert.deepEqual(rows.map(r=>r.children[3].textContent),['12m','12m','11m','10m','9m','8m','7m','6m','5m','4m']);
  assert.equal(rows[0].children[2].textContent,'3');
  assert.equal(rows[0].children[1].children[1].textContent,'Nova');
  assert.equal(portraits[0],'dragon');
  assert.equal(rows[0].className,'row mine');
  climb(55,0,'penguin');
  ui.refresh.onclick();
  assert.equal(ui.scores.children[0].children[3].textContent,'55m');
  assert.equal(JSON.parse(storage.get(key)).length,10);
});

test('malformed data is ignored and denied storage preserves session scores',()=>{
  for (const method of ['get','set']) {
    const {board,ui,climb,storage} = setup();
    storage.set(key,'{');
    board.open();
    storage.set(key,JSON.stringify([null,{hero:'constructor',meters:99,stars:5}]));
    board.open();
    assert.equal(ui.scores.children[0].id,'empty');
    storage[method] = ()=>{throw new Error('Storage unavailable');};
    climb(30);
    climb(99);
    ui.refresh.onclick();
    assert.equal(ui.scores.children.length,2);
    assert.equal(ui.scores.children[0].children[3].textContent,'99m');
    assert.match(ui.boardNotice.textContent,/leave this page/);
  }
});
