// Finn, Pip and Nova are drawn on separate pixel grids, each anchored at the feet.
(() => {
  const ink = {
    '#': '#192042', e: '#11142c', b: '#414979',
    w: '#fffef9', l: '#e1e8ff', s: '#adbdec', c: '#fff4d4',
    t: '#ffb7b3', p: '#ff7896', r: '#e84170', m: '#8c285d',
    Y: '#ffed8d', y: '#ffca37', g: '#f68c28', h: '#be4d27',
    a: '#ffbe5a', o: '#ff8227', f: '#f45921', d: '#b53931',
    i: '#98f9de', u: '#23d6ca', j: '#1493ab', k: '#225397',
    n: '#262c58', B: '#354375', C: '#50659b', D: '#7896ce',
    V: '#dfbdff', v: '#b17aff', L: '#8f4bef', S: '#6834bd', M: '#48247f'
  };
  const eye = ['.eee.', 'ewwee', 'ewwee', 'eeeee', 'eebbe', '.eee.'];
  const shut = ['.###.', '##.##'];
  const blush = ['.tttt.', 'pptppp', '.pppp.'];
  const open = ['.###.', '#mmm#', '#rpt#', '.###.'];

  // Finn
  const ear = [
    '.###.........',
    '#####........',
    '#nBB##.......',
    '#Booo##......',
    '##oaaa##.....',
    '##occca##....',
    '##octtca##...',
    '##ocpptca##..',
    '##ocppptca##.',
    '##fctppptca##',
    '.#foctttcooo#',
    '.##fooooooo##',
    '..##fffooo##.',
    '...########..'
  ];
  const foxFace = [
    '...........######',
    '........###aaaooo',
    '......##aaooooooo',
    '....###aooooooooo',
    '...##aooooooooooo',
    '...#faooooooooooo',
    '..##fcooooooooooo',
    '..##foooooooooooo',
    '..#ffoooooooooooo',
    '.##fooooooooooooo',
    '##ffooooooofooooo',
    '##fwwwwoooofooooo',
    '.##lwwwwwwwooooww',
    '..#slwwwwwwwwwwww',
    '.##slwwwwwwwwwwww',
    '##lslwwwwwwwwwwww',
    '###sslwwwwwwwwwww',
    '..###slllwwwwwwww',
    '....###sslllwwwww',
    '......###ssllllll',
    '........#########'
  ];
  const brush = [
    '...###..........',
    '..##c##.........',
    '.##cww##........',
    '.#cwwww##.......',
    '##wwwwww##......',
    '##wwwwwwl##.....',
    '##lwawwwol#.....',
    '##laaowoao##....',
    '##faoooaoff##...',
    '.#foooooooof#...',
    '.##fooooooof##..',
    '..##fooooooof##.',
    '...##ffoooooff##',
    '....###fffffdd#.',
    '......###ddd##..',
    '........#####...'
  ];
  const foxBody = [
    '.....#####', '...##oowww', '..##oowwww', '.##oowwwww',
    '.#foowwwww', '##fowwwwww', '##follwwww', '##ffllllll',
    '.##ffsssss', '..##ffdddd', '...#######'
  ];
  const foxPaw = ['.####.', '##oo##', '##ffo#', '#nBBn#', '#nBBn#', '.####.'];
  const boot = ['.#####..', '##BCBB#.', '#nBBBB##', '#nnnnnn#', '.######.'];
  const bandana = [
    '##uuuuuuuu', '#jiuuuuuuu', '#jjuiiiiii', '.##jjuuuuu',
    '...###jjuu', '......##jj', '........##'
  ];

  function finn({put, pair, mirror, eyes, bob, pulse, up, fall, squat}) {
    put(brush, -23, 24 + (fall ? -3 : up ? 1 : pulse));
    mirror(foxBody, -10, 30);
    pair(boot, 10 + (up || squat ? 2 : 0), up ? 34 : 37, fall ? 35 : 37);
    pair(foxPaw, up || fall ? 14 : 10, fall ? 30 : 33, up ? 29 : 33);
    mirror(bandana, -10, 28 + bob);
    pair(ear, 16 + (squat ? 1 : 0), bob + (pulse === 1 ? 1 : 0), bob);
    mirror(foxFace, -17, 9 + bob);
    put(['aa', 'aa'], -9, 13 + bob);
    put(['.www', 'ww..'], -9, 15 + bob);
    put(['www.', '..ww'], 6, 15 + bob);
    eyes(-8, 5, 17 + bob);
    pair(blush, 13, 23 + bob);
    put(['####', '.##.'], -1, 21 + bob);
    put(fall ? open : ['...#...', '#..#..#', '.##.##.'], -2, 23 + bob);
  }

  // Pip
  const penguin = [
    '........######',
    '......##CCBBBB',
    '....##CCBBBBBB',
    '...##CCBBBBBBB',
    '..##CCBBnnnnnn',
    '..#CBBnnnnnnnn',
    '.##BBnnnnnnnnn',
    '.#BBnnnwwwwwnn',
    '##Bnnnwwwwwwwl',
    '##Bnnwwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnnlwwwwwwww',
    '##Bnnnllwwwwww',
    '##Bnnnllwwwwww',
    '##Bnnlwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnlwwwwwwwww',
    '##Bnlwwwwwwwww',
    '.#nnllwwwwwwww',
    '.##nnlllwwwwww',
    '..##nnssllllll',
    '...##nnnssssss',
    '....###nnnnnnn',
    '......########'
  ];
  const wing = [
    '....####', '...##CB#', '..##CBB#', '.##CBBn#', '.#CBnn##',
    '##BBnn#.', '##Bnn##.', '##nn##..', '.####...'
  ];
  const flap = [
    '.####.....', '##BC###...', '##nBBC###.', '.##nnBBB##',
    '..##nnnBB#', '...###nnn#', '.....#####'
  ];
  const webbed = ['..#####..', '.#Yyyy##.', '##yygyy##', '#ggggggg#', '.#######.'];
  const pom = ['..####..', '.##ww##.', '##wwwll#', '#wwwlll#', '#llllss#', '.##ss##.', '...###..'];
  const cap = [
    '........#######....',
    '.....####YYyyy###..',
    '....##YYyyyyyyyy##.',
    '...##Yyygyyygyyyy#.',
    '..##Yyygyyyygyyyg##',
    '.##yygyyyyygyyyggg#',
    '.#ggggggggggggggg##',
    '##YYYyyyyyyggg####.',
    '#Yyyyyyyyyyyyyygg#.',
    '#gggggggggggggggg#.',
    '##################.'
  ];
  const bow = ['.###..', '##rr##', '#rptrr', '#rrrmm', '##mm##', '.###..'];

  function pip({put, pair, mirror, eyes, bob, pulse, up, fall, squat}) {
    const move = squat ? 0 : bob;
    if (up || fall) pair(flap, 21, 21 - pulse, 21 - pulse);
    mirror(penguin, -14, 7 + move);
    pair(webbed, 11 + (squat ? 2 : 0), up ? 31 : 34, fall ? 32 : 34);
    if (!(up || fall)) pair(wing, 16 + pulse, 24 + move);
    pair(bow, 6, 25 + move);
    put(['###', '#t#', '#r#', '###'], -1, 26 + move);
    put(pom, -8, (squat ? 2 : bob) + pulse);
    put(cap, -12, 4 + (squat ? 2 : bob));
    eyes(-7, 4, 16 + move);
    pair(['.tttt', 'pptpp', '.ppp.'], 11, 21 + move);
    put(fall ? ['.####.', '#YYYY#', '#hmmh#', '.#gg#.', '..##..'] :
      ['.####.', '#YYyy#', '.#gg#.', '..##..'], -2, 20 + move);
  }

  // Nova
  const horn = [
    '...##...', '..###...', '.##Y#...', '.#Yy##..', '##Yyy#..',
    '##ygy##.', '##yyyY##', '##ygggg#', '.#yyygg#', '.##gggh#', '..######'
  ];
  const fin = [
    '..###.....', '.##V##....', '##vvv###..', '.#vVvvv###',
    '.##vpppv##', '..#vrpppv#', '.##vrrppv#', '.#vrrrvv##',
    '.###vVV##.', '...####...'
  ];
  const dragonFace = [
    '...........####',
    '........###VVVv',
    '......##VVvvvvv',
    '....##VVvvvvvvv',
    '...##Vvvvvvvvvv',
    '...#Vvvvvvvvvvv',
    '..##vvvvvvvvvvv',
    '..#Vvvvvvvvvvvv',
    '.##vvvvvvvvvvvv',
    '.#Lvvvvvvvvvvvv',
    '.#Lvvvvvvvvvvvv',
    '##Lvvvvvvvvvvvv',
    '##Lvvvvvvvvvvvv',
    '##Lvvvvvvvvvvvv',
    '##Lvvvvvvvvvvvv',
    '##LLvvvvvvvvvvv',
    '.#SLvvvvvVVVVVV',
    '.##LLvvvVVVVVVV',
    '..##LLvvVVVVVVV',
    '...##LLvVVVVVVV',
    '....##SLLVVVVVV',
    '......###SLLLLL',
    '.........######'
  ];
  const bat = [
    '..####........',
    '.##VL####.....',
    '##vLvSSS###...',
    '##vVvLLLvv##..',
    '.##LMvLLLLv##.',
    '..##MrppvLLv##',
    '..#MrrpppvLvS#',
    '.##MrrrppvLvS#',
    '.#SSMMrrrvLvS#',
    '.####SMrrvLvS#',
    '....###MrLLv##',
    '......#SSSv##.',
    '......#####...'
  ];
  const dragonTail = [
    '...###............',
    '..##Y#............',
    '.##yy##...........',
    '##yggh##..........',
    '###LL###...###....',
    '..#vL##...##y#....',
    '..##vL#####yg###..',
    '...#vvvvvLLLLv###.',
    '...##LLvvvvvLLSv##',
    '....###LLLLLSSSM##',
    '......###SSSSS###.',
    '........######....'
  ];
  const dragonBody = [
    '...#######', '..##vLSSSS', '.##vLvvVVV', '.##vvvVvvv', '..##vvvccc', '.##vvvccYY', '.#LvvccYYY',
    '##LvvYYYYY', '##Lvvyyyyy', '##LvvYYYYY', '##SLvYYYYY',
    '.##SLyyyyy', '..##SSgggg', '....######'
  ];
  const claw = ['..####.', '.##Vvv#', '##vvvL#', '#LvvLL#', '#LScSc#', '.#####.'];
  const foot = ['..######.', '.##vvvv##', '##LLvvvL#', '#SLLwcwc#', '.#######.'];

  function nova({put, pair, mirror, eyes, bob, pulse, up, fall, squat}) {
    put(dragonTail, -25, (up ? 28 : 29) + pulse);
    pair(bat, 21, (up ? 26 : fall ? 20 : 23) + pulse);
    mirror(dragonBody, -10, 27);
    pair(foot, 11 + (squat ? 2 : 0), up ? 35 : 37, fall ? 35 : 37);
    pair(claw, 11 + (up || fall ? 2 : 0), fall ? 30 : 33, up ? 30 : 33);
    pair(fin, 20, 13 + bob + pulse);
    pair(horn, 13, bob);
    mirror(dragonFace, -15, 7 + bob);
    put(['..Y..', '.YwY.', 'YwYyy', '.yyy.', '..g..'], -1, 10 + bob);
    eyes(-8, 5, 16 + bob);
    pair(['.ppp.', 'ptptp', '.rrr.'], 12, 22 + bob);
    put(['##..##'], -2, 22 + bob);
    put(fall ? open : ['#.....#', '.#####.', '.w...w.'], -2, 24 + bob);
  }

  const sprites = new Map();
  function paint(draw, phase, pose, closed) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.translate(32, 3);
    function put(rows, x, y, flip = false) {
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '.') continue;
          ctx.fillStyle = ink[row[i]];
          ctx.fillRect(x + (flip ? row.length - 1 - i : i), y + j, 1, 1);
        }
      }
    }
    function pair(rows, offset, leftY, rightY = leftY) {
      put(rows, -offset, leftY);
      put(rows, offset - rows[0].length, rightY, true);
    }
    function mirror(rows, x, y) {
      pair(rows, -x, y);
    }
    const up = pose === 'jump', fall = pose === 'fall', squat = pose === 'squish';
    const pulse = [0, -1, 0, 1][phase];
    const bob = squat ? 4 : up ? -1 : phase >= 2 ? 1 : 0;
    function eyes(left, right, y) {
      for (const x of [left, right]) {
        put(closed || squat ? shut : eye, x, y + (closed || squat ? 3 : 0));
      }
    }
    draw({put, mirror, pair, eyes, up, fall, squat, pulse, bob});
    return canvas;
  }

  window.drawHero = function (id, ctx, x, y, height, time, pose = 'idle', facing = 1) {
    const draw = id === 'fox' ? finn : id === 'penguin' ? pip : id === 'dragon' ? nova : null;
    if (!draw) return window.drawBunny(ctx, x, y, height, time, pose, facing);
    const phase = Math.floor(time * 6) % 4;
    const closed = pose === 'idle' && (time + 1.75) % 3.6 < .14;
    const key = `${id}/${pose}/${phase}/${closed}`;
    if (!sprites.has(key)) sprites.set(key, paint(draw, phase, pose, closed));
    const size = id === 'penguin' ? 39 : 42;
    const pixel = height / size;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(facing * pixel, pixel);
    ctx.drawImage(sprites.get(key), -32, -size - 3);
    ctx.restore();
  };
})();
