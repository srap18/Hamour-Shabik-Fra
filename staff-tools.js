(function () {
  const permissions = {ban:'الحظر',mute:'الكتم',lift_ban:'فك الحظر',lift_mute:'فك الكتم',gifts:'إهداء لاعب',reports:'الشكاوى والبلاغات',names:'سجل الأسماء',history:'سجل الإجراءات',finances:'سجل العملات'};
  const errors = {permission_denied:'هذه الصلاحية غير ممنوحة لك',email_required:'أدخل الإيميل وليس اسم اللاعب',account_not_found:'لم نجد حساباً مؤكداً بهذا الإيميل',bad_permissions:'الصلاحيات غير صحيحة',code_invalid:'الكود غير صالح أو متوقف أو منتهي',code_not_yours:'هذا الكود مخصص لحساب آخر',code_used:'سبق أن استخدمت هذا الكود',code_exhausted:'انتهى عدد مرات استخدام الكود',bad_code:'الكود من 8 إلى 64 حرفاً إنجليزياً أو رقماً',code_expired:'اختر موعداً مستقبلياً',storage_full:'مخزن السفن ممتلئ',vip_max:'تجاوز حد سفن VIP في الهدايا المعلقة',not_staff:'هذا الإجراء متاح للإدارة فقط'};
  let info = null, initialized = false, checking = false;
  const el = (tag,text,cls) => { const x=document.createElement(tag); if(text)x.textContent=text; if(cls)x.className=cls; return x; };
  const button = (text,fn) => { const b=el('button',text,'tb'); b.type='button'; b.onclick=fn; return b; };
  const input = (label,type='text') => { const x=el('input'); x.type=type; x.placeholder=label; x.setAttribute('aria-label',label); return x; };
  const msg = e => errors[e.message] || window.__SRV.msg(e);
  const fmt = items => items.map(x => (window.HS_GIFT_CATALOG[x.k] || x.k)+' × '+Number(x.q).toLocaleString('en-US')).join('، ');
  function panel(title) {
    document.querySelectorAll('.hs-owner-panel').forEach(x=>x.remove());
    const box=el('section',null,'hs-owner-panel'); box.setAttribute('role','dialog'); box.setAttribute('aria-label',title); box.append(el('h2',title));
    const status=el('div'); status.setAttribute('role','status'); box.append(status);
    box.append(button('عودة',()=>box.remove())); document.body.append(box);
    async function command(b,work,success) { b.disabled=true; status.textContent=''; try { const out=await work(); status.textContent=typeof success==='function'?success(out):success; } catch(e) { status.textContent=msg(e); } finally { b.disabled=false; } }
    return {box,status,command};
  }
  function itemsEditor(box) {
    const rows=el('div'); box.append(rows);
    function add() {
      const row=el('div',null,'hs-owner-row'),select=el('select'); select.setAttribute('aria-label','عنصر المتجر');
      for(const [key,name] of Object.entries(window.HS_GIFT_CATALOG)) { const opt=el('option',name); opt.value=key; select.append(opt); }
      const qty=input('الكمية','number'); qty.min='1'; qty.max='10000000000'; qty.step='1'; qty.value='1';
      row.append(select,qty,button('×',()=>row.remove())); row.lastChild.setAttribute('aria-label','حذف العنصر'); rows.append(row);
    }
    add(); box.append(button('إضافة عنصر',add));
    return () => Array.from(rows.children).map(row=>({k:row.querySelector('select').value,q:Number(row.querySelector('input').value)}));
  }
  function ranks() {
    const {box,status,command}=panel('إدارة المشرفين'); const email=input('إيميل المشرف','email'),grid=el('div',null,'hs-owner-perms'),checks={};
    for(const [key,name] of Object.entries(permissions)) { const label=el('label'); const x=el('input');x.type='checkbox';x.value=key;checks[key]=x;label.append(x,el('span',name));grid.append(label); }
    const list=el('div'); box.append(email,grid,list);
    async function refresh() { const rows=await window.__SRV.call('staff_roles',{}); list.replaceChildren(); rows.forEach(row=>{
      const record=el('div',null,'hs-owner-record'); record.append(el('div',row.email+' — '+(row.role==='dev'?'المطور':'مشرف')));
      if(row.role==='mod')record.append(button('تعديل الصلاحيات',()=>{email.value=row.email;Object.entries(checks).forEach(([k,x])=>x.checked=(row.permissions||[]).includes(k));})); list.append(record);
    }); }
    for(const [title,role] of [['حفظ صلاحيات المشرف','mod'],['إزالة صلاحية المشرف',null]]) {
      const b=button(title,()=>{if(!email.reportValidity()||!email.value.trim())return; if(!confirm(title+': '+email.value.trim()+'؟'))return;
        command(b,async()=>{await window.__SRV.call('staff_set',{p_email:email.value.trim(),p_role:role,p_permissions:Object.entries(checks).filter(([,x])=>x.checked).map(([k])=>k)});await refresh();},'تم تحديث الصلاحيات');});box.append(b);
    }
    refresh().catch(e=>status.textContent=msg(e));
  }
  function gifts() {
    const {box,status,command}=panel('الأكواد والمنح');
    const mode=el('select');mode.setAttribute('aria-label','نوع العملية');
    [['code','إنشاء كود هدية'],['one','إهداء شخص مباشرة'],['all','منح جميع الحسابات الحالية']].forEach(([v,n])=>{const o=el('option',n);o.value=v;mode.append(o);});box.append(mode);
    const codeFields=el('div',null,'hs-code-fields');
    const audience=el('select');audience.setAttribute('aria-label','المستفيد');[['all','الجميع'],['one','شخص بالإيميل']].forEach(([v,n])=>{const o=el('option',n);o.value=v;audience.append(o);});
    const email=input('إيميل المستفيد','email'),max=input('عدد مرات الاستخدام (اتركه فارغًا بلا حد)','number'),exp=input('انتهاء الكود (اختياري)','datetime-local');
    max.min='1';max.max='1000000';max.step='1';
    codeFields.append(el('p','سيُنشأ كود عشوائي تلقائيًا؛ لا تحتاج لكتابته.'),audience,email,max,exp);box.append(codeFields);
    const getItems=itemsEditor(box),list=el('div',null,'hs-code-list'),listTitle=el('h3','الأكواد المنشأة');
    async function refresh() {const rows=await window.__SRV.call('codes_list',{});list.replaceChildren();if(!rows.length){list.append(el('p','لا توجد أكواد بعد.'));return;}rows.forEach(c=>{
      const row=el('div',null,'hs-owner-record hs-code-record'),state=!c.enabled?'متوقف':c.expires_at&&new Date(c.expires_at)<=new Date()?'منتهي':'نشط';
      row.append(el('strong',c.code),el('div',(c.email||'متاح للجميع')+' — '+state),el('div',fmt(c.items)),el('div','عدد الاستخدامات: '+Number(c.uses).toLocaleString('en-US')+(c.max_uses?' من '+Number(c.max_uses).toLocaleString('en-US'):' (بلا حد)')));
      const actions=el('div',null,'hs-code-actions');
      actions.append(button('نسخ الكود',async()=>{try{await navigator.clipboard.writeText(c.code);status.textContent='تم نسخ الكود: '+c.code;}catch{status.textContent='الكود: '+c.code;}}));
      if(c.enabled){const stop=button('تعطيل الكود',()=>{if(confirm('تعطيل '+c.code+'؟ لن يستطيع أحد استخدامه بعد ذلك.'))command(stop,async()=>{await window.__SRV.call('code_disable',{p_id:c.id});await refresh();},'تم تعطيل الكود');});actions.append(stop);}
      const del=button('حذف الكود',()=>{if(confirm('حذف '+c.code+' نهائيًا من القائمة؟'))command(del,async()=>{await window.__SRV.call('code_delete',{p_id:c.id});await refresh();},'تم حذف الكود');});actions.append(del);
      row.append(actions);list.append(row);
    });}
    const save=button('',()=>{if(!email.hidden&&(!email.value.trim()||!email.reportValidity()))return;
      const items=getItems();if(!items.length||items.some(x=>!Number.isSafeInteger(x.q)||x.q<1)){status.textContent='أدخل كمية صحيحة لكل عنصر';return;}
      const action=mode.value==='code'?'code_create':mode.value==='one'?'grant_one':'grant_all';
      if(!confirm((mode.value==='all'?'منح جميع الحسابات الحالية':mode.value==='code'?'إنشاء كود هدية عشوائي':'إرسال الهدية')+'\n'+fmt(items)+'؟'))return;
      const args={p_items:items};if(!email.hidden)args.p_email=email.value.trim();if(action==='code_create'){if(max.value)args.p_max_uses=Number(max.value);if(exp.value)args.p_expires_at=new Date(exp.value).toISOString();}
      command(save,async()=>{const result=await window.__SRV.call(action,args);if(action==='code_create')await refresh();return result;},r=>action==='grant_all'?'أرسلت الهدايا إلى '+r.count+' حساب':action==='code_create'?'تم إنشاء الكود: '+r.code:'وصلت الهدية إلى صندوق اللاعب');
    });
    function state(){const coding=mode.value==='code';codeFields.hidden=!coding;email.hidden=mode.value==='all'||(coding&&audience.value==='all');listTitle.hidden=list.hidden=!coding;save.textContent=coding?'إنشاء كود عشوائي':mode.value==='one'?'إرسال الهدية':'منح الجميع';status.textContent='';}
    mode.onchange=()=>{state();if(mode.value==='code')refresh().catch(e=>status.textContent=msg(e));};audience.onchange=state;state();box.append(save,listTitle,list);refresh().catch(e=>status.textContent=msg(e));
  }
  function redeem() {
    const {box,status,command}=panel('استبدال كود');const code=input('كود الهدية');box.append(code);
    const b=button('استبدال',()=>command(b,()=>window.__SRV.call('code_redeem',{p_code:code.value.trim()}),'وصلت الهدية إلى صندوق الهدايا'));box.append(b);
    const collect=button('جمع الهدايا',()=>command(collect,async()=>{const r=await window.__SRV.call('gift_box_collect',{});await window.__SRV.call('get_state',{});return r;},r=>'تم جمع: '+fmt(r.items)));box.append(collect);
  }
  function moderatorHub() {
    const {box,command}=panel('صلاحيات المشرف'); const name=input('اسم اللاعب');box.append(name);
    const allowed=info.permissions||[];
    for(const key of ['ban','mute','lift_ban','lift_mute'])if(allowed.includes(key)){
      const b=button(permissions[key],()=>{if(!name.value.trim())return; if(!confirm(permissions[key]+' '+name.value.trim()+'؟'))return;
        command(b,()=>window.__SRV.call(key.startsWith('lift')?'adm_lift':'adm_act2',{p_name:name.value.trim(),p_kind:key.includes('ban')?'ban':'mute',p_days:Number(days.value)}),'تم تنفيذ الإجراء');});box.append(b);
    }
    const days=el('select');days.setAttribute('aria-label','مدة الإجراء');[1,3,5,10,30].forEach(v=>{const o=el('option',v+' يوم');o.value=v;days.append(o);});box.append(days);
    if(allowed.includes('gifts')){const getItems=itemsEditor(box);const b=button('إرسال هدية',()=>command(b,()=>window.__SRV.call('adm_gift2',{p_name:name.value.trim(),p_items:getItems()}),'وصلت الهدية إلى صندوق اللاعب'));box.append(b);}
    const records=el('div');box.append(records);
    for(const [key,fn,args] of [['reports','adm_alerts_k',{p_feed:true}],['reports','adm_alerts_k',{p_feed:false}],['names','adm_names',{}],['history','adm_recent',{}],['finances','money_days',{p_kind:'gain_money'}],['finances','money_days',{p_kind:'spend_money'}],['finances','money_days',{p_kind:'spend_gold'}]])if(allowed.includes(key)){
      const title=permissions[key]+(key==='reports'?(args.p_feed?' — الشكاوى':' — البلاغات'):key==='finances'?' — '+({gain_money:'المكاسب',spend_money:'صرف العملات',spend_gold:'صرف الذهب'}[args.p_kind]):'');
      const b=button(title,()=>command(b,async()=>{const result=await window.__SRV.call(fn,args);records.replaceChildren();(result.items||result).forEach(row=>{const r=el('div',null,'hs-owner-record');r.textContent=[row.name||row.to_name||row.day,row.body||row.note||row.kind,row.s!==undefined?Number(row.s).toLocaleString('en-US'):''].filter(Boolean).join(' — ');records.append(r);});},'تم عرض السجل'));box.append(b);
    }
  }
  async function check() {
    if(checking||!window.__SRV||document.getElementById('hsLogin'))return;checking=true;
    try {
      if(document.getElementById('admBanPg')) {
        const access=await window.__SRV.call('ban_info',{});
        if(!access.ban_ms)location.reload();
        return;
      }
      info=await window.__SRV.call('staff_me',{});
      if(info.role&&!initialized){initialized=true;window.__admInit();}
      if(!info.role&&initialized){location.reload();return;}
      if(info.role==='mod'){const b=document.getElementById('admBtn');if(b){b.style.display='';b.onclick=moderatorHub;}}
      if(info.role==='dev'){const parent=document.getElementById('pgAdm');if(parent&&!document.getElementById('staffRanks')){const b=button('إدارة المشرفين',ranks);b.id='staffRanks';parent.append(b);const gift=button('الأكواد والمنح',gifts);gift.id='ownerGifts';parent.append(gift);}}
      for(const id of ['stTg','stDv'])document.getElementById(id)?.remove();
      const settings=document.getElementById('tvSet');if(settings&&!document.getElementById('hsRedeem')){const b=button('استبدال كود',redeem);b.id='hsRedeem';settings.append(b);}
    } catch (_) { /* Authentication failures never reveal staff controls. */ } finally {checking=false;}
  }
  setInterval(check,6000);check();
})();
