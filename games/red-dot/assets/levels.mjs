// © Gery Gerena — https://ggerena.cl
export const W=200;

export const LEVELS=[
  {
    code:1,theme:'living',top:-168,start:100,
    name:{es:'El Living',en:'The Living Room',ja:'リビング'},
    goal:{
      es:'El gato salta poquito: apunta a la repisa más cercana y llévalo hasta la galleta dorada.',
      en:'The cat only jumps a little: aim at the nearest shelf and lead it to the golden treat.',
      ja:'ねこは すこししか とべない。ちかい たなを ねらって きんの クッキーへ！',
    },
    win:{es:'¡Alcanzó la galleta dorada en la repisa alta!',en:'It reached the golden treat on the top shelf!',ja:'たかい たなの きんの クッキーに とどいた！'},
    plats:[
      {id:'floor',kind:'floor',x:0,w:200,y:0},
      {id:'sofa',kind:'sofa',x:6,w:60,y:-18},
      {id:'table',kind:'table',x:132,w:46,y:-22},
      {id:'a',kind:'shelf',x:62,w:50,y:-52},
      {id:'b',kind:'shelf',x:130,w:50,y:-86},
      {id:'c',kind:'shelf',x:56,w:54,y:-120},
    ],
    items:[
      {kind:'mug',on:'a',x:42},
      {kind:'goal',look:'cookie',on:'c',x:16},
    ],
  },
  {
    code:2,theme:'books',top:-272,start:60,
    name:{es:'El Librero',en:'The Bookcase',ja:'ほんだな'},
    goal:{
      es:'Repisas en zigzag: bota adornos para hacer combos y busca la galleta extra a un lado.',
      en:'Zigzag shelves: knock ornaments off for combos and find the bonus treat on the side.',
      ja:'ジグザグの たな。かざりを おとして コンボ！ よこの クッキーも さがそう。',
    },
    win:{es:'¡Coronó el librero y se comió la galleta dorada!',en:'It topped the bookcase and ate the golden treat!',ja:'ほんだなの てっぺんで きんの クッキーを ゲット！'},
    plats:[
      {id:'floor',kind:'floor',x:0,w:200,y:0},
      {id:'chair',kind:'armchair',x:140,w:50,y:-20},
      {id:'s1',kind:'shelf',x:96,w:50,y:-54},
      {id:'s2',kind:'shelf',x:34,w:48,y:-88},
      {id:'side',kind:'shelf',x:0,w:24,y:-116},
      {id:'s3',kind:'shelf',x:104,w:48,y:-122},
      {id:'s4',kind:'shelf',x:40,w:48,y:-156},
      {id:'s5',kind:'shelf',x:108,w:52,y:-190},
      {id:'s6',kind:'shelf',x:50,w:50,y:-224},
    ],
    items:[
      {kind:'books',on:'s2',x:10},
      {kind:'treat',on:'side',x:12},
      {kind:'plant',on:'s3',x:38},
      {kind:'vase',on:'s4',x:8},
      {kind:'mug',on:'s5',x:44},
      {kind:'goal',look:'cookie',on:'s6',x:14},
    ],
  },
  {
    code:3,theme:'night',top:-372,start:150,
    name:{es:'Operación Punto Rojo',en:'Operation Red Dot',ja:'さくせん レッドドット'},
    goal:{
      es:'Repisas angostas y una lámpara que se mece: apunta cuando esté cerca. ¡El trofeo espera arriba!',
      en:'Narrow shelves and a swinging lamp: aim when it comes close. The trophy waits at the top!',
      ja:'せまい たなと ゆれる ランプ。ちかづいたら ねらおう。トロフィーは いちばん うえ！',
    },
    win:{es:'¡Capturó el trofeo en lo más alto! Misión cumplida.',en:'It captured the trophy at the very top! Mission accomplished.',ja:'いちばん うえの トロフィーを かくほ！ さくせん せいこう。'},
    plats:[
      {id:'floor',kind:'floor',x:0,w:200,y:0},
      {id:'sofa',kind:'sofa',x:8,w:56,y:-18},
      {id:'s1',kind:'shelf',x:70,w:32,y:-50},
      {id:'s2',kind:'shelf',x:128,w:32,y:-84},
      {id:'s3',kind:'shelf',x:76,w:32,y:-118},
      {id:'s4',kind:'shelf',x:22,w:32,y:-152},
      {id:'side',kind:'shelf',x:0,w:18,y:-180},
      {id:'lamp',kind:'lamp',x:85,w:30,y:-186,swing:26,period:4.4},
      {id:'s5',kind:'shelf',x:140,w:32,y:-220},
      {id:'s6',kind:'shelf',x:84,w:32,y:-254},
      {id:'s7',kind:'shelf',x:30,w:32,y:-288},
      {id:'s8',kind:'shelf',x:86,w:40,y:-322},
    ],
    items:[
      {kind:'mug',on:'s2',x:24},
      {kind:'books',on:'s3',x:7},
      {kind:'treat',on:'side',x:9},
      {kind:'plant',on:'s6',x:25},
      {kind:'vase',on:'s7',x:8},
      {kind:'goal',look:'trophy',on:'s8',x:20},
    ],
  },
];
