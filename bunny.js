// Skyhop's rabbit. One unit on the sprite grid is 1/46 of its standing height.
(() => {
  const ink = {
    '#': '#192042', v: '#8891d2', s: '#bec8f6',
    l: '#e4e9ff', w: '#fffefa', c: '#fff6df',
    p: '#ff8eaa', P: '#f9618d', t: '#ffc4c4',
    e: '#10162f', b: '#3a4980',
    r: '#ff354a', R: '#c21843', d: '#801c47', a: '#ff8164', y: '#ffcc8c'
  };

  const ear = [
    '...####...',
    '..######..',
    '.##cwwl##.',
    '.##wwll##.',
    '##wwtPpl##',
    '##wtpppl##',
    '##wtpppl##',
    '##wtpppl##',
    '##wtppPl##',
    '##wtppPl##',
    '##wtppPl##',
    '##wtppPl##',
    '##ltppPl##',
    '##ltppPs##',
    '##ltpPPs##',
    '##ltpPPs##',
    '##lsssss##',
    '##llllll##',
    '.##llll##.'
  ];

  const face = [
    '.............###................',
    '..........#####w#####...........',
    '.......####cwwwcwwww####........',
    '.....###cwwwwwwwwwwwwww###......',
    '....##cwwwwwwwwwwwwwwwwww##.....',
    '...##cwwwwwwwwwwwwwwwwwwww##....',
    '...##wwwwwwwwwwwwwwwwwwwww##....',
    '..##lwwwwwwwwwwwwwwwwwwwwww##...',
    '..##lwwwwwwwwwwwwwwwwwwwwww##...',
    '.##llwwwwwwwwwwwwwwwwwwwwwww##..',
    '.##llwwwwwwwwwwwwwwwwwwwwwwwl##.',
    '##sllwwwwwwwwwwwwwwwwwwwwwwwl##.',
    '##sllwwwwwwwwwwwwwwwwwwwwwwwll##',
    '##ssllwwwwwwwwwwwwwwwwwwwwwwll##',
    '##ssllwwwwwwwwwwwwwwwwwwwwwwls##',
    '.##ssllwwwwwwwwwwwwwwwwwwwwlls##',
    '.##vsslllwwwwwwwwwwwwwwwwllls##.',
    '..##vsssllllwwwwwwwwwwllllss##..',
    '...###vsssssslllllllllssss###...',
    '.....####vssssssssssssv####.....',
    '........###############.........'
  ];
  const eye = [
    '.eee.',
    'eeeee',
    'ewwee',
    'ewwee',
    'eeeee',
    'eebbe',
    '.eee.'
  ];
  const cheek = ['.tttt.', 'pppppp', 'phphtp', '.tttt.'];
  const smile = ['..###..', '...#...', '#..#..#', '.##.##.'];
  const surprise = ['.##.', '#RR#', '#at#', '.##.'];

  const chest = [
    '.....############....',
    '...###wwwwwwwwww###..',
    '..##sllwwwwwwwwww##..',
    '.##slllwwwwwwwwwww##.',
    '.##slllwwwwwwwwwww##.',
    '##vslllwwwwwwwwwww##.',
    '##vslllwwwwwwwwwwl##.',
    '##vsslllwwwwwwwwll##.',
    '##vsssllllwwwwwlll##.',
    '.##vsssslllllllls##..',
    '..##vvssssssssss##...',
    '...#####vvvvv####....',
    '.......######........'
  ];
  const foot = [
    '...#####...',
    '..##lwww##.',
    '.##lwwwww##',
    '.#slwwwww##',
    '.##ssllls##',
    '..########.'
  ];
  const arm = [
    '..#####..',
    '.##cwww#.',
    '##lwwww##',
    '##lwwww##',
    '##slll##.',
    '.##ss##..',
    '..####...'
  ];
  const tail = [
    '...####..',
    '.###ww##.',
    '##cwwww##',
    '##lwwwwl#',
    '#sllwwll#',
    '##sslls##',
    '.##sss##.',
    '..#####..'
  ];
  const collar = [
    '...######..............',
    '..##ayayr###########...',
    '.##arrrrrrrryyyyaaar#..',
    '.##rrrRRrrrrrrrrrrrR##.',
    '##RrrrrrRRRRrrrrrRRR##.',
    '##dRRrrrrrrrrrrrrRR##..',
    '.###dRRRRRRRRRRRd###...',
    '...####ddddddd####.....',
    '......#########........'
  ];
  const ribbon = [
    '########################',
    '##aaaaarrrrrrrraaaaarra#',
    '.#rrrrrrrrrrrrrrrrrrrrr#',
    '..#rrrrrrrrrrRrrrrrrrrr#',
    '..#rrrRRRRRRRRRrrrRRRRR#',
    '.#RRRRRRRRddRRRRRRddddd#',
    '##dddddddddddddddd######',
    '##################......'
  ];
  const tip = [
    '...########',
    '..##arrrRR#',
    '.##arrRRR##',
    '.#rrRRRdd#.',
    '#RRRddd##..',
    '#######....'
  ];

  const sprites = new Map();
  function render(pose, phase, closed) {
    const sprite = document.createElement('canvas');
    sprite.width = 62;
    sprite.height = 54;
    const ctx = sprite.getContext('2d');
    ctx.translate(36, 5);
    function stamp(rows, x, y, shift, wave) {
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '.') continue;
          ctx.fillStyle = ink[row[i]];
          ctx.fillRect(x + i + (shift ? shift(j) : 0), y + j + (wave ? wave(i) : 0), 1, 1);
        }
      }
    }

    const up = pose === 'jump', down = pose === 'fall', squat = pose === 'squish';
    const bob = squat ? 4 : up ? -1 : phase === 2 || phase === 3 ? 1 : 0;
    stamp(tail, -18, 37 + (squat ? 1 : up ? -2 : -bob));
    stamp(chest, -11, 32 + (squat ? 1 : 0));
    stamp(foot, up || squat ? -13 : -11, up ? 37 : 40);
    stamp(foot, up || squat ? 3 : 1, down ? 38 : 40);
    stamp(arm, down ? -16 : up ? -10 : -9, down ? 31 : 35 + Math.floor(bob / 2));
    stamp(arm, down ? 9 : up ? 8 : 4, down ? 30 : up ? 31 : 34 + Math.floor(bob / 2));

    const flutter = i => Math.round((down ? -7 : up ? 7 : -2) * (1 - i / 23)
      + Math.sin(i / 4 - phase * Math.PI / 2) * (i < 19 ? 1.5 : .5));
    stamp(tip, -24, 36 + bob, null, i => Math.round(flutter(i + 6) * .6));
    stamp(ribbon, -33, 30 + bob, null, flutter);
    stamp(collar, -12, 31 + bob);

    const spread = up ? 7 : squat ? 8 : down ? 1 : phase < 2 ? 3 : 4;
    const tilt = (row, angle) => Math.round((1 - Math.max(0, row - 4) / 14) * angle);
    stamp(ear, -12, 1 + bob, j => tilt(j, -spread));
    stamp(ear, 2, bob, j => tilt(j, up ? -3 : spread - 1));
    stamp(face, -16, 13 + bob);
    stamp(cheek, -12, 26 + bob);
    stamp(cheek, 8, 26 + bob);
    stamp(down ? surprise : smile, down ? 0 : -2, 25 + bob);
    for (const x of [-7, 5]) {
      stamp(closed || squat ? ['.###.', '##.##'] : eye, x, (closed || squat ? 23 : 19) + bob);
    }
    return sprite;
  }

  window.drawBunny = function (ctx, x, y, height, time, pose = 'idle', facing = 1) {
    const phase = Math.floor(time * 6) % 4;
    const closed = pose === 'idle' && (time + 1) % 3.6 < .14;
    const key = `${pose}/${phase}/${closed}`;
    if (!sprites.has(key)) sprites.set(key, render(pose, phase, closed));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    const pixel = height / 46;
    ctx.scale(facing * pixel, pixel);
    ctx.drawImage(sprites.get(key), -36, -51);
    ctx.restore();
  };
})();
