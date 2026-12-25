// © Gery Gerena — https://ggerena.cl
const reflectionWin={es:'¡El reflejo no engañó a nadie… salvo al gato!',en:'The reflection fooled nobody… except the cat!',pt:'O reflexo não enganou ninguém… só o gato!',ja:'かがみに だまされたのは ねこ だけ！'};
const floor={id:'floor',kind:'floor',x:0,w:200,y:0};
const room=level=>({theme:'window',win:reflectionWin,...level});

export const MIRROR_CHAPTER={code:4,name:{es:'La casa de los reflejos',en:'The House of Reflections',pt:'A casa dos reflexos',ja:'かがみの おうち'}};

export const MIRROR_LEVELS=[
  room({
    code:25,top:-262,start:100,fish:{on:'side',x:8},
    name:{es:'Espejito, espejito',en:'Mirror, Mirror',pt:'Espelho, espelho meu',ja:'かがみよ かがみ'},
    goal:{
      es:'El vidrio tapa una repisa. Apunta al espejo inclinado: el punto rojo aparecerá al otro lado.',
      en:'Glass covers one shelf. Aim at the tilted mirror: the red dot will show up on the other side.',
      pt:'O vidro cobre uma prateleira. Mire no espelho inclinado: o ponto vermelho aparece do outro lado.',
      ja:'ガラスの おくの たなは ねらえない。ななめの かがみを てらすと あかい てんが むこうに でるよ。',
    },
    mirror:{x:36,y:-150,w:60,h:38,skew:8,to:'s4',glass:{x:132,y:-166,w:62,h:33}},
    plats:[
      floor,
      {id:'s1',kind:'shelf',x:120,w:44,y:-34},
      {id:'s2',kind:'shelf',x:60,w:40,y:-68},
      {id:'side',kind:'shelf',x:0,w:26,y:-100},
      {id:'s3',kind:'shelf',x:110,w:40,y:-102},
      {id:'s4',kind:'shelf',x:140,w:44,y:-136},
      {id:'s5',kind:'shelf',x:96,w:40,y:-170},
      {id:'s6',kind:'shelf',x:44,w:44,y:-204},
    ],
    items:[
      {kind:'mug',on:'s1',x:34},
      {kind:'plant',on:'s3',x:8},
      {kind:'treat',on:'s4',x:28},
      {kind:'goal',look:'bird',on:'s6',x:10},
    ],
  }),
  room({
    code:26,top:-266,start:100,fish:{on:'side',x:8},shutter:'s5',
    name:{es:'La pared que recuerda',en:'The Wall That Remembers',pt:'A parede que lembra',ja:'おぼえている かべ'},
    goal:{
      es:'Una persiana cierra el paso: toca la franja brillante y apaga el láser. El gato seguirá la marca.',
      en:'A shutter blocks the way: touch the glowing stripe and turn off the laser. The cat will follow the mark.',
      pt:'Uma persiana fecha o caminho: toque na faixa brilhante e apague o laser. O gato vai seguir a marca.',
      ja:'シャッターが じゃまを している。ひかる しまを てらして レーザーを けそう。ねこが あとを おいかけるよ。',
    },
    stripes:[
      {x:118,y:-60,w:48,h:18},
      {x:10,y:-132,w:46,h:18},
      {x:118,y:-188,w:48,h:18},
      {x:66,y:-234,w:48,h:18},
    ],
    plats:[
      floor,
      {id:'s1',kind:'shelf',x:120,w:44,y:-36},
      {id:'s2',kind:'shelf',x:64,w:40,y:-72},
      {id:'s3',kind:'shelf',x:12,w:42,y:-106},
      {id:'side',kind:'shelf',x:0,w:24,y:-146},
      {id:'s4',kind:'shelf',x:66,w:40,y:-140},
      {id:'s5',kind:'shelf',x:120,w:44,y:-174},
      {id:'s6',kind:'shelf',x:68,w:44,y:-208},
    ],
    items:[
      {kind:'books',on:'s2',x:8},
      {kind:'frame',on:'s5',x:34},
      {kind:'treat',on:'s3',x:12},
      {kind:'goal',look:'bird',on:'s6',x:12},
    ],
  }),
  room({
    code:27,top:-298,start:100,fish:{on:'side',x:8},
    name:{es:'La huella de luz',en:'The Light Trace',pt:'A marca de luz',ja:'ひかりの あしあと'},
    goal:{
      es:'Apunta al espejo y levanta el dedo. ¡La pared recuerda el reflejo!',
      en:'Aim at the mirror and let go of the laser. The wall remembers the reflection!',
      pt:'Aponte para o espelho e solte o laser. A parede lembra o reflexo!',
      ja:'かがみを てらして レーザーを はなそう。かべが かがみの てんを おぼえているよ！',
    },
    mirror:{x:24,y:-157,w:44,h:30,skew:6,to:'s4',glass:{x:124,y:-166,w:60,h:33}},
    stripes:[
      {x:42,y:-46,w:44,h:12},
      {x:132,y:-148,w:44,h:12},
    ],
    plats:[
      floor,
      {id:'s1',kind:'shelf',x:42,w:44,y:-34},
      {id:'s2',kind:'shelf',x:100,w:44,y:-68},
      {id:'s3',kind:'shelf',x:74,w:42,y:-102},
      {id:'s4',kind:'shelf',x:132,w:44,y:-136},
      {id:'s5',kind:'shelf',x:78,w:44,y:-170},
      {id:'s6',kind:'shelf',x:24,w:44,y:-204},
      {id:'side',kind:'shelf',x:0,w:20,y:-240},
      {id:'s7',kind:'shelf',x:82,w:48,y:-238},
    ],
    items:[
      {kind:'mug',on:'s2',x:9},
      {kind:'treat',on:'s5',x:16},
      {kind:'goal',look:'bird',on:'s7',x:24},
    ],
  }),
  room({
    code:28,top:-358,start:100,fish:{on:'side',x:8},
    name:{es:'Cuando apagas la luz',en:'When You Turn Off the Light',pt:'Quando você apaga a luz',ja:'ひかりを けすとき'},
    goal:{
      es:'¡La luz asusta al pajarito! Deja una marca con el espejo y apaga el láser.',
      en:'The light scares the little bird! Leave a mark with the mirror and turn off the laser.',
      pt:'A luz assusta o passarinho! Deixe uma marca com o espelho e apague o laser.',
      ja:'ひかりが ことりを こわがらせる！かがみで あとを のこして レーザーを けそう。',
    },
    mirror:{x:24,y:-190,w:44,h:30,skew:6,to:'s5',glass:{x:122,y:-200,w:60,h:33}},
    shutter:'s5',
    stripes:[
      {x:130,y:-182,w:44,h:12},
    ],
    plats:[
      floor,
      {id:'s1',kind:'shelf',x:118,w:44,y:-34},
      {id:'s2',kind:'shelf',x:60,w:44,y:-68},
      {id:'s3',kind:'shelf',x:104,w:44,y:-102},
      {id:'s4',kind:'shelf',x:74,w:44,y:-136},
      {id:'s5',kind:'shelf',x:130,w:44,y:-170},
      {id:'s6',kind:'shelf',x:76,w:44,y:-204},
      {id:'s7',kind:'cushion',x:24,w:40,y:-238},
      {id:'side',kind:'shelf',x:0,w:20,y:-270},
      {id:'s8',kind:'shelf',x:78,w:48,y:-298},
    ],
    items:[
      {kind:'mug',on:'s2',x:9},
      {kind:'treat',on:'s6',x:16},
      {kind:'goal',look:'bird',on:'s8',x:24},
    ],
  }),
];
