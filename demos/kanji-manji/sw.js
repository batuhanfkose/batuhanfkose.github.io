'use strict';
const version='kanji-manji-demo-v1';
const files=[
  './','index.html','sources.html','style.css','data.js','i18n-en.js','meanings-en.js','catalog.js','library.js','reference-data.js','reference.js','source-data.js','source-kanji.js','questions.js','extras.js','app.js',
  'kanji-more.json','maru.svg','maru-192.png','maru-512.png','landscape.svg','manifest.webmanifest','anki-worker.js','licenses/EDRDG-licence.html.txt','licenses/KanjiVG-COPYING.txt',
  'vendor/fflate.js','vendor/fzstd.js','vendor/sql-wasm.js','vendor/sql-wasm.wasm','vendor/sql-LICENSE.txt','vendor/fflate-LICENSE.txt','vendor/fzstd-LICENSE.txt',
  'fonts/KleeOne-Regular.woff','fonts/KleeOne-SemiBold.woff','fonts/ZenMaruGothic-Medium.woff',
  'fonts/ZenMaruGothic-Bold.woff','fonts/ZenMaruGothic-Black.woff','fonts/KleeOne-OFL.txt','fonts/ZenMaruGothic-OFL.txt'
];
const assetURLs=new Set(files.map(path=>new URL(path,self.location.href).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(file=>new Request(file,{cache:'reload'}))))
    .then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('kanji-manji-offline-')&&key!==version).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin) return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(()=>caches.open(version).then(cache=>{
      const base=new URL('./',self.location.href).href;
      const page=request.url.startsWith(base)?request.url.slice(base.length):null;
      return cache.match(page||'index.html',{ignoreSearch:true}).then(found=>found||cache.match('index.html'));
    })));
  }else if(assetURLs.has(request.url)){
    event.respondWith(caches.open(version).then(cache=>cache.match(request)).then(found=>found||fetch(request)));
  }
});
