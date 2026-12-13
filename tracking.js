(() => {
  const {slots}=SofraCatalog;
  const key='sofra-journal-v1';
  const $=id=>document.getElementById(id);
  const number=(value,maximumFractionDigits=0)=>new Intl.NumberFormat('ar-EG',{maximumFractionDigits}).format(value);
  function dateKey(date=new Date()) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  function clean(payload) {
    if(payload?.version!==1 || !payload.days || Array.isArray(payload.days) || typeof payload.days!=='object') throw Error('اختار نسخة سجل بصيغة JSON من سُفرة.');
    const result={};
    for(const [date,day] of Object.entries(payload.days)) {
      if(!/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(Date.parse(date)) || !day || !Array.isArray(day.meals) || day.meals.length!==4) continue;
      const meals=day.meals.map(value=>Number.isInteger(value)&&value>=0&&value<=5000 ? value : null);
      const water=Number.isInteger(day.water)&&day.water>=0&&day.water<=40 ? day.water : null;
      const weight=Number.isFinite(day.weight)&&day.weight>=35&&day.weight<=300 ? day.weight : null;
      if(meals.some(value=>value!==null)||water!==null||weight!==null) result[date]={meals,water,weight};
    }
    return result;
  }
  function start({currentDay,download,message,create}) {
    let days={};
    try { days=clean(JSON.parse(localStorage.getItem(key))); } catch {}
    const fields=$('journal-meals');
    for(const [index,name] of slots.entries()) {
      const row=create('div',undefined,'journal-row');
      const label=create('label',name+' · السعرات الفعلية');
      const input=create('input');
      Object.assign(input,{type:'number',min:'0',max:'5000',step:'1',inputMode:'numeric',id:'journal-meal-'+index,placeholder:'لسه متسجلتش'});
      label.append(input);
      const use=create('button','أكلت حصة الخطة','outline compact');
      use.type='button';
      use.addEventListener('click',()=>{
        input.value=Math.round(currentDay().entries[index].nutrition.k);
        input.focus();
      });
      const skip=create('button','تخطّيتها','outline compact');
      skip.type='button';
      skip.addEventListener('click',()=>{input.value='0';input.focus();});
      row.append(label,use,skip);
      fields.append(row);
    }
    function fill() {
      const record=days[$('journal-date').value];
      slots.forEach((_,index)=>{$('journal-meal-'+index).value=record?.meals[index] ?? '';});
      $('journal-water').value=record?.water ?? '';
      $('journal-weight').value=record?.weight ?? '';
      renderHistory();
    }
    function renderHistory() {
      const date=$('journal-date').value;
      const record=days[date];
      const macros=$('journal-metrics');
      const meals=record?.meals.filter(value=>value!==null) || [];
      const total=meals.reduce((n,value)=>n+value,0);
      macros.replaceChildren(create('span',number(total)+' سعر مسجّل'),create('span',number(meals.length)+' من ٤ وجبات'),
        create('span',number(record?.water||0)+' كوباية مية'));
      $('journal-calendar').replaceChildren(...Array.from({length:28},(_,i)=>{
        const item=new Date();
        item.setDate(item.getDate()-27+i);
        const id=dateKey(item);
        const button=create('button',number(item.getDate()),'outline compact');
        button.type='button';
        button.classList.toggle('has-entry',Object.hasOwn(days,id));
        button.setAttribute('aria-pressed',id===date);
        button.setAttribute('aria-label',id+'، '+(Object.hasOwn(days,id)?'فيه تسجيل':'من غير تسجيل'));
        button.addEventListener('click',()=>{
          $('journal-date').value=id;fill();message('journal-message','');
          $('journal-calendar').children[i].focus();
        });
        return button;
      }));
      const weights=Object.entries(days).filter(([,entry])=>entry.weight!==null).sort(([a],[b])=>a.localeCompare(b)).slice(-4);
      $('journal-weight-history').textContent=weights.length ?
        'آخر قياسات الوزن · '+weights.map(([day,entry])=>day+'  '+number(entry.weight,1)+' كجم').join('  /  ') : 'قياسات الوزن هتظهر هنا بعد التسجيل.';
    }
    function save() {
      localStorage.setItem(key,JSON.stringify({version:1,days}));
    }
    function open(slot) {
      const date=$('journal-date');
      date.max=dateKey();
      date.value=date.max;
      fill();
      message('journal-message','');
      $('journal-dialog').showModal();
      if(Number.isInteger(slot)) $('journal-meal-'+slot).focus();
    }
    $('journal-date').addEventListener('change',()=>{if($('journal-date').checkValidity()) fill();});
    $('journal-form').addEventListener('submit',event=>{
      event.preventDefault();
      const date=$('journal-date');
      if(!date.reportValidity()) return;
      const read=id=>$(id).value==='' ? null : +$(id).value;
      const value={meals:slots.map((_,i)=>read('journal-meal-'+i)),water:read('journal-water'),weight:read('journal-weight')};
      if(value.meals.every(value=>value===null) && value.water===null && value.weight===null) delete days[date.value];
      else days[date.value]=value;
      try { save(); renderHistory(); message('journal-message','تم حفظ السجل.'); }
      catch { message('journal-message','المتصفح مقدرش يحفظ البيانات. نزّل نسخة من سجلك علشان تحتفظ بيها.',true); }
    });
    $('export-journal').addEventListener('click',()=>download(new Blob([JSON.stringify({version:1,days},null,2)],{type:'application/json'}),'Sofra-Journal.json'));
    $('import-journal').addEventListener('change',async event=>{
      const file=event.target.files[0];
      if(!file) return;
      try {
        if(file.size>2_000_000) throw Error('ملف السجل أكبر من الحجم المدعوم.');
        const imported=clean(JSON.parse(await file.text()));
        days={...imported,...days};
        save();fill();message('journal-message','تمت إضافة الأيام من النسخة. التسجيل الموجود عندك له الأولوية.');
      } catch(error) { message('journal-message',error instanceof SyntaxError ? 'الملف مش نسخة سجل صالحة.' : error.message,true); }
      finally {event.target.value='';}
    });
    return {open};
  }
  globalThis.SofraTracking={start,clean,dateKey};
})();
