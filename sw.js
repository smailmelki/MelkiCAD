// عامل الخدمة: يجعل التطبيق يعمل بلا إنترنت بعد أول تحميل ناجح.
// يُستبدل رقم الإصدار تلقائيًا برقم الإيداع عند النشر وعند بناء APK (لا حاجة لرفعه يدويًا)
const VER='plan-2647574a';
const CORE=[
  'app-version.json',
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'fonts/IBMPlexSansArabic-Regular.ttf',
  'css/base.css',
  'css/components.css',
  'css/nav-overlay.css',
  'js/00-storage.js',
  'js/01-core.js',
  'js/02-geometry.js',
  'js/03-snap.js',
  'js/04-selection.js',
  'js/05-persistence.js',
  'js/06-layers.js',
  'js/07-projects.js',
  'js/08-project-io.js',
  'js/09-render.js',
  'js/10-dimensions.js',
  'js/11-furniture.js',
  'js/12-openings.js',
  'js/13-draw-input.js',
  'js/14-pointer.js',
  'js/15-properties.js',
  'js/16-edit-tools.js',
  'js/17-dxf.js',
  'js/18-print.js',
  'js/18a-pdf.js',
  'js/20-keyboard.js',
  'js/21-settings.js',
  'js/22-toolbar.js',
  'js/23-main.js',
  'js/24-groups.js',
  'js/25-associative.js',
  'vendor/supabase.js',
  'js/26-cloud-sync.js'
];

async function notifyInstallProgress(data){
  const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
  for(const client of clients)client.postMessage(data);
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(VER);let loaded=0;
    try{
      for(const path of CORE){
        const url=new URL(path,self.registration.scope).href;
        const response=await fetch(url,{cache:'reload'});
        if(!response||!response.ok)throw new Error('تعذّر تنزيل '+path+' ('+(response&&response.status)+')');
        await cache.put(url,response.clone());loaded++;
        await notifyInstallProgress({type:'UPDATE_PROGRESS',loaded,total:CORE.length});
      }
      await self.skipWaiting();
    }catch(error){
      await caches.delete(VER);
      await notifyInstallProgress({type:'UPDATE_ERROR',message:String(error&&error.message||error)});
      throw error;
    }
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key!==VER).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('message',event=>{
  const d=event.data;
  if(!d||typeof d!=='object')return;
  if(d.type==='GET_VERSION'&&event.ports&&event.ports[0])event.ports[0].postMessage({version:VER});
  else if(d.type==='SKIP_WAITING')self.skipWaiting();
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin===location.origin){
    event.respondWith(
      caches.match(request,{ignoreSearch:true}).then(cached=>{
        const fresh=fetch(request).then(response=>{
          if(response&&response.ok)caches.open(VER).then(cache=>cache.put(request,response.clone()));
          return response;
        }).catch(()=>cached);
        return cached||fresh;
      })
    );
  }
});
