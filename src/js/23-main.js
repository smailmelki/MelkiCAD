/* ==================================================================
 * 23-main.js
 * نقطة البدء: مراقبة تغيّر الحجم، تهيئة التخزين ثم تحميل المشاريع وأول رسم، وتسجيل عامل الخدمة. يجب
 * أن يكون آخر ملف يُحمَّل.
 *
 * يعرّف: 
 * يعتمد على: 00-storage.js، 01-core.js، 05-persistence.js، 09-render.js، 22-toolbar.js
 * ================================================================== */

new ResizeObserver(resize).observe($('main'));resize();
// نص اللوحة يُرسم على canvas فلا يتحدّث وحده عند اكتمال تحميل الخط: أعد الرسم حينها
if(document.fonts&&document.fonts.load)document.fonts.load('400 14px "IBM Plex Sans Arabic"').then(()=>draw(),()=>{});
// التخزين غير متزامن (IndexedDB): نحمّل المشاريع بعد جاهزيته ثم نرسم. save() لا تكتب قبل ذلك.
Store.init().then(()=>{load();upd();draw()}).catch(e=>{console.error(e);toast('تعذّر تحميل المشاريع')});
// تسجيل عامل الخدمة: يحفظ التطبيق للعمل بلا إنترنت بعد أول فتح، ويتتبع التحديثات الجديدة
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))window.addEventListener('load',()=>{
  let hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(appState.reloading){location.reload();return}
    if(hadController){
      markAppUpdateReady();
      toast('يتوفر تحديث جديد للتطبيق — افتح أيقونة المعلومات للتحديث');
    }
    hadController=true;
  });
  navigator.serviceWorker.register('sw.js').then(reg=>{
    appState.reg=reg;
    if(reg.waiting&&navigator.serviceWorker.controller)markAppUpdateReady();
    reg.addEventListener('updatefound',()=>{
      const nw=reg.installing;
      if(!nw)return;
      nw.addEventListener('statechange',()=>{
        if(nw.state==='installed'&&navigator.serviceWorker.controller){
          markAppUpdateReady();
          toast('يتوفر تحديث جديد للتطبيق — افتح أيقونة المعلومات للتحديث');
        }
      });
    });
    fetchSwVersion(reg).then(v=>{if(v)appState.version=v});
  }).catch(()=>{});
});
