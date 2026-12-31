// Cache only this project's encrypted payload and its generic viewer page.
// Ignore unrelated GitHub Pages projects, parameters and link fragments.
const home=new URL('./',self.location.href);
const asset=new URL('model.bin',home).href;
const cacheName='atelier-view-'+home.pathname+'-v1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const store=await caches.open(cacheName);
 await Promise.all([home.href,asset].map(async url=>{
   const r=await fetch(url,{cache:'no-cache',credentials:'omit'});
   if(r.ok)await store.put(url,r)
 }));
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==home.origin||e.request.method!=='GET')return;
 const packet=u.pathname.startsWith(home.pathname)&&/^D(0[1-9]|10)-v1\.bin$/.test(u.pathname.slice(home.pathname.length));
 const k=packet?u.origin+u.pathname:u.pathname===home.pathname||u.pathname===home.pathname+'index.html'?home.href:u.pathname===home.pathname+'model.bin'?asset:null;
 if(!k)return;
 e.respondWith((async()=>{
   const store=await caches.open(cacheName),saved=await store.match(k);
   if(packet&&saved)return saved;
   try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),saved?4500:30000);
    const r=await fetch(k,{cache:'no-cache',credentials:'omit',signal:controller.signal}).finally(()=>clearTimeout(timer));
    if(r.status>=500&&saved)return saved;
    if(r.ok)await store.put(k,r.clone()).catch(()=>{});
    return r
   }catch{return saved||Response.error()}
 })())
});
