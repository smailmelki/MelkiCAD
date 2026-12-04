/* ==================================================================
 * 21-settings.js
 * الإعدادات: الوحدات، حجم الشبكة، خيارات الإظهار، والاستيراد والتصدير، وبيانات المكتب (تظهر في جدول عنوان الطباعة).
 *
 * يعرّف: CO_KEYS، CO_KIND، coGet، coSet، officeSheet، settingsSheet، appState،
 *        markAppUpdateReady، fetchSwVersion، checkAppUpdate، applyAppUpdate، infoSheet
 * يعتمد على: 01-core.js، 05-persistence.js، 08-project-io.js، 09-render.js،
 *            20-keyboard.js، 22-toolbar.js
 * ================================================================== */

// بيانات المكتب: عامة لكل المشاريع، تُحفظ في الإعدادات (السجل 'co') وتُستعمل في جدول عنوان الورقة المطبوعة (18-print.js)
const CO_KEYS=['kind','name','phone','email','addr'],CO_KIND='المكتب الاستشاري / الهندسي';
// نسخة ثانية في localStorage (مفتاح لا يمسّه الترحيل ولا حذف المشاريع) تحمي البيانات إن ضاع سجل IndexedDB؛
// القيم لا تتغير إلا بـ coSet (تعديل المستخدم) ولا يمسّها استيراد مشروع ولا حذفه ولا فتحه
const CO_LS='melkicad:co';
function coRead(){
  let r=kvGet('co');
  if(!r||typeof r!=='object'){
    try{const t=localStorage.getItem(CO_LS);r=t?JSON.parse(t):null}catch(e){r=null}
    if(r&&typeof r==='object'&&Store.ready)kvSet('co',r);   // أعد زرع السجل المفقود
  }
  return r&&typeof r==='object'?r:null;
}
function coGet(){
  const r=coRead(),o={kind:CO_KIND,name:'',phone:'',email:'',addr:''};
  if(r&&typeof r==='object')for(const k of CO_KEYS)if(typeof r[k]==='string')o[k]=r[k].slice(0,200);
  return o;
}
function coSet(patch){
  const o=coGet();
  if(patch&&typeof patch==='object')for(const k of CO_KEYS)if(patch[k]!==undefined&&patch[k]!==null)o[k]=String(patch[k]).slice(0,200);
  kvSet('co',o);
  try{localStorage.setItem(CO_LS,JSON.stringify(o))}catch(e){}
  return o;
}

// back: دالة تُستدعى عند «رجوع» (مثل لوحة الطباعة)؛ بدونها يُغلق اللوح
function officeSheet(back){
  const sh=$('#sheet'),c=coGet();
  const fld=(k,l,t)=>`<label>${l}<input data-k="${k}" type="${t||'text'}"${t==='tel'||t==='email'?' dir="ltr"':''} autocomplete="off"></label>`;
  sh.innerHTML='<b>بيانات المكتب</b><div class="hint">تُحفظ في التطبيق ولا تتغير إلا إن عدّلتها أنت، وتظهر في جدول العنوان لكل لوحة تطبعها، من أي مشروع.</div>'
    +fld('kind','صفة المكتب (عنوان الخانة)')+fld('name','اسم المكتب')+fld('phone','الهاتف','tel')+fld('email','البريد الإلكتروني','email')+fld('addr','العنوان')
    +`<button id="ok">${back?'رجوع':'تم'}</button>`;
  sh.querySelectorAll('input[data-k]').forEach(i=>{i.value=c[i.dataset.k]||'';i.oninput=()=>{coSet({[i.dataset.k]:i.value})}});
  $('#ok').onclick=()=>{if(back)back();else{sh.classList.remove('on');upd()}};
  sh.classList.add('on');$('#ctx').style.display='none';
}

function settingsSheet(){
  const sh=$('#sheet');
  const chips=(id,items,cur)=>`<div class="chips" id="${id}">${items.map(([v,l])=>`<button class="chip${String(v)===String(cur)?' on':''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  sh.innerHTML='<b>الوحدات</b>'+chips('cu',[['m','متر'],['cm','سنتيمتر']],ST.unit)
    +'<b>حجم الشبكة والالتقاط</b>'+chips('cg',[[0,'تلقائي'],[.05,'5 سم'],[.1,'10 سم'],[.25,'25 سم'],[.5,'50 سم'],[1,'1 م']],ST.gs)
    +'<b>الخصائص العامة</b><div class="chips"><button class="chip" id="dynInputToggle">الإدخال الرقمي</button></div>'
    +'<b>الإظهار</b><div class="chips" id="ct">'+[
      ['grid','الشبكة'],
      ['axes','المعلم والأصل'],
      ['coord','الإحداثيات']
    ].map(([k,l])=>`<button class="chip${ST[k]?' on':''}" data-k2="${k}">${l}</button>`).join('')+'</div>'
    +'<b>خصائص العرض</b><div class="chips"><button class="chip" id="showDims">إظهار الأبعاد</button><button class="chip" id="showAreas">إظهار المساحات</button></div>'
    +'<b>استيراد وتصدير</b><div class="chips"><button class="chip" id="pimport">استيراد مشروع / DXF</button><button class="chip" id="pexport">تصدير مشروع / DXF</button></div>'
    +'<b>بيانات المكتب (للطباعة)</b><div class="chips"><button class="chip" id="poffice">تعديل بيانات المكتب</button></div>'
    +'<b>التخزين</b><div class="hint" id="stinfo">…</div>'
    +'<b>مساعدة</b><div class="chips"><button class="chip" id="pkeys">اختصارات لوحة المفاتيح</button></div>'
    +'<button class="chip" id="infoBtn" aria-label="معلومات التطبيق والتحديث" title="معلومات التطبيق والتحديث">ⓘ معلومات التطبيق والتحديث</button>'
    +'<button id="ok">تم</button>';
  const pick=(id,fn)=>sh.querySelectorAll(`#${id} .chip`).forEach(b=>{
    b.onclick=()=>{fn(b.dataset.v);sh.querySelectorAll(`#${id} .chip`).forEach(x=>x.classList.toggle('on',x===b));save();upd();draw()}
  });
  pick('cu',v=>{ST.unit=v});pick('cg',v=>{ST.gs=+v});
  const syncView=()=>{$('#showDims').classList.toggle('on',!!ST.showDims);$('#showAreas').classList.toggle('on',!!ST.showAreas)};
  $('#showDims').onclick=()=>{ST.showDims=ST.showDims?0:1;save();syncView();draw()};
  $('#showAreas').onclick=()=>{ST.showAreas=ST.showAreas?0:1;save();syncView();draw()};
  syncView();
  $('#poffice').onclick=()=>officeSheet(settingsSheet);$('#pimport').onclick=importChoice;$('#pexport').onclick=exportChoice;$('#pkeys').onclick=keysSheet;
  $('#infoBtn').onclick=()=>infoSheet();
  Store.describe().then(t=>{const el=$('#stinfo');if(el)el.textContent=t});
  sh.querySelectorAll('#ct .chip').forEach(b=>{b.onclick=()=>{const k=b.dataset.k2;ST[k]=ST[k]?0:1;b.classList.toggle('on',!!ST[k]);save();draw()}});
  $('#ok').onclick=()=>{sh.classList.remove('on');upd()};
  sh.classList.add('on');$('#ctx').style.display='none';
  const dynToggle=$('#dynInputToggle');
  const syncDynToggle=()=>dynToggle.classList.toggle('on',!!S.dyn);
  syncDynToggle();
  dynToggle.onclick=()=>{
    S.dyn=S.dyn?0:1;
    syncDynToggle();
    diSetOpen(diOpen,false);
    toast(S.dyn?'الإدخال الرقمي متاح أثناء الرسم — استخدم زر لوحة المفاتيح':'الإدخال الرقمي معطّل أثناء الرسم');
    save();
    upd()
  };
}

$('#stg').onclick=()=>{$$('.gm').forEach(x=>x.classList.remove('on'));$('#smenu').classList.remove('on');settingsSheet()};

// ---- معلومات التطبيق والتحديث الاحترافي ----
const appState={reg:null,updateReady:false,version:'',reloading:false,appMeta:{version:'1.1.1',buildDate:'',commit:''},androidRelease:null,releaseStatus:'idle',downloadProgress:{loaded:0,total:0},pendingApkPath:(()=>{try{return localStorage.getItem('melkicad:pending-apk')||''}catch(_){return''}})()};

async function loadAppMetadata(){
  try{
    const response=await fetch('app-version.json',{cache:'no-store'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const data=await response.json();
    if(data&&/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(String(data.version||'')))appState.appMeta={version:String(data.version),buildDate:String(data.buildDate||''),commit:String(data.commit||'')};
  }catch(error){console.warn('MelkiCAD version metadata unavailable:',error)}
  const versionEl=$('#infoVer'),dateEl=$('#infoBuildDate'),commitEl=$('#infoCommit');
  if(versionEl)versionEl.textContent=appState.appMeta.version;
  if(dateEl)dateEl.textContent=appState.appMeta.buildDate||'غير متاح';
  if(commitEl)commitEl.textContent=appState.appMeta.commit?appState.appMeta.commit.slice(0,8):'غير متاح';
  return appState.appMeta;
}
function formatReleaseSize(bytes){
  if(!Number.isFinite(bytes)||bytes<=0)return 'غير معروف';
  const units=['B','KB','MB','GB'];let n=bytes,i=0;
  while(n>=1024&&i<units.length-1){n/=1024;i++}
  return (i===0?Math.round(n):n.toFixed(1))+' '+units[i];
}
function parseAppVersion(value){
  const match=String(value||'').trim().replace(/^v/i,'').match(/^(\d+)\.(\d+)\.(\d+)(?:[-+][\w.-]+)?$/);
  return match?match.slice(1,4).map(Number):null;
}
function compareAppVersions(a,b){
  const x=parseAppVersion(a),y=parseAppVersion(b);
  if(!x||!y)return null;
  for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i]?1:-1}
  return 0;
}
async function checkAndroidRelease(force){
  if(!force&&appState.releaseStatus==='checked')return appState.androidRelease?{status:'available',release:appState.androidRelease}:{status:appState.releaseStatus};
  if(typeof navigator!=='undefined'&&navigator.onLine===false){appState.releaseStatus='offline';return{status:'offline'};}
  appState.releaseStatus='checking';
  try{
    const response=await fetch('https://api.github.com/repos/smailmelki/MelkiCAD/releases/latest',{headers:{Accept:'application/vnd.github+json'},cache:'no-store'});
    if(response.status===404){appState.androidRelease=null;appState.releaseStatus='checked';return{status:'none'};}
    if(!response.ok)throw new Error('GitHub API HTTP '+response.status);
    const release=await response.json();
    const apk=(release.assets||[]).filter(a=>/\.apk$/i.test(a.name||'')).sort((a,b)=>Number(/release/i.test(b.name))-Number(/release/i.test(a.name)))[0];
    if(!apk){appState.androidRelease=null;appState.releaseStatus='no-apk';return{status:'no-apk',release};}
    const tag=String(release.tag_name||'');
    const comparison=compareAppVersions(tag,appState.appMeta.version);
    appState.androidRelease={tag,name:release.name||tag||'MelkiCAD',publishedAt:release.published_at||'',size:Number(apk.size)||0,url:apk.browser_download_url||'',releaseUrl:release.html_url||'',fileName:apk.name||'MelkiCAD-update.apk',sha256:String(apk.digest||'').replace(/^sha256:/i,''),hasUpdate:comparison!==null&&comparison>0,comparison};
    appState.releaseStatus='checked';
    return{status:'available',release:appState.androidRelease};
  }catch(error){appState.releaseStatus='error';console.warn('MelkiCAD Android release check failed:',error);return{status:'error'};}
}
function renderAndroidRelease(){
  const status=$('#androidReleaseStatus'),host=$('#androidReleaseLink');
  if(!status||!host)return;
  host.replaceChildren();
  const r=appState.androidRelease;
  if(appState.releaseStatus==='offline'){status.textContent='اتصل بالإنترنت للتحقق من التحديثات.';return;}
  if(appState.releaseStatus==='error'){status.textContent='تعذّر الوصول إلى GitHub الآن. يمكنك المحاولة لاحقًا.';return;}
  if(appState.releaseStatus==='no-apk'){status.textContent='الإصدار المنشور لا يحتوي ملف APK.';return;}
  if(!r){status.textContent=appState.releaseStatus==='checking'?'جارٍ فحص أحدث إصدار Android…':'لا يوجد إصدار Android منشور.';return;}
  const date=r.publishedAt?new Date(r.publishedAt).toLocaleDateString('ar-DZ'):'غير متاح';
  status.textContent=(r.hasUpdate?'يتوفر تحديث جديد: ':'أنت تستخدم أحدث إصدار: ')+r.tag+' — نُشر '+date+' — الحجم '+formatReleaseSize(r.size);
  if(r.hasUpdate&&!appState.pendingApkPath){
    const download=document.createElement('button');download.className='chip on';download.id='downloadAndroidUpdateBtn';download.textContent='تنزيل التحديث وتثبيته';download.onclick=downloadAndInstallAndroidRelease;host.appendChild(download);
  }else{
    const link=document.createElement('a');link.href=r.releaseUrl;link.target='_blank';link.rel='noopener noreferrer';link.className='chip';link.textContent='عرض سجل الإصدار';host.appendChild(link);
  }
  if(appState.pendingApkPath){
    const install=document.createElement('button');install.className='chip on';install.textContent='تثبيت الإصدار الذي تم تنزيله';install.onclick=installDownloadedAndroidUpdate;host.appendChild(install);
  }
}
async function downloadAndInstallAndroidRelease(){
  const r=appState.androidRelease,updater=window.melkicadUpdater;
  const status=$('#androidReleaseStatus');
  if(!r||!r.hasUpdate||!updater){if(status)status.textContent='ميزة التنزيل الأصلي غير متاحة في هذه النسخة. استخدم رابط الإصدار على GitHub.';return;}
  const button=$('#downloadAndroidUpdateBtn');if(button){button.disabled=true;button.textContent='جارٍ تنزيل التحديث…'}
  appState.downloadProgress={loaded:0,total:r.size||0};renderUpdateProgress();
  try{
    await updater.addListener('downloadProgress',event=>{
      appState.downloadProgress={loaded:Number(event.loaded)||0,total:Number(event.total)||r.size||0};renderUpdateProgress();
    });
    const result=await updater.download({url:r.url,fileName:r.fileName,expectedSize:r.size,expectedSha256:r.sha256});
    appState.pendingApkPath=result.path;
    try{localStorage.setItem('melkicad:pending-apk',result.path)}catch(_){}
    renderAndroidRelease();
    appState.downloadProgress={loaded:result.bytes,total:result.bytes};renderUpdateProgress();
    if(status)status.textContent='اكتمل تنزيل التحديث والتحقق من سلامته. جارٍ فتح مُثبّت Android…';
    await installDownloadedAndroidUpdate();
  }catch(error){
    console.error('MelkiCAD Android update download failed:',error);
    if(status)status.textContent=error&&error.message?error.message:'فشل تنزيل التحديث. يمكنك المحاولة مرة أخرى.';
    if(button){button.disabled=false;button.textContent='إعادة تنزيل التحديث'}
  }
}
async function installDownloadedAndroidUpdate(){
  const updater=window.melkicadUpdater,status=$('#androidReleaseStatus');
  if(!updater||!appState.pendingApkPath)return;
  try{
    const permission=await updater.canInstall();
    if(!permission.allowed){
      if(status)status.textContent='تم تنزيل التحديث. اسمح لـ MelkiCAD بتثبيت التطبيقات من هذا المصدر، ثم ارجع واضغط «تثبيت الإصدار الذي تم تنزيله».';
      await updater.requestPermission();return;
    }
    const result=await updater.install({path:appState.pendingApkPath});
    if(result.status==='permission_required'){
      if(status)status.textContent='يلزم السماح بتثبيت التطبيقات من هذا المصدر.';
      await updater.requestPermission();return;
    }
    if(status)status.textContent='تم فتح مُثبّت Android. أكّد التثبيت من نافذة النظام.';
  }catch(error){
    console.error('MelkiCAD Android APK install failed:',error);
    if(status)status.textContent=error&&error.message?error.message:'تعذّر فتح مُثبّت Android.';
  }
}
function renderUpdateProgress(){
  const el=$('#updateProgress');if(!el)return;
  const p=appState.downloadProgress;
  if(!p.total){el.textContent='';return;}
  const percent=Math.min(100,Math.round(p.loaded/p.total*100));
  el.textContent='تنزيل التحديث: '+formatReleaseSize(p.loaded)+' / '+formatReleaseSize(p.total)+' ('+percent+'٪)';
}

function markAppUpdateReady(){
  appState.updateReady=true;
  const b=$('#infoBtn');
  if(b)b.classList.add('has-update');
}

function fetchSwVersion(reg){
  const sw=typeof navigator!=='undefined'?navigator.serviceWorker:null;
  const w=(reg&&reg.active)||(sw&&sw.controller);
  if(!w||typeof MessageChannel==='undefined')return Promise.resolve('');
  return new Promise(resolve=>{
    let done=false;
    const ch=new MessageChannel();
    const tm=setTimeout(()=>{if(!done){done=true;resolve('')}},800);
    ch.port1.onmessage=e=>{if(!done){done=true;clearTimeout(tm);resolve((e.data&&e.data.version)||'')}};
    try{w.postMessage({type:'GET_VERSION'},[ch.port2])}catch(_){clearTimeout(tm);resolve('')}
  });
}

async function checkAppUpdate(){
  const online=typeof navigator==='undefined'||navigator.onLine!==false;
  if(!online)return{status:'offline',message:'أنت غير متصل بالإنترنت حاليًا. اتصل بالشبكة للتحقق من التحديثات.'};
  const sw=typeof navigator!=='undefined'?navigator.serviceWorker:null;
  if(!sw||!/^https?:$/.test(location.protocol))return{status:'local',message:'التحديث التلقائي متاح عند تشغيل التطبيق عبر الويب (HTTPS). يمكنك إعادة التحميل يدويًا.'};
  let reg=appState.reg;
  if(!reg){
    try{reg=await sw.getRegistration();appState.reg=reg||null}catch(_){reg=null}
  }
  if(!reg)return{status:'nosw',message:'عامل الخدمة غير مسجّل بعد. أعد تحميل الصفحة لتفعيل التحديثات.'};
  try{
    await reg.update();
    if(reg.waiting){markAppUpdateReady();return{status:'ready',message:'يتوفر تحديث جديد جاهز للتثبيت الآن!'}}
    if(reg.installing){
      await new Promise(resolve=>{
        const nw=reg.installing;
        const tm=setTimeout(resolve,4000);
        nw.addEventListener('statechange',()=>{if(nw.state==='installed'||nw.state==='redundant'){clearTimeout(tm);resolve()}});
      });
      if(reg.waiting||appState.updateReady){markAppUpdateReady();return{status:'ready',message:'يتوفر تحديث جديد جاهز للتثبيت الآن!'}}
    }
    if(appState.updateReady)return{status:'ready',message:'تم تنزيل تحديث جديد — اضغط «تحديث وتثبيت الآن» لتفعيله.'};
    const v=await fetchSwVersion(reg);
    if(v)appState.version=v;
    return{status:'latest',message:'أنت تستخدم أحدث إصدار متاح من التطبيق.'};
  }catch(_){
    return{status:'error',message:'تعذّر التحقق من وجود تحديثات. تحقق من اتصالك بالإنترنت.'};
  }
}

async function applyAppUpdate(force){
  if(appState.reg){
    try{
      if(force)await appState.reg.update();
      const waiting=appState.reg.waiting;
      if(waiting){
        appState.reloading=true;waiting.postMessage({type:'SKIP_WAITING'});
        setTimeout(()=>{if(typeof location!=='undefined'&&location.reload)location.reload()},1500);return;
      }
    }catch(error){console.warn('MelkiCAD update activation failed:',error);if(typeof toast==='function')toast('تعذّر تفعيل التحديث. تحقق من الاتصال ثم أعد المحاولة.');return;}
  }
  if(typeof location!=='undefined'&&location.reload)location.reload();
}

function infoSheet(){
  const sh=$('#sheet');
  sh.classList.remove('is-file-menu');
  const isNative=!!(typeof window!=='undefined'&&window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
  const verText=appState.appMeta.version||appState.version||'1.1.0';
  const updText=appState.updateReady?'يتوفر تحديث جديد':'محدَّث';
  const updCls=appState.updateReady?'warn':'ok';
  sh.innerHTML=`<div class="info-card">
    <div class="info-head">
      <img class="info-logo" src="icon-192.png" alt="شعار مخطط الغرف">
      <div class="info-title">
        <b>مخطط الغرف — MelkiCAD</b>
        <span>رسم هندسي ومعماري</span>
      </div>
    </div>
    <div class="info-grid">
      <div class="info-row"><span>الإصدار الحالي</span><span class="info-badge" id="infoVer" dir="ltr">${esc(verText)}</span></div>
      <div class="info-row"><span>حالة التحديث</span><span class="info-badge ${updCls}" id="infoUpdBadge">${updText}</span></div>
    </div>
    <div class="info-status" id="updateProgress" aria-live="polite" hidden></div>
    ${isNative?'<div class="info-status" id="androidReleaseStatus">جارٍ فحص أحدث إصدار…</div><div id="androidReleaseLink" class="row"></div>':''}
    <div class="info-status ${appState.updateReady?'warn':''}" id="infoStatus">${appState.updateReady?'يتوفر تحديث جديد للتطبيق. اضغط «تحديث الآن» لتثبيته.':'التطبيق محدَّث ويعمل بشكل طبيعي.'}</div>
    <div class="row">
      <button class="fl" id="checkUpdateBtn">التحقق من التحديثات</button>
      <button class="fl" id="applyUpdateBtn" ${appState.updateReady?'':'hidden'}>تحديث الآن</button>
    </div>
    <button id="ok">إغلاق</button>
  </div>`;
  const stEl=$('#infoStatus'),badgeEl=$('#infoUpdBadge'),applyBtn=$('#applyUpdateBtn'),chkBtn=$('#checkUpdateBtn'),verEl=$('#infoVer'),progEl=$('#updateProgress');
  loadAppMetadata().then(()=>{if(verEl&&appState.appMeta.version)verEl.textContent=appState.appMeta.version});
  if(isNative)loadAppMetadata().then(()=>checkAndroidRelease(true)).then(renderAndroidRelease);
  const syncProg=()=>{renderUpdateProgress();if(progEl)progEl.hidden=!appState.downloadProgress.total};
  syncProg();
  if(!appState.version&&appState.reg){
    fetchSwVersion(appState.reg).then(v=>{if(v){appState.version=v;if(verEl&&!appState.appMeta.version)verEl.textContent=v}});
  }
  chkBtn.onclick=async()=>{
    chkBtn.disabled=true;
    chkBtn.textContent='جارٍ التحقق…';
    stEl.className='info-status';
    stEl.textContent='جارٍ التحقق من وجود تحديثات…';
    let res;
    if(isNative){
      const android=await checkAndroidRelease(true);renderAndroidRelease();
      res=android.status==='available'
        ?{status:android.release.hasUpdate?'available':'latest',message:android.release.hasUpdate?'يتوفر إصدار Android أحدث. راجع تفاصيله واضغط تنزيل التحديث عند رغبتك.':'أنت تستخدم أحدث إصدار Android متاح.'}
        :{status:android.status,message:android.status==='offline'?'اتصل بالإنترنت للتحقق من التحديثات.':'تعذّر التحقق من إصدار Android. يمكنك المحاولة لاحقًا.'};
    }else res=await checkAppUpdate();
    syncProg();
    chkBtn.disabled=false;
    chkBtn.textContent='التحقق من التحديثات';
    stEl.textContent=res.message;
    if(res.status==='ready'){
      stEl.className='info-status warn';
      badgeEl.className='info-badge warn';
      badgeEl.textContent='يتوفر تحديث جديد';
      applyBtn.hidden=false;
    }else if(res.status==='available'){
      stEl.className='info-status warn';
      badgeEl.className='info-badge warn';
      badgeEl.textContent='يتوفر تحديث جديد';
    }else if(res.status==='latest'){
      stEl.className='info-status ok';
      badgeEl.className='info-badge ok';
      badgeEl.textContent='محدَّث';
    }else if(res.status==='offline'||res.status==='error'){
      stEl.className='info-status warn';
    }
  };
  applyBtn.onclick=()=>applyAppUpdate(false);
  $('#ok').onclick=()=>{sh.classList.remove('on');upd()};
  sh.classList.add('on');$('#ctx').style.display='none';
}

