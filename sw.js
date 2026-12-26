const C="khan-rider-v13";self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>Promise.allSettled(["./","./index.html","./push.js","./manifest.json","./icon-192.svg","./icon-512.svg","./icon-maskable-512.svg"].map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});

self.addEventListener("push",e=>{let d={title:"KHAN 🔔 New order",body:"Open KHAN to see the order"};try{d={...d,...e.data.json()}}catch(x){try{d.body=e.data.text()}catch(y){}}
 e.waitUntil(self.registration.showNotification(d.title,{body:d.body,tag:d.tag||"khan-order",requireInteraction:true,vibrate:[300,120,300,120,500],data:{url:d.url||"./"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||"./";
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c){c.navigate(url);return c.focus()}}return clients.openWindow(url)}))});
