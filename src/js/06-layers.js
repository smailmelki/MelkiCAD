/* ==================================================================
 * 06-layers.js
 * الطبقات: بنية الطبقات وقواعد الظهور والقفل، ولوحة إدارة الطبقات (إضافة، نقل،
 * دمج، حذف، وتحديد عناصر الطبقة).
 *
 * يعرّف: setLY، layerOf، shown، ed، printable، selectLayer، layerSettingsSheet، layerSheet
 * يعتمد على: 01-core.js، 05-persistence.js، 09-render.js، 22-toolbar.js
 * ================================================================== */

// الطبقات: LY=[{id,name,vis,lock,print}]، cl=الطبقة الحالية، كل شكل له ly (بدونه = الطبقة الأولى)
function setLY(d){
  LY=d&&d.LY&&d.LY.length?d.LY:[{id:'l1',name:'طبقة 1',vis:1,lock:0}];
  cl=d&&d.cl&&LY.some(l=>l.id===d.cl)?d.cl:LY[0].id;
  const c0=LY.find(l=>l.id===cl);
  if(c0)c0.vis=1
}

const layerOf=s=>LY.find(l=>l.id===s.ly)||LY[0]||{vis:1,lock:0},shown=s=>layerOf(s).vis!==0,ed=s=>{const l=layerOf(s);return l.vis!==0&&!l.lock},printable=s=>{const l=layerOf(s);return l.vis!==0&&l.print!==0};

function selectLayer(layerId){
  const lid=layerId||cl,first=LY[0].id;
  sel=shapes.map((s,i)=>{
    const sLid=(s.ly&&LY.some(l=>l.id===s.ly))?s.ly:first;
    return (sLid===lid&&ed(s))?i:-1;
  }).filter(i=>i>=0);
  const l=LY.find(x=>x.id===lid),name=l?l.name:'الطبقة';
  tool='select';
  if(sel.length){toast(`تم تحديد ${sel.length} عنصر في «${name}»`)}
  else{toast(`لا توجد عناصر قابلة للتعديل في «${name}»`)}
  upd();draw();
}

const LY_ICO={
  eyeOn:'<svg viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff:'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a16.7 16.7 0 0 1-3.3 4.2M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4.4-1"/></svg>',
  unlock:'<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.4-2"/></svg>',
  lock:'<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
};

function layerSettingsSheet(l,back){
  const sh=$('#sheet');
  sh.classList.remove('is-file-menu');
  const pr=l.print!==0;
  sh.innerHTML=`<b>إعدادات الطبقة: ${esc(l.name)}</b>`
    +`<label>لون الطبقة<input type="color" id="lsCol" class="layer-color" value="${esc(l.col||'#15324b')}"></label>`
    +`<label>نوع الخط الافتراضي<select id="lsType" class="layer-linetype"><option value="">متصل (افتراضي)</option><option value="continuous">متصل</option><option value="dashed">متقطع</option><option value="dotted">منقط</option><option value="dashdot">شرطة ونقطة</option><option value="center">محوري</option><option value="hidden">مخفي</option></select></label>`
    +`<div class="row"><button class="fl chip${pr?' on':''}" id="lsPrint">${pr?'الطباعة مفعّلة (تُطبع)':'لا تُطبع عند الطباعة'}</button><button class="fl" id="lsSel">تحديد عناصر الطبقة</button></div>`
    +`<button id="ok">رجوع</button>`;
  const lt=$('#lsType');lt.value=l.linetype||'';
  $('#lsCol').onchange=e=>{snap();l.col=e.target.value;save();draw()};
  lt.onchange=()=>{snap();l.linetype=lt.value||undefined;save();draw()};
  $('#lsPrint').onclick=e=>{
    snap();
    l.print=l.print===0?1:0;
    const on=l.print!==0;
    e.currentTarget.classList.toggle('on',on);
    e.currentTarget.textContent=on?'الطباعة مفعّلة (تُطبع)':'لا تُطبع عند الطباعة';
    save();
  };
  $('#lsSel').onclick=()=>{sh.classList.remove('on');selectLayer(l.id)};
  $('#ok').onclick=()=>{if(back)back();else{sh.classList.remove('on');upd()}};
  sh.classList.add('on');$('#ctx').style.display='none';
}

function layerSheet(){
  const sh=$('#sheet');
  sh.classList.remove('is-file-menu');
  sh.innerHTML='<div class="pl"></div><div class="row"><button class="fl" id="lnew">طبقة جديدة</button><button class="fl" id="lmv">نقل المحدد هنا</button><button class="fl" id="ldel">حذف الحالية</button></div><div class="row"><button class="fl" id="lmg">دمج الطبقات</button><button class="fl" id="lmc" hidden>إلغاء</button></div><button id="ok">تم</button>';
  let mm=0;const mg=new Set();
  const pl=sh.querySelector('.pl'),ch=()=>{const c0=LY.find(l=>l.id===cl);if(c0)c0.vis=1;sel=sel.filter(i=>ed(shapes[i]));save();upd();draw();fill()},
    btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;return b},
    ibtn=(svg,lbl,cls,fn)=>{const b=document.createElement('button');b.className='lr-ico'+(cls?' '+cls:'');b.innerHTML=svg;b.setAttribute('aria-label',lbl);b.title=lbl;b.onclick=fn;return b};
  const fill=()=>{pl.textContent='';LY.forEach(l=>{
    const r=document.createElement('div'),nm=document.createElement('input');
    r.className='lr'+(l.id===cl?' on':'');
    nm.value=l.name;
    nm.oninput=()=>{l.name=nm.value;save()};
    if(mm&&l.id!==cl)r.append(btn(mg.has(l.id)?'☑':'☐',()=>{mg.has(l.id)?mg.delete(l.id):mg.add(l.id);mgUi()}));
    r.append(
      btn(l.id===cl?'●':'○',()=>{cl=l.id;l.vis=1;mg.delete(cl);save();draw();mgUi()}),
      nm,
      ibtn(l.vis!==0?LY_ICO.eyeOn:LY_ICO.eyeOff,l.vis!==0?'ظاهرة (اضغط للإخفاء)':'مخفية (اضغط للإظهار)',l.vis===0?'off':'',()=>{
        if(l.id===cl&&l.vis!==0){toast('لا يمكن إخفاء الطبقة الحالية');return}
        snap();l.vis=l.vis!==0?0:1;ch()
      }),
      ibtn(l.lock?LY_ICO.lock:LY_ICO.unlock,l.lock?'مقفلة (اضغط للفتح)':'مفتوحة (اضغط للقفل)',l.lock?'locked':'',()=>{
        snap();l.lock=l.lock?0:1;ch()
      }),
      ibtn(LY_ICO.gear,'إعدادات الطبقة','',()=>layerSettingsSheet(l,layerSheet))
    );
    pl.append(r)})};
  fill();
  $('#lnew').onclick=()=>{snap();LY.push({id:uid(),name:`طبقة ${LY.length+1}`,vis:1,lock:0,col:'#15324b'});cl=LY[LY.length-1].id;save();fill()};
  $('#lmv').onclick=()=>{if(!sel.length){toast('حدّد أشكالًا أولًا');return}snap();sel.forEach(i=>{shapes[i].ly=cl});toast('تم النقل إلى الطبقة الحالية');ch()};
  let armed=0;
  // دمج: اختر طبقات لتنتقل أشكالها إلى الطبقة الحالية ثم تُحذف هي
  const mgUi=()=>{$('#lmg').textContent=mm?`دمج (${mg.size}) في الطبقة الحالية`:'دمج الطبقات';$('#lmc').hidden=!mm;fill()};
  $('#lmc').onclick=()=>{mm=0;mg.clear();mgUi()};
  $('#lmg').onclick=()=>{
    if(!mm){mm=1;mg.clear();toast('اختر الطبقات المراد دمجها');mgUi();return}
    if(!mg.size){toast('اختر طبقة واحدة على الأقل');return}
    snap();const first=LY[0].id;
    shapes.forEach(s=>{const id=s.ly&&LY.some(l=>l.id===s.ly)?s.ly:first;if(mg.has(id))s.ly=cl});
    LY=LY.filter(l=>!mg.has(l.id));mm=0;mg.clear();toast('تم دمج الطبقات');ch();mgUi();
  };
  $('#ldel').onclick=e=>{
    const b=e.currentTarget;
    if(LY.length<2){toast('لا يمكن حذف الطبقة الوحيدة');return}
    if(!armed){armed=1;b.textContent='تأكيد الحذف';setTimeout(()=>{armed=0;b.textContent='حذف الحالية'},3000);return}
    armed=0;b.textContent='حذف الحالية';
    const to=LY.find(l=>l.id!==cl).id,first=LY[0].id;snap();
    shapes.forEach(s=>{if((s.ly||first)===cl)s.ly=to});LY=LY.filter(l=>l.id!==cl);cl=to;ch();
  };
  $('#ok').onclick=()=>{sh.classList.remove('on');upd()};
  sh.classList.add('on');$('#ctx').style.display='none';
}

$('#lyb').onclick=()=>{$$('.gm').forEach(x=>x.classList.remove('on'));$('#smenu').classList.remove('on');layerSheet()};
