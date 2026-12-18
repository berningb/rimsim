// 28px inventory and world icons. Outline the combined mask so seams stay thin.
const colors = {
  k:'#241827', b:'#572739', c:'#914335', d:'#cf733e', e:'#ffb75d',
  f:'#ffed9e', w:'#fffbe1', s:'#38405b', t:'#617895', u:'#9ebed0',
  v:'#d6f6ff', r:'#c42942', p:'#fa5346', h:'#ff9880', a:'#ffe2bf',
}

export function lootArt(key) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 28
  const ctx = canvas.getContext('2d')
  const pixels = new Array(28 * 28)
  function stamp(x, y, rows) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') pixels[(y+j)*28+x+i] = row[i]
      }
    })
  }

  if (key === 'axe' || key === 'hoe') {
    for (let i = 0; i < 20; i++) {
      stamp(3+i, 23-i, [i < 6 ? 'dcbb' : 'edcb'])
    }
    stamp(8,17,['fb','efb','.ecb'])
    if (key === 'axe') {
      stamp(7,2,[
        '.....vw','....vvvu.....ut','...vvvuut...uutb','..vvuuuutttvuuts',
        '.wvuuttuuuvvuuss','wwvuttstuvvuuts','wvvuutttuvuuts',
        'wvvuuuttstuus','.wvvuuttstss','..wvvuuttss','...vvvuuutt',
        '....wvvvuuut','......wwvvvuu','...........vv',
      ])
    } else {
      stamp(14,3,[
        '....vvu','...vuuut','..vuttuut','...tssvuut','....sssuut',
        '.......vut','......vvuut','.....vvuuts','.....vuutts',
        '....vvuutts','....vuuutts','...wvvuuuts','...wwvvvuus','......wwvvv',
      ])
    }
  } else if (key === 'bow') {
    for (let i=0; i<21; i++) {
      stamp(3+i,3+i,['a'])
      stamp(3+i,23-i,['fc'])
    }
    stamp(3,2,['feeeeedcc','defffeedddc','...ccdeeedddc','......ccdeeedc','.........ccdeb'])
    stamp(18,10,['ec','edc','fedc','.eedc','.cedd','..cedd','...ced','...ced','....ed','....ed','....ed','....ed','...dec','...fc'])
    stamp(13,6,['fe','.ccb','.dpcb','..drcb','...dpcb','....def','.....e'])
    stamp(19,2,['...vvv','.vvvvu','vvvuut','..uutt','...ut','...t'])
    stamp(3,19,['..p','.ppc','pprrp','rrrp','crp'])
  } else if (key === 'helmet') {
    stamp(4,3,[
      '.......ffed','.....vvfeduus','...vwvufeduttts','..vwvuufedutttss',
      '.vwvuutfeduttttss','.vvuuttfedtttttss','vvuutttfedtttsssss',
      'vuuttttfeettssssss','ffffffeffeeeeeeddd','eddddddeeddddddccc',
      'utssssseeskkkkkkst','utskkkkedkkkkkkkst','utskkkkedkkkkkkkst',
      'vutskkkedkkkkkkstu','vvuutskedkkkksstut','uvvuuutedsstuuutts',
      '.uvvuuttsuttuttts','.tuvvuttsuttttsss','..ttuvutusuttsss',
      '...sttuutusssss','.....sttsssss','.......sss',
    ])
  } else if (key === 'chest') {
    stamp(2,4,[
      '....ffed........feed','..vvvuffed....deftuuut',
      '.vwvuuttffeeeeddtttttss','vwvuuttssdddddcttuuuttts',
      'vvuuttsvvuuuutttuvuuttts','ffeedcswvvvuuttttsseddcc',
      'edccbstvvvuuttttuutsbbcc','....stvvuutffettuuts',
      '....sttuuutfedttttss','.....sttttuedssttss',
      '.....vuuuttsuutttss','.....suuvvuuutttsss',
      '.....tssstuvutsssst','.....vuuuttstuuutts',
      '.....tuuutttttttsss','.....cddcdffeedcccb',
      '.....bcbbbefbedbbbb','....stttttfeedtttsss',
      '....vuuuuutstuuuttts','...vuuuttts.stttttsss',
      '...feeeeedd.ddddddccc',
    ])
  } else if (key === 'legs') {
    stamp(5,3,[
      '.cddddddfffedddcc','.bccccccfbcdbbbbb','.bbbbbcbfeedbbbbb',
      'vvuutttsttttuuttts','uvvuuttsttuuutttss','tuuvvuttstttttssst',
      'sttuuuttstttssstts','vvuuttts..tuutttss','uuvuutts..ttttttss',
      'tttuutts..stttssss','ssttttss..ssssssss','ffeedddc..eeedddcc',
      'uvvuutts..vuuuttts','vwwvuuts..uvvuutts','uvvuutts..tuuuttss',
      '.tuutts....ttttss','.stttss....stttss','.vuutts....uuttss',
      '.tuutss....ttttss','.suttts....stttss','.feeedc....eeeddc',
    ])
  } else if (key === 'boots') {
    for (const [x,y] of [[14,3],[3,5]]) stamp(x,y,[
      '...vvuuutts','...uuvvutts','...feedddcc','....tuutss',
      '....vvuuts','....uvutts','....tuutss','....vvuuts',
      '....tuutss','....eddccb','....dbecbb','...cddccbb',
      '..vvuutccb','.vwuutttcb','vvuuttsccb','tuutsscccb','bbbbbbbbbb','bbbbb..bbb',
    ])
  } else if (key === 'gloves') {
    for (const [x,y] of [[14,3],[3,6]]) stamp(x,y,[
      '.vvuutttss','.uvvuuttss','..uuvutts','..ttuutss','..feedddc',
      '..edccccc','..vvuutts','.uvvvuutts','vtuuvuutts','usvvuuttss',
      'tsffeedddc','tsvututus','.suutututs','..tsustuts','..ututtutt',
      '..tsustuss','....ts.t',
    ])
  } else if (key === 'grain') {
    for (const [x,y,lean] of [[6,8,1],[20,7,-1],[13,3,0]]) {
      for(let j=0;j<23-y;j++) stamp(x+Math.round(j*lean*.6),y+j,['ed'])
      stamp(x-1,y-1,['.f','ffd','fed','.d'])
      for(let j=0;j<3;j++) {
        stamp(x-3+j*lean,y+2+j*3,['f.....e','ffe..fe','.fedfed','..eddd'])
      }
    }
    stamp(9,16,['..bbccbbb','chhppprrc','.prrrrcc','..bbcbrp','.....b.rp'])
  } else if (key === 'wood') {
    function log(x,y) {
      for(let j=0;j<10;j++) stamp(x+j,y-Math.floor(j*.55),['k','e','d','c','d','c','b','b','k'])
      stamp(x-4,y,['..kkk','.ceeed','cefffed','beedfed','befeded','befdded','.cfeed','..bcc','...k'])
    }
    log(7,15)
    log(15,15)
    log(11,8)
  } else if (key === 'meat') {
    stamp(2,14,['.....wa','....wwaa','...wwaad','..wwaad','.wwaad','wwaad','waaad','..wad','..aaa','...d'])
    stamp(7,3,[
      '........ppppp','......pphhhhppr','.....phhaaaahppr','....phaaapppppprr',
      '...phahppppprrppr','..phahppprrrrhpprb','..phhppprrrrhapprb',
      '.pppppprrrraahprrb','.pppprrrrhaahprrrb','pppprrhaaahpprrrb',
      'ppprhaahppprrrrbb','hppahpppprrrrrbb','ahapppprrrrbbb',
      '.ahpprrrrbbb','..ahrrrbbb','...aabb',
    ])
  }
  const dot = (x,y,color) => {
    ctx.fillStyle = colors[color]
    ctx.fillRect(x,y,1,1)
  }
  pixels.forEach((_,i) => {
    const x = i%28, y = Math.floor(i/28)
    dot(x-1,y,'k')
    dot(x+1,y,'k')
    dot(x,y-1,'k')
    dot(x,y+1,'k')
    dot(x,y+2,'k')
  })
  pixels.forEach((color,i) => dot(i%28,Math.floor(i/28),color))
  return canvas
}
