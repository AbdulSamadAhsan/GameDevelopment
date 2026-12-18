// Flying critters. Their faces and bodies stay inside the same 24-pixel circle
// as they flap. Only the decorative wings and fire trails extend beyond it.
(() => {
  const colors = {
    '#': '#192042', e: '#100f2c', w: '#fffefa', l: '#dfe8ff', b: '#a5baf0',
    P: '#ffc1ae', p: '#ff7a67', r: '#ff3542', R: '#e41347', m: '#a01e4a',
    c: '#fff3ac', y: '#ffcc32', o: '#ff8c1c', f: '#ff551c', d: '#c83621',
    V: '#d3acff', v: '#a066ff', L: '#8440ed', S: '#5a299d', M: '#39236d',
    i: '#c1fff6', a: '#57f2ff', j: '#10cfde', t: '#1890d7', k: '#2859a9'
  };
  const puff = [
    '.........###',
    '....###.####',
    '...######pPP',
    '..##pPPprPpr',
    '..#pPPpprrrr',
    '..#pPprrrrrr',
    '..##prrrrrrr',
    '.##prrrrrrrr',
    '##prrrrrrrrr',
    '##prrrrrrrrr',
    '#Rrrrrrrrrrr',
    '#Rrrrrrrrrrr',
    '##rrrrrrrrrr',
    '.#Rrrrrrrrrr',
    '##Rrrrrrrrrr',
    '##Rrrrrrrrrr',
    '.#RRrrrrrrrr',
    '.##mRrrrrrrr',
    '..##mRrrrrrr',
    '...#mRRRrrrr',
    '...##mmRRrRR',
    '....###mmRmm',
    '......######',
    '..........##'
  ];
  const feathers = [
    '.####......',
    '##ww###....',
    '#wwcww##...',
    '##lwwwl##..',
    '.##wwwww##.',
    '##lwwwlwll#',
    '.##llwllbb#',
    '..###llbb##',
    '....######.'
  ];

  const bat = [
    '.........###',
    '.......#####',
    '.....###VVvv',
    '....##Vvvvvv',
    '...##Vvvvvvv',
    '..##vvvLLLLL',
    '..#vvvLLLLLL',
    '.##vLLLLLLLL',
    '.#vLLLLLLLLL',
    '##vLLLLLLLLL',
    '##LLLLLLLLLL',
    '#SLLLLLLLLLL',
    '#SLLLLLLLLLL',
    '#SSLLLLLLLLL',
    '##SLLLLLLLLL',
    '##SLLLLLLLLL',
    '.#SSLLLLLLLL',
    '.##SSLLLLLLL',
    '..##SSLLLLLL',
    '...##SSSLLLL',
    '....##MSSSSS',
    '.....###MMMS',
    '.......#####',
    '.........###'
  ];
  const batWing = [
    '..####.......',
    '.##vL###.....',
    '##LSSSv##....',
    '#SSrfpLv##...',
    '##mrfopLv##..',
    '.#mrfyopLv##.',
    '.#mrffroLvS#.',
    '##mrrmrrLvS##',
    '#SMmmMmrrLSM#',
    '###MSMMmrrSM#',
    '..####SMmrM##',
    '.....###MM##.',
    '.......####..'
  ];
  const ears = [
    '.###....', '##v###..', '#Lvvv##.', '#LrpLv##',
    '#SmrrLv#', '##SmrLL#', '.#SSLL##', '.######.'
  ];

  const frost = [
    '.........###',
    '........####',
    '......##wiii',
    '.....##wiiaa',
    '....##wiiaaj',
    '...##iaaajjj',
    '..##aaajjjjj',
    '.##iaajjjjjt',
    '.#iaajjjjttt',
    '##iajjtttttt',
    '#ijatttttttt',
    '#ijjtttttttt',
    '#ajttttttttt',
    '#ajttttttttt',
    '##jttttttttt',
    '.#tjtttttttt',
    '.##tjttttttt',
    '..##tjjttttj',
    '...##tjjjtja',
    '....##kjjjaa',
    '.....##kkjaa',
    '......###ktj',
    '........####',
    '.........###'
  ];
  const shards = [
    '#####.......', '#wii###.....', '##wiaa###...',
    '.#iiaajjt#..', '.##iaajtt##.', '..##ajjtkk##',
    '...##jttkkk#', '..##iiatttk#', '.##iaajtt##.',
    '.#ajjjtt##..', '.##ttk###...', '..#####.....'
  ];

  const comet = [
    '.........###',
    '.......#####',
    '.....###cyyy',
    '....##ccyyyo',
    '...##ccyyooo',
    '..##cyyooooo',
    '..#cyyoooooo',
    '.##yoooooooo',
    '.#yooffooooo',
    '##yoofffoooo',
    '##yooooooooo',
    '#oyooooooooo',
    '#foooooooooo',
    '#ffooooooooo',
    '##fooooooooo',
    '##ffoooooooo',
    '.#dffooooooo',
    '.##dffoooooo',
    '..##dfffoooo',
    '...##dfffooo',
    '....##ddffff',
    '.....###dddf',
    '.......#####',
    '.........###'
  ];
  const fire = [
    '............######....',
    '.....########rrrr###..',
    '.....##rrrffffooorr##.',
    '......##rrffoooyyoor##',
    '.......##rffooyyyyooor',
    '..#######rfooyyyycyyyy',
    '..##rrfffrooyycccyyyyy',
    '...##rffffoyyccwcccyyy',
    '....##rfooyycccwcccyyy',
    '.....##rrfooyycccyyyyy',
    '......###rfooyyyycyyyy',
    '........#rrfooyyyyooor',
    '......###rrffooyyoorr#',
    '.....##rrrffffooorr##.',
    '.....########rrrr###..',
    '............######....'
  ];

  const eyes = [
    '##.....', '####...', '#ww###.', '#www###',
    '#lwwee#', '#lweee#', '.#leee#', '..####.'
  ];
  const glow = [
    '##.....', '####...', '#pr###.', '#ppr###',
    '#rppwr#', '#rryyr#', '.#rrr##', '..####.'
  ];
  const scowl = ['.####.', '##..##'];
  const fangs = ['#......#', '########', '#wlmmwl#', '.w#rr#w.', '...##...'];

  const frames = new Map();
  function paint(kind, phase) {
    const tile = document.createElement('canvas');
    tile.width = 56;
    tile.height = 28;
    const ctx = tile.getContext('2d');
    ctx.translate(28, 2);
    function stamp(rows, x, y, flip = false, sweep) {
      for (let j = 0; j < rows.length; j++) {
        const line = rows[j];
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '.') continue;
          ctx.fillStyle = colors[line[i]];
          ctx.fillRect(x + (flip ? line.length - 1 - i : i),
            y + j + (sweep ? sweep(i) : 0), 1, 1);
        }
      }
    }
    const flap = [-1, 0, 1, 0][phase];
    const beat = i => flap * Math.max(0, 4 - Math.floor(i / 2));
    function pair(rows, distance, y, motion, offset = 0) {
      stamp(rows, offset - distance, y, false, motion);
      stamp(rows, offset + distance - rows[0].length, y, true, motion);
    }
    if (kind === 'comet') {
      stamp(fire, -28, 4, false, i =>
        Math.round(Math.sin(i * .41 - phase * Math.PI / 2) * (1 - i / 22) * 2.5));
      stamp(['.y.', 'ycy', '.y.'], -27 + phase, 6 + flap);
      stamp(['oo', 'oy'], -26 - flap, 14 + phase);
      pair(comet, 12, 0);
      stamp(['.yy.', 'ycyy'], -5, 4);
      stamp(['ddf', 'ff.'], -9, 15);
      stamp(['.dd', 'dff'], 6, 6);
    } else if (kind === 'bat') {
      pair(batWing, 20, 7, beat);
      pair(ears, 14, 1 + (phase === 0 ? 1 : 0));
      pair(bat, 12, 0);
    } else if (kind === 'frost') {
      pair(shards, 19, 6, beat);
      pair(frost, 12, 0);
      stamp(['.w.', 'www', '.w.'], -6, 3 + (phase === 2 ? 1 : 0));
      stamp(['ii', 'i.'], 4, 16);
      if (phase === 2) stamp(['.w.', 'www', '.w.'], 6, 16);
    } else {
      pair(feathers, 20, 8, beat);
      pair(puff, 12, 0);
      stamp(['ww', 'w.'], -7, 5);
    }

    const shift = 1;
    const y = 7 + (phase === 2 ? 1 : 0);
    pair(kind === 'frost' ? glow : eyes, 8, y, null, shift);
    if (kind === 'puff' || kind === 'bat') {
      pair(['ppp', '.pp'], 9, y + 7, null, shift);
    }
    if (kind === 'bat') stamp(fangs, shift - 4, y + 9);
    else if (kind === 'comet') stamp(['......#', '#....##', '.#####.'], -2, y + 9);
    else stamp(scowl, shift - 3, y + 9);
    return tile;
  }

  window.drawHurdle = function (ctx, kind, x, y, size, time, facing = 1) {
    const phase = Math.floor(time * 12) % 4;
    const key = kind + phase;
    if (!frames.has(key)) frames.set(key, paint(kind, phase));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(facing * size / 24, size / 24);
    ctx.drawImage(frames.get(key), -28, -14);
    ctx.restore();
  };
})();
