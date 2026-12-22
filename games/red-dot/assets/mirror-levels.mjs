// © Gery Gerena — https://ggerena.cl
const reflectionWin={es:'¡El reflejo no engañó a nadie… salvo al gato!',en:'The reflection fooled nobody… except the cat!',pt:'O reflexo não enganou ninguém… só o gato!',ja:'かがみに だまされたのは ねこ だけ！'};
const floor={id:'floor',kind:'floor',x:0,w:200,y:0};
const room=level=>({theme:'window',win:reflectionWin,...level});

export const MIRROR_CHAPTER={code:4,name:{es:'La casa de los reflejos',en:'The House of Reflections',pt:'A casa dos reflexos',ja:'かがみの おうち'}};

export const MIRROR_LEVELS=[
  room({
    code:25,top:-262,start:100,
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
    code:26,top:-266,start:100,
    name:{es:'La pared que recuerda',en:'The Wall That Remembers',pt:'A parede que lembra',ja:'おぼえている かべ'},
    goal:{
      es:'Toca una franja brillante y suelta el láser: la marca queda un momento y el gato la sigue.',
      en:'Touch a glowing stripe and let go of the laser: the mark stays for a moment and the cat follows it.',
      pt:'Toque numa faixa brilhante e solte o laser: a marca fica um instante e o gato a segue.',
      ja:'ひかる しまに さわって レーザーを はなそう。すこしの あいだ あとが のこり、ねこが おいかける。',
    },
    stripes:[
      {x:118,y:-60,w:48,h:18},
      {x:10,y:-132,w:46,h:18},
      {x:118,y:-200,w:48,h:18},
      {x:66,y:-234,w:48,h:18},
    ],
    plats:[
      floor,
      {id:'s1',kind:'shelf',x:120,w:44,y:-36},
      {id:'s2',kind:'shelf',x:64,w:40,y:-72},
      {id:'s3',kind:'shelf',x:12,w:42,y:-106},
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
];
