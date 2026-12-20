// © Gery Gerena — https://ggerena.cl
const floor={id:'floor',kind:'floor',x:0,w:200,y:0};
const name={es:'El sueño del gato',en:'The Cat’s Dream',pt:'O sonho do gato',ja:'ねこの ゆめ'};
const win={es:'¡A la caja gigante! El gato ronca feliz: zzz…',en:'Into the giant box! The cat snores happily: zzz…',pt:'Para a caixa gigante! O gato ronca feliz: zzz…',ja:'きょだい ダンボールで すやすや… zzz'};
const dream=(chapter,level)=>({dream:chapter,name,win,...level});

export const DREAM_LEVELS=[
  dream(0,{
    code:101,theme:'dream1',top:-330,start:100,
    goal:{
      es:'Almohadas flotantes y cojines saltarines: guía al gato hasta la caja de cartón gigante.',
      en:'Floating pillows and bouncy cushions: lead the cat to the giant cardboard box.',
      pt:'Travesseiros flutuantes e almofadas saltitantes: leve o gato até a caixa de papelão gigante.',
      ja:'ふわふわ まくらと ぽよんクッション。きょだい ダンボールまで つれていこう。',
    },
    plats:[
      floor,
      {id:'c1',kind:'cushion',x:30,w:34,y:-12},
      {id:'p1',kind:'pillow',x:96,w:40,y:-70},
      {id:'p2',kind:'pillow',x:150,w:40,y:-110},
      {id:'p3',kind:'pillow',x:84,w:40,y:-148},
      {id:'c2',kind:'cushion',x:20,w:34,y:-160},
      {id:'p4',kind:'pillow',x:70,w:40,y:-220},
      {id:'p5',kind:'pillow',x:130,w:40,y:-256},
      {id:'top',kind:'pillow',x:64,w:56,y:-292},
    ],
    items:[
      {kind:'yarn',on:'p2',x:30},
      {kind:'treat',on:'p5',x:30},
      {kind:'goal',look:'bigbox',on:'top',x:28},
    ],
  }),
  dream(1,{
    code:102,theme:'dream2',top:-330,start:100,
    goal:{
      es:'¡Vuelo de superhéroe! Algunas almohadas flotan de lado a lado: salta cuando estén cerca.',
      en:'Superhero flight! Some pillows drift side to side: jump when they come close.',
      pt:'Voo de super-herói! Alguns travesseiros flutuam de um lado para o outro: pule quando estiverem perto.',
      ja:'ヒーローの そらとぶ ゆめ！ ゆれる まくらは ちかづいたら ジャンプ。',
    },
    plats:[
      floor,
      {id:'p1',kind:'pillow',x:120,w:40,y:-36},
      {id:'m1',kind:'pillow',x:60,w:34,y:-72,slide:30,period:6},
      {id:'p2',kind:'pillow',x:0,w:36,y:-108},
      {id:'p3',kind:'pillow',x:60,w:40,y:-144},
      {id:'m2',kind:'pillow',x:120,w:34,y:-180,slide:30,period:7,phase:1},
      {id:'p4',kind:'pillow',x:150,w:40,y:-216},
      {id:'p5',kind:'pillow',x:86,w:40,y:-252},
      {id:'top',kind:'pillow',x:14,w:56,y:-288},
    ],
    items:[
      {kind:'mug',on:'p3',x:30},
      {kind:'treat',on:'p4',x:20},
      {kind:'goal',look:'bigbox',on:'top',x:28},
    ],
  }),
  dream(2,{
    code:103,theme:'dream3',top:-350,start:150,
    goal:{
      es:'Sueño de medianoche: rebota en la cama, escóndete en la caja y llega a la caja gigante.',
      en:'Midnight dream: bounce on the bed, hide in the box and reach the giant box.',
      pt:'Sonho da meia-noite: quique na cama, esconda-se na caixa e chegue à caixa gigante.',
      ja:'まよなかの ゆめ。ベッドで はねて、ハコに かくれて、きょだい ダンボールへ。',
    },
    plats:[
      floor,
      {id:'b1',kind:'bed',x:20,w:60,y:-14},
      {id:'p1',kind:'pillow',x:100,w:40,y:-92},
      {id:'p2',kind:'pillow',x:150,w:40,y:-128},
      {id:'a1',kind:'ambush',x:80,w:40,y:-160},
      {id:'p3',kind:'pillow',x:20,w:44,y:-240},
      {id:'p4',kind:'pillow',x:80,w:40,y:-276},
      {id:'top',kind:'pillow',x:132,w:58,y:-312},
    ],
    items:[
      {kind:'books',on:'p2',x:30},
      {kind:'treat',on:'p4',x:20},
      {kind:'goal',look:'bigbox',on:'top',x:30},
    ],
  }),
];
