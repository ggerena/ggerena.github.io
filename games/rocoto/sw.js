const CACHE='rocoto-v0.8.4';
const FILES=[
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/arch.png',
  './assets/bloom.png',
  './assets/body.mjs',
  './assets/bouncer.png',
  './assets/bud.png',
  './assets/bush0.png',
  './assets/bush1.png',
  './assets/bush2.png',
  './assets/buttons.mjs',
  './assets/crystal.png',
  './assets/dotgothic16-OFL.txt',
  './assets/dotgothic16-ja.ttf',
  './assets/dotgothic16-ja.woff2',
  './assets/env.mjs',
  './assets/feedback-data.mjs',
  './assets/feedback-dom.mjs',
  './assets/feedback-i18n.mjs',
  './assets/feedback-style.mjs',
  './assets/feedback.mjs',
  './assets/field.mjs',
  './assets/flagOff.png',
  './assets/flagOn.png',
  './assets/fruit0.png',
  './assets/fruit1.png',
  './assets/game.mjs',
  './assets/hud.mjs',
  './assets/i18n.mjs',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/input.mjs',
  './assets/intro.mjs',
  './assets/jersey10-OFL.txt',
  './assets/jersey10.ttf',
  './assets/jersey10.woff2',
  './assets/kitchen.mjs',
  './assets/lang-menu.mjs',
  './assets/levels.mjs',
  './assets/levels2.mjs',
  './assets/links.mjs',
  './assets/note.png',
  './assets/overlay.mjs',
  './assets/pal0.png',
  './assets/pal1.png',
  './assets/pal2.png',
  './assets/panels.mjs',
  './assets/pixel.mjs',
  './assets/poster.mjs',
  './assets/props.mjs',
  './assets/quirks.mjs',
  './assets/reactions.mjs',
  './assets/rocoto10.png',
  './assets/rocoto18.png',
  './assets/rocoto30.png',
  './assets/scene.mjs',
  './assets/share-rocoto.jpg',
  './assets/share.mjs',
  './assets/sound.mjs',
  './assets/sprites.json',
  './assets/stage.mjs',
  './assets/state.mjs',
  './assets/telemetry.mjs',
  './assets/terrain.mjs',
  './assets/things.mjs',
  './assets/tree0.png',
  './assets/tree1.png',
  './assets/urchin.png',
  './assets/valley.mjs',
  './assets/version.mjs',
  './assets/voxel.mjs',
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
    const old=(await caches.keys()).filter(name=>name.startsWith('rocoto-')&&name!==CACHE);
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
