// The crown's top stays at y = 0 even when the boss is flapping or charging.
(() => {
  const palette = {
    '#': '#19183c', e: '#110f2c', n: '#33204e', w: '#fffefa', l: '#e3eeff', s: '#b0c8ff',
    c: '#fff3a0', y: '#ffcf26', g: '#ff9317', h: '#b54a21',
    t: '#ffb696', p: '#ff6c7f', r: '#ff304b', R: '#d6164c', m: '#8f2044',
    A: '#c4fa50', a: '#74d632', G: '#36aa38', F: '#138451', K: '#105957', k: '#133852',
    V: '#d998ff', v: '#ae5bf7', L: '#7438d3', S: '#502395', M: '#361b6c',
    I: '#aafffc', i: '#49ebff', j: '#02b7ee', B: '#2477d9', b: '#284da9', N: '#263071',
    Y: '#ffe94d', o: '#ffae22', f: '#ff651a', d: '#e73720', D: '#a82634',
    u: '#4affba', U: '#15bba9'
  };

  // Mirrored half-patterns meet at the center of the creature.
  const crown = [
    '............##',
    '...........##c',
    '.###......##cw',
    '#####.....#wcy',
    '#wcy##...##cyy',
    '##cyy##.##cyyg',
    '.#cyyo###cygo#',
    '.##cyoooooo##x',
    '..#cyyoyoo##xz',
    '..##yooyoo#xzz',
    '...#yycyyyo#zx',
    '...#gggggygg##',
    '...#wccccccccc',
    '...#yyyyyyyyyy',
    '...#hggggggggg',
    '...###########'
  ];
  const shine = ['..w..', '..w..', 'wwwww', '..w..', '..w..'];
  const eye = [
    '###.......', '#####.....', '##cccc##..', '##wyycy###',
    '.#cyyyye##', '.##cyyeee#', '..##yeeee#', '...#######'
  ];
  const wince = [
    '..##......', '...###....', '.....###..', '......###.',
    '.....###..', '...###....', '..##......'
  ];
  const roar = [
    '..##########..', '.##wweeeeww##.', '##elweeeewle##',
    '#eeeleeeeleee#', '##eemmmmmmee##', '.##mrpppprm##.',
    '..###rrrr###..', '....######....'
  ];
  const surprise = [
    '..####..', '.#eeee#.', '#eeeeee#', '#emrrme#', '.#rptr#.', '..####..'
  ];

  // Briar King
  const leaves = [
    '...........#######...',
    '....###...##aaAaA####',
    '....#A#####aAAaAGaAAA',
    '....#aAAaGAAAGaaAGaaa',
    '....##aAAGaaGaGaaGGaa',
    '.....#aaGaGGaaGGaGGaG',
    '..####GaGGaaGFFGGaGGG',
    '..#aAaaGaGGGaaAGGGGaG',
    '...#aAAGGaaaaaGGGGGGG',
    '...##aGaAGGaGGGGGGGGG',
    '.####GaGGGFFKKKKKFGGG',
    '##AaAGGGGFKKKKKKKKKFF',
    '.#aAAGGGFKKKKKKKKKKKK',
    '.##aGGGGFKKKKKKKKKKKK',
    '..##GaGGFKKKKKKKKKKKK',
    '...#aGGGFKKKKKKKKKKKK',
    '..##GGGGFFKKKKKKKKKKK',
    '.##GaAGGFFKKKKKKKKKKK',
    '##aaAGGaGGGFFKKKKKKKK',
    '#aAaaGGGaGGGGGFFGGFFF',
    '####GGaGGAGGaGaaGGGaa',
    '...#FaaGAaGaGaAAGGGAG',
    '..##aAGAaGGGaAGGGGGaG',
    '..#aGGaaGFGaGGGGGGGGG',
    '..###aaGFFGaGFFGGGFGG',
    '....#aGGFFGaGFFGFGFFG',
    '...##GGFFFGGGFGFFFaaG',
    '...###FFFGGGGFFGGaAGG',
    '.....##FFGaGFFFGaAGGF',
    '......#FGaGFFKFGaGGFF',
    '......##GGFKKFFaGGFFK',
    '......####K###FGGFFKK',
    '.........###.#FFFKK##',
    '.............##FKK##.',
    '..............####...'
  ];
  const bough = [
    '....###.........', '...##c#.........', '...#cy#.........',
    '...#cy##....##..', '...#ygg#...#c#..', '...##yg##.##y#..',
    '##..#gyy###yg#..', '#c###hyyyyyg##..', '#gcyggggyygg#...',
    '##gyyyyggggg##..', '.##gggghggyyg##.', '..####hhghgyyg##',
    '.....#####hgygg#', '.........######.'
  ];
  const vine = [
    '....#####.........', '..###AGG##........', '.##aaGGFG##.......',
    '.#aGG###GF#.......', '##aF##.#GF#.....##', '#aGG#..#FG#...##a#',
    '#aG##..####..##aG#', '#FG#........##GaG#', '#FG##.......#aGG##',
    '##GF##.....##GGF#.', '.#aGG###..##GGF##.', '.##aaGG####aGGF#..',
    '..##GGaaGaGGGF##..', '...###FGGGGFF##...', '.....###FFF###....',
    '.......#####......'
  ];
  const berry = ['.###.', '#tpr#', '#rrR#', '#rRm#', '.###.'];
  const tusk = ['##....', '#w#...', '#lc#..', '#lwc#.', '#slwc#', '.####.'];

  function briar({pair, put, beat, face, expression, lifted, bob}) {
    pair(vine, 33, 26 + lifted, beat);
    pair(bough, 27, 5 + bob);
    pair(leaves, 21, 13);
    pair(berry, 20, 20 + bob);
    pair(berry, 18, 24 + bob);
    pair(tusk, 11, 31 + bob);
    face(21 + bob, 'cy');
    put(['.######.', '##aaGG##', '.#GGFF#.', '..####..'], -3, 28 + bob);
    expression(['#..........#', '###......###', '..########..'], 33 + bob);
  }

  // Duskwing
  const wing = [
    '.....#####...............',
    '...###VVv####............',
    '..##VvLLLLvv###..........',
    '.##vvLSSSSLLvv###........',
    '.#vLLSmmmmSSLLvv##.......',
    '##vLSmrppprmSSLLv##......',
    '#vLSmrpptppRLSLLLv##.....',
    '#vLmrpptpprrLSmrLLv##....',
    '#LSrpppprrrrLSmpmLLv##...',
    '#LSrpprrrrrRLSmptmLLv##..',
    '##SrprrrrrRRLSmptpmLLv##.',
    '.#SrrrrrrRmLLSmptrpmLLv##',
    '.#SrrRrrRmmLLSmprrrmLLvv#',
    '.#mRRmRmMmLLLSmrrrrRmLLL#',
    '##MmMMMMLSLLSmrrrrrRmLLL#',
    '#MSSSSSSSSSSmRRRmrrRmLLL#',
    '###MMMMMSSSmRmMMmRRRmLLS#',
    '..######SSMMMmSLMmRmmLLS#',
    '.......##SSSLSLLSMMmLLSS#',
    '........########SSSLLSS##',
    '...............###SSSS##.',
    '.................######..'
  ];
  const batEar = [
    '.####.........', '##Vv###.......', '#VvvvL###.....', '#vLSSSvv##....',
    '#vSmrrSLv##...', '#vSrptrmLv##..', '#LmrptprmLv##.', '#LmrptprrSLv##',
    '##SrrppRmmLLv#', '.#SmrrRmmLLLS#', '.##SmrmmLLLS##', '..##SmSLLLS##.',
    '...##SSLLS##..', '....######....'
  ];
  const bat = [
    '.........########', '.......###VVVvvvv', '......##vvvLLLLLL',
    '.....##vvvLLLLLLL', '....##vvLLLLLLLLL', '...##vvLLLLLLLLLL',
    '...#vvLLLLLLLLLLL', '..##vLLLLLLSSSSLL', '..#vLLLLLSSSSSSSS',
    '.##vLLLLSSMMMMMMS', '.#vLLLLSSMMMMMMMM', '##LLLLSSMMMMMMMMM',
    '#vLLLLSMMMMMMMMMM', '#vLLLLSMMMMMMMMMM', '#LLLLLSMMMMMMMMMM',
    '##LLLLSSMMMMMMMMM', '.#LLLvLLSSMMMMMML', '##LLvLLLLLSSLLLvV',
    '#LvLLvLLvLLLLLvvV', '##LLLLLvLLLLLLvvv', '.###LLvLLvLLLLvvv',
    '...##LLLLLLvvvLLL', '...#LLLLLLLLLLLLL', '..##LLLSSLLLLLLLL',
    '..#####SSSSSLLLSS', '......##MMSSSSSSS', '.......#SLSSSMMMM',
    '......##LvLLSLLSS', '......########LLv', '..........######v',
    '..............###'
  ];
  const cape = [
    '......###########',
    '....###MMSLLLvLLL',
    '...##SSMMSSLLvvvL',
    '..##SSMMmMMSSLLSL',
    '..#MSSMmrrmMMSSSS',
    '.##MMmrrRrrmMMSSS',
    '.#SMmrRmmRrrmMMMM',
    '.#MmrrmMMmRrrrmmm',
    '##MmrmMSSMmRrrRRm',
    '#MmmmMSLSSMmRRRmm',
    '#######SSLSSMmMM#',
    '......###MMM#####',
    '........#####....'
  ];
  const necklace = [
    '##...............', '#y##.............', '#cyg###..........',
    '.##cygg###....###', '...##cyygg####wcy', '.....###cyyyy#cyy',
    '........#####gypp', '............#yyrr', '.............#gyR',
    '..............###'
  ];
  function dusk({pair, put, beat, face, expression, bob, lifted}) {
    pair(wing, 35, 15 + lifted, beat);
    pair(batEar, 22, 6 + bob);
    pair(cape, 17, 35);
    pair(bat, 17, 10);
    pair(necklace, 17, 36);
    face(19 + bob, 'tp');
    put(['.####.', '#pppr#', '.#RR#.', '..##..'], -2, 26 + bob);
    expression(['#............#', '###........###', '.############.',
      '.#ww#rrrr#ww#.', '.#lw#rrrr#wl#.', '..#l#....#l#..', '...#......#...'], 30 + bob);
  }

  // Glacier Fang
  const crystal = [
    '...##.............', '..#w##............', '..#wi##...........',
    '..#wii##..........', '..#Iiij##.........', '##IiijjB#.........',
    '#wIijjBB##........', '#IijjBBbB##.......', '##IjBBbBBj##......',
    '.#ijBbbBjji##.....', '.##jBbBjjiIj##....', '..##bBjjiiIjB##...',
    '...##BjiiIjBBb##..', '....##jijjBBbbN##.', '.....##jjBBbbNNN##',
    '......##BBbbNNN###', '.......########...'
  ];
  const tigerEar = [
    '..######....', '.##wwII###..', '##wIiiijj##.', '#IijBBBbij##',
    '#ijBBsllsbi#', '#jBbsllssbb#', '#Bbsllssbb##', '##bslsbbb##.',
    '.##bsbbb##..', '..######....'
  ];
  const tiger = [
    '...........#########', '.......#####IIIIiiii', '......##IIiiiijjBBbb',
    '.....##IiiijjjjjBBbb', '....##IiiijjjjjjjBBb', '...##IiiijjjjjjjjjBB',
    '...#IiiijjBBbBBjjjjB', '..##IijjjjjBbBBjjjjB', '..#IijjBBBBjjBBjjjjj',
    '.##IjBBbbbBBBjjjjjjj', '.#IijjjjbbbbbBjjjjjj', '.#iiijjjjjjjjjjjjjjj',
    '##IijjjjBBBBBjjjjjjj', '#IijBBBBBbbbBBjjjjjj', '#jjjBbBBbjjjjjjjjjjj',
    '##Bjiiijjjjjjjjjjjji', '.#biIwwIiiiijjjjjjii', '##IwwwwwIIiiijjjjiiI',
    '#IwwwwwwwwwIIiiiiIIw', '##llwwwwwwwwwwwwwwww', '.##llwwwwwwwwwwwwwww',
    '..##llwwIwwwwwwwwwww', '.##lllwwwIIwwwwwwwww', '##lsllwwwllwwwwwwwww',
    '####sslwwllwwwwwwwww', '...##sllllllwwwwwwww', '....##sslllllwwwwwww',
    '...##bssllllllwwwwww', '...#####ssllllllwwww', '.......##bssllllllll',
    '........###bssssssss', '..........####bbbbbb', '.............#######'
  ];
  const saber = [
    '######', '#cwww#', '#cwwl#', '#cwwl#', '#cwl##',
    '#cwl#.', '#cw##.', '#wl#..', '##l#..', '.##...'
  ];
  function glacier({pair, put, beat, face, expression, bob, lifted}) {
    pair(crystal, 30, 19 + lifted, beat);
    pair(crystal, 28, 26 + lifted, beat);
    pair(tigerEar, 20, 12 + bob);
    pair(tiger, 20, 13);
    face(22 + bob, 'pr');
    put(['.######.', '#bNNNNN#', '##NNNN##', '.######.', '...##...'], -3, 29 + bob);
    expression(['.....##.....', '##..####..##', '.###....###.'], 34 + bob);
    pair(saber, 11, 35 + bob);
    pair(['.b..b.', '...b..'], 14, 33 + bob);
  }

  // Solaris
  const fire = [
    '##......................',
    '#c##....................',
    '#cyy###.................',
    '##cyyyg###..............',
    '.#cyyyyggg###...........',
    '.##cyYyygfffg###........',
    '..#cyYYyyygfffg##.......',
    '..##yYYYyyygfffg##......',
    '...#fgyYcYyyygffdg#.....',
    '.####fgYcYYyyygffdg##...',
    '##cyyyygYcYYyoygffdg##..',
    '.#cyyyyygYcYyyoygffdg##.',
    '.##cyYYyygYcyyyogfffdD##',
    '..##cyYYyyYYyYYogfffdD##',
    '...#gyYYyyoyYyogffffdD##',
    '...##gyYYyyoyogffggfdD##',
    '....##gyyyogffdfgYyfdD##',
    '..####fffgffddfgYyffdD##',
    '.##cyygffdddffgYygffddD#',
    '..#cyYyygffgYYyogffddD##',
    '..##fgyYYYYyyogfffddD##.',
    '...###fgggggffffddD###..',
    '.....###ffffddddD###....',
    '.......###########......'
  ];
  const dragonHorn = [
    '##............', '#c#...........', '#cy##.........',
    '#cyy##........', '#cygy###......', '##ygggy###....',
    '.#ygghggoy###.', '.##ghggoycyy##', '..##ggoyyyggg#',
    '...###yggggh##', '.....#######..'
  ];
  const sun = [
    '..........########', '.......####YYyyyyy', '.....###YYyyyyoooo',
    '....##YYyyoooooooo', '...##Yyyoooooooooo', '...#Yyyoooggggggoo',
    '..##Yyooggggggyygg', '..#Yyogffgggggggyy', '.##yogffdddfffggoo',
    '.#yogffdddddffffoo', '##ogffddddddfffooo', '#yogffdddddfffoooo',
    '#yogffdddddfffoooo', '##ggffdddddfffoooo', '##gffdddddfffooooo',
    '.#ofdddddfffoooyyy', '.##fdddfffoooyyyyy', '##yfddfffooyyycccc',
    '#yyofffooyyycccccc', '##yyogoyyyyccccccc', '.##yyogyyccccccccc',
    '..##yooyyccccccccc', '...#fooyyycccccccc', '..##dfooyycccccccc',
    '..###dfooyyyyyyyyy', '....##ffooyyyyyyyy', '.....##dfooooyyyyy',
    '......##Dffooooooo', '.......##Ddddfffff', '........###DDddddd',
    '........##Ddgggyyy',
    '.........##Dgggyyy',
    '..........##Dgggyy',
    '...........##Dhggg',
    '............######'
  ];
  const whisker = [
    '####.............', '#yy#.............', '#oy##............',
    '##yo##...........', '.##yo####....####', '..##gyyy######cyy',
    '...###oyyyyyyyo##', '.....###ggg####..', '.......#####.....'
  ];
  function solar({pair, put, beat, face, expression, bob, lifted}) {
    pair(fire, 35, 12 + lifted, beat);
    if (lifted <= 0) {
      pair(['.w.', 'www', '.w.'], 29, 20 + lifted, beat);
    }
    pair(dragonHorn, 23, 7 + bob);
    pair(sun, 18, 13);
    pair(whisker, 25, 29 + lifted);
    face(20 + bob, 'Iu');
    put(['##....##', '.##..##.'], -3, 30 + bob);
    expression(['#............#', '##############', '.#ww#mmmm#ww#.',
      '..#l#rrrr#l#..', '...#rrrrrr#...', '....######....'], 34 + bob);
  }

  const frames = new Map();
  function frame(level, phase, state) {
    const canvas = document.createElement('canvas');
    canvas.width = 74;
    canvas.height = 54;
    const ctx = canvas.getContext('2d');
    ctx.translate(37, 3);
    const hurt = state === 'hurt', charge = state === 'charge';
    const bob = hurt ? 2 : charge ? -1 : phase >= 2 ? 1 : 0;
    const wing = [-1, 0, 1, 0][phase];
    const lifted = charge ? -3 : hurt ? 3 : wing;
    const beat = col => Math.round((charge ? -4 : wing * 4) * Math.max(0, 1 - col / 14));
    const jewel = ['uU', 'pr', 'ij', 'or'][level];

    function put(rows, x, y, flip = false, sweep, tint = '') {
      for (let j = 0; j < rows.length; j++) {
        const line = rows[j];
        for (let i = 0; i < line.length; i++) {
          let key = line[i];
          if (key === '.') continue;
          if (key === 'x') key = jewel[0];
          if (key === 'z') key = jewel[1];
          if (tint && (key === 'c' || key === 'y')) key = tint[key === 'y' ? 1 : 0];
          ctx.fillStyle = palette[key];
          ctx.fillRect(x + (flip ? line.length - i - 1 : i),
            y + j + (sweep ? sweep(i) : 0), 1, 1);
        }
      }
    }
    function pair(rows, offset, y, sweep, shift = 0, tint = '') {
      put(rows, shift - offset, y, false, sweep, tint);
      put(rows, shift + offset - rows[0].length, y, true, sweep, tint);
    }
    function face(y, tint) {
      pair(hurt ? wince : eye, 12, y, null, 1, charge ? 'wy' : tint);
      if (charge) pair(['.p..', 'prrr', '.Rr.'], 16, y + 6, null, 1);
    }
    function expression(mouth, y) {
      const rows = hurt ? surprise : charge ? roar : mouth;
      put(rows, 1 - rows[0].length / 2, y);
    }

    [briar, dusk, glacier, solar][level]({put, pair, face, expression, bob, beat, lifted});
    pair(crown, 14, 0);
    if (charge) {
      pair(['.cc..', '.yy..', '..gg.', '...g.'], 29, 3 + wing);
      pair(['yy.', '.gg'], 32, 7 - wing);
    }
    if (!hurt && (phase === 1 || charge)) put(shine, -10, 9);
    if (charge && phase >= 2) put(shine, 7, 4);
    return canvas;
  }

  window.drawBoss = function (ctx, levelIndex, x, y, size, t, facing = 1, state = 'idle') {
    const phase = Math.floor(t * (state === 'charge' ? 13 : 7)) % 4;
    const key = `${levelIndex}/${state}/${phase}`;
    if (!frames.has(key)) frames.set(key, frame(levelIndex, phase, state));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(facing * size / 48, size / 48);
    ctx.drawImage(frames.get(key), -37, -27);
    ctx.restore();
  };
})();
