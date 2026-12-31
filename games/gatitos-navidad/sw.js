const CACHE='gatitos-v60';
const FILES=[
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/bell.png',
  './assets/boss-photo.mjs',
  './assets/camera.png',
  './assets/cat.png',
  './assets/catHappy.png',
  './assets/catHat.png',
  './assets/catHatHappy.png',
  './assets/catHatSad.png',
  './assets/catHit.png',
  './assets/catSad.png',
  './assets/catSleep.png',
  './assets/catUp.png',
  './assets/coal.png',
  './assets/dotgothic16-OFL.txt',
  './assets/dotgothic16-ja.woff2',
  './assets/env.mjs',
  './assets/feedback-data.mjs',
  './assets/feedback-dom.mjs',
  './assets/feedback-i18n.mjs',
  './assets/feedback-style.mjs',
  './assets/feedback.mjs',
  './assets/fir.png',
  './assets/firBare.png',
  './assets/gift.png',
  './assets/gift2.png',
  './assets/giftFlat.png',
  './assets/heart.png',
  './assets/i18n.mjs',
  './assets/lang-menu.mjs',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/microgames-align.mjs',
  './assets/microgames-balance.mjs',
  './assets/microgames-blow.mjs',
  './assets/microgames-catch.mjs',
  './assets/microgames-clap.mjs',
  './assets/microgames-complete.mjs',
  './assets/microgames-decorate.mjs',
  './assets/microgames-everyone.mjs',
  './assets/microgames-find.mjs',
  './assets/microgames-guess.mjs',
  './assets/microgames-hold.mjs',
  './assets/microgames-kit.mjs',
  './assets/microgames-link.mjs',
  './assets/microgames-photo.mjs',
  './assets/microgames-pour.mjs',
  './assets/microgames-roll.mjs',
  './assets/microgames-shake.mjs',
  './assets/microgames-shhh.mjs',
  './assets/microgames-stamp.mjs',
  './assets/microgames-stopclock.mjs',
  './assets/microgames-stretch.mjs',
  './assets/microgames-thief.mjs',
  './assets/microgames-unwrap.mjs',
  './assets/microgames-wind.mjs',
  './assets/microgames-yarn.mjs',
  './assets/microgames.mjs',
  './assets/pawTop.png',
  './assets/pixel-art.mjs',
  './assets/pixel-base.mjs',
  './assets/pixel-draw.mjs',
  './assets/pixel-gestures.mjs',
  './assets/pixel-icons.mjs',
  './assets/pixel-voxels.mjs',
  './assets/pixel.mjs',
  './assets/sensors.mjs',
  './assets/sprites.json',
  './assets/stack.mjs',
  './assets/story.mjs',
  './assets/surprise.mjs',
  './assets/tag-en.png',
  './assets/tag-es.png',
  './assets/tag-ja.png',
  './assets/tag-pt.png',
  './assets/tag-zh.png',
  './assets/telemetry.mjs',
  './assets/version.mjs',
  './assets/yarn.png',
];

const key=url=>url.split(/[?#]/)[0];

async function save(url,response){
  if(response.status===200)await (await caches.open(CACHE)).put(key(url),response);
}

const stored=async request=>(await caches.open(CACHE)).match(key(request.url));

self.addEventListener('install',event=>{
  self.skipWaiting();
  event.waitUntil(Promise.all(FILES.map(async file=>{
    const url=new URL(file,self.location.href).href;
    const response=await fetch(url,{cache:'no-cache'});
    if(!response.ok)throw new Error(file+': HTTP '+response.status);
    await save(url,response);
  })));
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const old=(await caches.keys()).filter(name=>name.startsWith('gatitos-')&&name!==CACHE);
    await Promise.all(old.map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    try{
      const response=await fetch(request,{cache:'no-cache'});
      if(response.status>=500)return (await stored(request))||response;
      event.waitUntil(save(request.url,response.clone()).catch(()=>{}));
      return response;
    }catch(error){
      const cached=await stored(request);
      if(cached)return cached;
      throw error;
    }
  })());
});
