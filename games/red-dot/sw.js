// © Gery Gerena — https://ggerena.cl
const CACHE='reddot-v0.20.8';
const FILES=[
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/air-fx.mjs',
  './assets/animals.mjs',
  './assets/backdrop.mjs',
  './assets/bonus-scene.mjs',
  './assets/bonus.mjs',
  './assets/cat-art.mjs',
  './assets/cat-pose.mjs',
  './assets/cat-rig.mjs',
  './assets/brain.mjs',
  './assets/celebrate.mjs',
  './assets/coach.mjs',
  './assets/dark-art.mjs',
  './assets/dotgothic16-OFL.txt',
  './assets/dotgothic16-ja.ttf',
  './assets/dotgothic16-ja.woff2',
  './assets/dream-art.mjs',
  './assets/dream-levels.mjs',
  './assets/env.mjs',
  './assets/extras.mjs',
  './assets/feedback-data.mjs',
  './assets/feedback-dom.mjs',
  './assets/feedback-i18n.mjs',
  './assets/feedback-style.mjs',
  './assets/feedback.mjs',
  './assets/feet.mjs',
  './assets/finale-levels.mjs',
  './assets/fish-art.mjs',
  './assets/fish.mjs',
  './assets/game.mjs',
  './assets/goal-cue.mjs',
  './assets/hazards.mjs',
  './assets/hop-art.mjs',
  './assets/hop-cue.mjs',
  './assets/hud.mjs',
  './assets/i18n.mjs',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/intro.mjs',
  './assets/items.mjs',
  './assets/jersey10-OFL.txt',
  './assets/jersey10.ttf',
  './assets/jersey10.woff2',
  './assets/lang-menu.mjs',
  './assets/laser-art.mjs',
  './assets/levels.mjs',
  './assets/living-world.mjs',
  './assets/loot-art.mjs',
  './assets/medals.mjs',
  './assets/menu-buttons.mjs',
  './assets/mirror-art.mjs',
  './assets/mirror-levels.mjs',
  './assets/mirror.mjs',
  './assets/night-art.mjs',
  './assets/night-levels.mjs',
  './assets/night.mjs',
  './assets/outfit.mjs',
  './assets/pixel.mjs',
  './assets/progress.mjs',
  './assets/props.mjs',
  './assets/reactors.mjs',
  './assets/rewards.mjs',
  './assets/roof-art.mjs',
  './assets/roof-levels.mjs',
  './assets/rules.mjs',
  './assets/save.mjs',
  './assets/scene.mjs',
  './assets/secret-art.mjs',
  './assets/shapes.mjs',
  './assets/share-card.mjs',
  './assets/share-cat.jpg',
  './assets/sound.mjs',
  './assets/telemetry.mjs',
  './assets/things.mjs',
  './assets/util.mjs',
  './assets/vacuum-art.mjs',
  './assets/vacuum.mjs',
  './assets/version.mjs',
  './assets/world.mjs',
];

const key=url=>url.split(/[?#]/)[0];

async function save(url,response){
  if(response.status===200)await (await caches.open(CACHE)).put(key(url),response);
}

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
    const old=(await caches.keys()).filter(name=>name.startsWith('reddot-')&&name!==CACHE);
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
      event.waitUntil(save(request.url,response.clone()).catch(()=>{}));
      return response;
    }catch(error){
      const cached=await (await caches.open(CACHE)).match(key(request.url));
      if(cached)return cached;
      throw error;
    }
  })());
});
