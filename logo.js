// The wordmark lives on its own pixel grid so the outlines stay sharp at any scale.
(() => {
  const canvas = document.getElementById('wordmark');
  const ctx = canvas.getContext('2d');
  const navy = '#12214e';
  const letters = [
    [ // S
      '..#########.',
      '.###########',
      '############',
      '############',
      '####....####',
      '####........',
      '##########..',
      '.##########.',
      '..##########',
      '........####',
      '........####',
      '####....####',
      '############',
      '############',
      '.##########.',
      '..########..',
    ], [ // K
      '####....####',
      '####....####',
      '####...#####',
      '####...####.',
      '####..#####.',
      '####.#####..',
      '#########...',
      '########....',
      '#########...',
      '##########..',
      '####.######.',
      '####..#####.',
      '####...#####',
      '####...#####',
      '####....####',
      '####....####',
    ], [ // Y
      '####....####',
      '####....####',
      '####....####',
      '#####..#####',
      '.####..####.',
      '.##########.',
      '..########..',
      '..########..',
      '...######...',
      '....####....',
      '....####....',
      '....####....',
      '....####....',
      '....####....',
      '....####....',
      '....####....',
    ], [ // H
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '############',
      '############',
      '############',
      '############',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
    ], [ // O
      '..########..',
      '.##########.',
      '############',
      '############',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '####....####',
      '############',
      '############',
      '.##########.',
      '..########..',
    ], [ // P
      '##########..',
      '###########.',
      '############',
      '############',
      '####....####',
      '####....####',
      '####....####',
      '############',
      '############',
      '###########.',
      '##########..',
      '####........',
      '####........',
      '####........',
      '####........',
      '####........',
    ]
  ];
  const wing = [
    'wwwwwww...........',
    'wwwwwwwwwww.......',
    'swwwwwwwwwwwww....',
    '.swwwwwwwwwwwww...',
    '..bswwwwwwwwwwww..',
    '...bbsssswwwwwwww.',
    '...wwwwwwwwwwwwwww',
    '...swwwwwwwwwwwwww',
    '....swwwwwwwwwwwww',
    '.....bbsssswwwwwww',
    '......wwwwwwwwwwww',
    '.......swwwwwwwwww',
    '........sswwwwwwww',
    '..........bbbsssss',
  ];
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const ice = {w:'#fff', s:'#c0ecff', b:'#75b9fa'};
  function wingPixels(draw) {
    for (let i = 0; i < wing.length; i++) {
      for (let j = 0; j < wing[i].length; j++) {
        const color = ice[wing[i][j]];
        if (color) {
          draw(5 + j * 2, 10 + i * 2, color);
          draw(canvas.width - 7 - j * 2, 10 + i * 2, color);
        }
      }
    }
  }
  wingPixels((x,y) => rect(x-3, y-3, 8, 10, navy));
  wingPixels((x,y,color) => rect(x,y,2,2,color));

  const points = [];
  letters.forEach((letter, k) => {
    const x0 = (canvas.width - 164)/2 + 28*k;
    const y0 = [9,7,5,5,7,9][k];
    const solid = (row, col) => letter[row]?.[col] === '#';
    letter.forEach((line, row) => {
      for (let col = 0; col < line.length; col++) {
        if (solid(row, col)) {
          const first = !solid(row-1,col), last = !solid(row+1,col);
          points.push([x0+col*2, y0+row*2, row, k < 3, first, last, !solid(row,col-1)]);
        }
      }
    });
  });
  for (const [x,y] of points) rect(x-4,y-4,10,16,navy);
  for (const [x,y,,, ,last] of points) if (last) rect(x,y+3,2,5,'#294183');
  for (const [x,y,row,blue,first,last,left] of points) {
    const color = blue ? (row<8 ? '#fff' : row<12 ? '#e7faff' : '#c5efff')
                       : (row<8 ? '#fff367' : row<12 ? '#ffd338' : '#ffba27');
    rect(x,y,2,2,color);
    if (first) rect(x,y,2,1,blue?'white':'#fffed2');
    if (left) rect(x,y,1,2,blue?'#fff':'#fff19c');
    if (last) rect(x,y,2,2,blue?'#80c8f6':'#ff8a27');
  }
})();
