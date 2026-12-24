/* CHRONERY 1.0.0 — service worker autonome, sans données personnelles dans le cache réseau. */
const CACHE = "chronery-shell-1.0.0";
const root = new URL("./", self.location.href);
const paths = ["./","index.html","css/style.css","js/app.js","js/modules/storage.js","manifest.webmanifest","icon-192.png","icon-512.png"];
const allowed = new Set(paths.map(p=>new URL(p,root).pathname));
self.addEventListener("install",event=>{
    event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(paths.map(p=>new URL(p,root).href))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
    event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("chronery-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
    const url=new URL(event.request.url);
    if(event.request.method!=="GET"||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
    if(event.request.mode!=="navigate"&&!allowed.has(url.pathname))return;
    event.respondWith((async()=>{
        const cache=await caches.open(CACHE);
        try{
            const response=await fetch(event.request);
            if(response.ok&&allowed.has(url.pathname))await cache.put(event.request,response.clone());
            return response;
        }catch{
            const saved=await cache.match(event.request,{ignoreSearch:true});
            if(saved)return saved;
            if(event.request.mode==="navigate"){
                const page=await cache.match(new URL("index.html",root).href);
                if(page)return page;
            }
            return Response.error();
        }
    })());
});
self.addEventListener("notificationclick",event=>{
    event.notification.close();
    event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
        const existing=list.find(c=>c.url.startsWith(root.href));
        return existing?existing.focus():clients.openWindow(root.href);
    }));
});
