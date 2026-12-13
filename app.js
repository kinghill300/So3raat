(() => {
  const {foods, slots, tagLabels} = SofraCatalog;
  const engine=SofraPlanner;
  const $ = id => document.getElementById(id);
  const number = (n,d=0) => new Intl.NumberFormat('ar-EG',{maximumFractionDigits:d}).format(n);
  const storageKey='sofra-meal-planner-v1';
  const create=(type,txt,className)=> {
    const el=document.createElement(type);
    if(txt !== undefined) el.textContent=txt;
    if(className) el.className=className;
    return el;
  };
  function message(id,text,warning=false) {
    const node=$(id);
    node.hidden=!text;
    node.textContent=text||'';
    node.classList.toggle('error',warning);
  }
  const storage = {profile:null, manual:null, exclusions:[], calorie:null, mode:'balanced'};
  let restored;
  try { restored=JSON.parse(localStorage.getItem(storageKey)); } catch {}
  if(restored?.profile) storage.profile=restored.profile;
  if(Number.isInteger(restored?.manual?.target) && restored.manual.target>=1200 && restored.manual.target<=5000) storage.manual=restored.manual;
  if(Object.hasOwn(engine.modes,restored?.mode)) storage.mode=restored.mode;
  if(Array.isArray(restored?.exclusions)) storage.exclusions=restored.exclusions.filter(key=>key.startsWith('tag:') ? tagLabels[key.slice(4)] : foods[key]);
  let estimate=null, plan=null, week=0, day=0, swap=null, component=null, buildSlot=null;
  try {
    if(storage.manual) estimate=manualEstimate(storage.manual.target);
    else if(storage.profile) estimate=engine.calculate(storage.profile);
    if(restored?.plan && Array.isArray(restored.plan.exclusions) && Number.isFinite(restored.plan.target) && restored.plan.macros) {
      const days=engine.restore(restored.plan.days,restored.plan.target);
      if(days) plan={...restored.plan,days};
    }
  } catch {}
  if(estimate) storage.calorie=Number.isInteger(restored?.calorie) ? restored.calorie : estimate.target;
  function persist() {
    const record={profile:storage.profile,manual:storage.manual,mode:storage.mode,exclusions:storage.exclusions,calorie:storage.calorie,plan:plan && {
      target:plan.target,macros:plan.macros,exclusions:plan.exclusions,mode:plan.mode,
      days:plan.days.map(day=>day.entries.map(entry=>({id:entry.meal.id,cal:entry.cal,fixed:entry.fixed})))
    }};
    try { localStorage.setItem(storageKey,JSON.stringify(record)); } catch {}
  }
  function stage(index,scroll=true) {
    if(index===2&&!estimate || index===3&&!plan) return;
    for(let i=1;i<=3;i++) {
      $('stage-'+i).hidden=i!==index;
      const li=$('step-'+i);
      if(i===index) li.setAttribute('aria-current','step');
      else li.removeAttribute('aria-current');
      li.querySelector('button').disabled=i===2&&!estimate || i===3&&!plan;
    }
    $('nav-plan').hidden=!plan;
    if(index===2) refreshPrefs();
    if(index===3) renderDay();
    if(scroll) $('calculator').scrollIntoView({block:'start'});
  }

  const foodList=Object.values(foods).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  for(const id of ['specific-food','converter-original','converter-alternative']) {
    $(id).append(...foodList.map(food=>{
      const option=create('option',food.name);
      option.value=food.id;
      return option;
    }));
  }
  $('converter-original').value='rice';
  $('converter-alternative').value='boiledPotato';
  $('catalog-short').textContent=number(engine.count);
  for(const [id,name] of Object.entries(tagLabels)) {
    const label=create('label',undefined,'chip');
    const checkbox=create('input');
    checkbox.type='checkbox';
    checkbox.value='tag:'+id;
    checkbox.addEventListener('change',()=>{
      if(checkbox.checked) storage.exclusions.push(checkbox.value);
      else storage.exclusions=storage.exclusions.filter(key=>key!==checkbox.value);
      persist();
    });
    label.append(checkbox,name);
    $('exclusions').append(label);
  }
  function showSummary() {
    const panel=$('calculated-summary');
    $('initial-summary').hidden=!!estimate;
    panel.hidden=!estimate;
    if(!estimate) return;
    const headline=create('div',number(estimate.target)+' ','big-metric');
    headline.append(create('small','سعر / يوم'));
    const proceed=create('button','اختار تفضيلاتك ←','primary');
    proceed.type='button';
    proceed.addEventListener('click',()=>stage(2));
    panel.replaceChildren(headline,
      ...(estimate.manual ? [create('p','هدف السعرات اللي دخلته بنفسك.')] : [
        create('p','سعرات التثبيت التقديرية '+number(estimate.maintenance)+' سعر يوميًا.'),
        create('p','الحرق في الراحة '+number(estimate.rmr)+' سعر يوميًا.')]),proceed);
  }
  $('profile').addEventListener('submit',event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const profile={sex:data.get('sex'),age:+data.get('age'),height:+data.get('height'),weight:+data.get('weight'),
      activity:+data.get('activity'),goal:data.get('goal')};
    try {
      estimate=engine.calculate(profile);
      if(storage.manual||JSON.stringify(profile)!==JSON.stringify(storage.profile)) storage.calorie=estimate.target;
      storage.manual=null;
      storage.profile=profile;
      message('profile-error','');
      showSummary();
      stage(1,false);
      persist();
      if(window.matchMedia('(max-width:700px)').matches) $('calculated-summary').scrollIntoView({block:'nearest'});
      $('calculated-summary').querySelector('button').focus({preventScroll:true});
    } catch(error) { message('profile-error',error.message,true); }
  });
  function renderExcluded() {
    const active=storage.exclusions.filter(id=>foods[id]);
    $('extra-chips').replaceChildren(...active.map(id=>{
      const button=create('button',foods[id].name+' ×','chip active');
      button.type='button';
      button.setAttribute('aria-label','إلغاء استبعاد '+foods[id].name);
      button.addEventListener('click',()=>{
        storage.exclusions=storage.exclusions.filter(key=>key!==id);
        renderExcluded();
        persist();
      });
      return button;
    }));
    for(const option of $('specific-food').options) option.disabled=active.includes(option.value);
  }
  function refreshPrefs() {
    const target=$('custom-target');
    target.min=estimate.manual ? estimate.minimum : Math.max(estimate.minimum,estimate.maintenance-1050, estimate.bmi<18.5 ? estimate.maintenance : 0);
    target.max=estimate.maximum;
    target.value=clampToRange(storage.calorie,target);
    $('prefs-energy').textContent='هدف البداية '+number(estimate.target)+' سعر. تقدر تعدّله بين '+number(+target.min)+' و'+number(+target.max)+' سعر يوميًا.';
    document.querySelectorAll('#exclusions input').forEach(input=>{ input.checked=storage.exclusions.includes(input.value); });
    renderExcluded();
    renderModes();
    message('prefs-error','');
  }
  function clampToRange(value,input) {
    return Math.min(Math.max(value,+input.min),+input.max);
  }
  $('custom-target').addEventListener('change',event=>{
    if(!event.target.value || !event.target.checkValidity()) return;
    storage.calorie=+event.target.value;
    persist();
  });
  $('add-food').addEventListener('click',()=>{
    const select=$('specific-food');
    if(!select.value||storage.exclusions.includes(select.value)) return;
    storage.exclusions.push(select.value);
    select.value='';
    renderExcluded();
    persist();
  });
  $('generate').addEventListener('click',()=>{
    const targetInput=$('custom-target');
    if(!targetInput.value || !targetInput.checkValidity()) {
      message('prefs-error','ادخل رقم صحيح بين '+number(+targetInput.min)+' و'+number(+targetInput.max)+' سعر.',true);
      targetInput.focus();
      return;
    }
    const target=+targetInput.value;
    const weight=storage.manual ? storage.manual.weight : storage.profile?.weight;
    const macros=engine.macroTarget(target,weight,storage.mode);
    try {
      const exclusions=engine.exclusionsFor(storage.exclusions,storage.mode);
      const pools=engine.eligible(exclusions);
      plan={target,macros,exclusions,mode:storage.mode,days:engine.generate(pools,target,macros,Date.now())};
      storage.calorie=target;
      week=0; day=0;
      persist();
      stage(3);
    } catch(error) { message('prefs-error',error.message,true); }
  });
  document.querySelectorAll('[data-stage]').forEach(button=>button.addEventListener('click',()=>stage(+button.dataset.stage)));
  $('nav-plan').addEventListener('click',()=>stage(3));

  function tab(label,onClick,active) {
    const button=create('button',label);
    button.type='button';
    button.setAttribute('aria-pressed',active);
    button.addEventListener('click',onClick);
    return button;
  }
  function focusedTabs(id,index) {
    $(id).children[index]?.focus({preventScroll:true});
  }
  function renderDay(notice) {
    if(!plan) return;
    const current=plan.days[week*7+day];
    $('plan-intro').textContent=engine.getMode(plan.mode).label+' · '+number(plan.target)+' سعر يوميًا · هدف البروتين '+number(plan.macros.p)+' جم';
    $('open-shopping').textContent='مشتريات الأسبوع '+number(week+1);
    $('week-tabs').replaceChildren(...Array.from({length:4},(_,index)=>tab('الأسبوع '+number(index+1),()=>{
      week=index; day=0; renderDay(); focusedTabs('week-tabs',week);
    },week===index)));
    $('day-tabs').replaceChildren(...Array.from({length:7},(_,index)=>tab('اليوم '+number(week*7+index+1),()=>{
      day=index; renderDay(); focusedTabs('day-tabs',day);
    },day===index)));
    const describe=create('div');
    describe.append(create('h3','مجموع اليوم '+number(week*7+day+1)),create('p','هدف اليوم '+number(plan.target)+' سعر. كل الأوزان للأكل الجاهز.'));
    const metrics=create('div',undefined,'day-nutrients');
    for(const [key,label] of [['k','سعر حراري'],['p','جم بروتين'],['c','جم كارب'],['f','جم دهون'],['fiber','جم ألياف']]) {
      const metric=create('div');
      metric.append(create('b',number(current.totals[key])),create('span',label));
      metrics.append(metric);
    }
    $('day-summary').replaceChildren(describe,metrics);
    const largeGap=Math.abs(current.delta)>12;
    const difference=largeGap ? ' الفرق عن الهدف '+number(Math.abs(current.delta))+' سعر '+(current.delta>0?'زيادة':'أقل')+'. غيّر حجم البديل أو فك تثبيت وجبة لإتاحة تعديل أكبر.' : '';
    message('plan-status',(notice||'')+difference,largeGap);
    $('meals').replaceChildren(...current.entries.map((entry,index)=>{
      const card=create('article',undefined,'card meal-card');
      const head=create('div',undefined,'meal-hd');
      head.append(create('span',slots[index]),create('b',number(entry.nutrition.k)+' سعر'));
      const list=create('ul');
      for(const item of entry.items) {
        const line=create('li');
        line.append(create('span',foods[item.id].name),create('span',number(item.grams)+' جم'));
        list.append(line);
      }
      const actions=create('div',undefined,'meal-actions');
      const change=create('button','غيّر الوجبة','outline');
      change.type='button';
      change.dataset.change=String(index);
      change.setAttribute('aria-label','غيّر وجبة '+slots[index]);
      change.addEventListener('click',()=>openSwap(index));
      const replace=create('button','بدّل مكوّن','outline');
      replace.type='button';
      replace.dataset.replace=String(index);
      replace.setAttribute('aria-label','بدّل مكوّن من '+slots[index]);
      replace.addEventListener('click',()=>openConverter(index));
      const lock=create('button',entry.fixed?'فك تثبيت الحصة':'ثبّت الحصة','outline lock');
      lock.type='button';
      lock.dataset.lock=String(index);
      lock.setAttribute('aria-pressed',entry.fixed);
      lock.addEventListener('click',()=>{
        plan.days[week*7+day]=engine.toggleFixed(current,index,plan.target);
        persist();
        renderDay(entry.fixed?'تم فك تثبيت الحصة.':'تم تثبيت الحصة عند التعديلات الجاية.');
        document.querySelector('[data-lock="'+index+'"]').focus({preventScroll:true});
      });
      const build=action('ركّب وجبة','تركيب وجبة '+slots[index],()=>openBuilder(index));
      const log=action('سجّل أكلك','سجّل وجبة '+slots[index],()=>journal.open(index));
      actions.append(change,replace,build,lock,log);
      card.append(head,create('h4',foods[entry.meal.main].name),list,
        create('p',number(entry.nutrition.p)+' جم بروتين · '+number(entry.nutrition.c)+' جم كارب · '+number(entry.nutrition.f)+' جم دهون'),actions);
      return card;
    }));
  }

  const normalize=txt=>txt.toLowerCase().normalize('NFD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
  function openSwap(slot) {
    const current=plan.days[week*7+day].entries[slot];
    const pool=engine.eligible(plan.exclusions)[slot].slice();
    pool.sort((a,b)=>Math.abs(a.base.k-current.cal)-Math.abs(b.base.k-current.cal));
    const distinct=new Map();
    for(const meal of pool) if(!distinct.has(meal.main)) distinct.set(meal.main,meal);
    const top=new Set(distinct.values());
    const candidates=[current.meal,...top,...pool.filter(meal=>!top.has(meal))].filter((meal,index)=>index===0||meal.id!==current.meal.id);
    swap={slot,candidates,selected:null,page:0,index:week*7+day};
    $('swap-search').value='';
    $('swap-form').hidden=true;
    $('swap-title').textContent='بدائل '+slots[slot];
    $('swap-context').textContent='حصة الوجبة الحالية '+number(current.nutrition.k)+' سعر. اختار بديل أو عدّل نفس الوجبة.';
    renderSwap();
    $('swap-dialog').showModal();
    $('swap-search').focus();
  }
  function renderSwap(focusIndex=-1) {
    const query=normalize($('swap-search').value.trim()).split(/\s+/).filter(Boolean);
    const filtered=swap.candidates.filter(meal=>{
      const name=normalize(meal.name);
      return query.every(term=>name.includes(term));
    });
    const pageSize=18;
    const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
    swap.page=Math.min(pages-1,swap.page);
    const options=filtered.slice(swap.page*pageSize,(swap.page+1)*pageSize).map(meal=>{
      const button=create('button',meal.name,'swap-option');
      button.type='button';
      button.setAttribute('aria-pressed',swap.selected?.id===meal.id);
      const {k,p}=meal.base;
      button.append(create('span','الحصة المرجعية '+number(k)+' سعر · '+number(p)+' جم بروتين'));
      button.addEventListener('click',()=>{
        swap.selected=meal;
        for(const option of $('swap-results').querySelectorAll('button')) option.setAttribute('aria-pressed',option===button);
        configureSwap();
      });
      return button;
    });
    $('swap-results').replaceChildren(...(options.length?options:[create('p','مفيش بديل مطابق. جرّب كلمة تانية.','hint')]));
    $('swap-results').scrollTop=0;
    const pageButton=(label,step,disabled)=>{
      const button=create('button',label,'outline compact');
      button.disabled=disabled;
      button.type='button';
      button.addEventListener('click',()=>{swap.page+=step;renderSwap(step<0?0:2);});
      return button;
    };
    const previous=pageButton('السابق',-1,swap.page===0);
    const next=pageButton('التالي',1,swap.page===pages-1);
    $('swap-pagination').replaceChildren(previous,create('span',number(filtered.length)+' اختيار · '+number(swap.page+1)+' / '+number(pages)),next);
    if(focusIndex>=0) {
      const item=$('swap-pagination').children[focusIndex];
      if(!item.disabled) item.focus({preventScroll:true});
      else options[0]?.focus({preventScroll:true});
    }
  }
  function configureSwap() {
    const current=plan.days[swap.index];
    const meal=swap.selected;
    const input=$('swap-kcal');
    input.min=Math.ceil(meal.base.k*engine.minimumScale);
    input.max=Math.floor(meal.base.k*engine.maximumScale);
    const recommended=engine.maxSwap(current,swap.slot,meal,plan.target);
    input.value=clampToRange(Math.min(Math.round(current.entries[swap.slot].cal),recommended),input);
    $('swap-limit').textContent='الحصة المتاحة '+number(+input.min)+'–'+number(+input.max)+' سعر. '+(recommended>=+input.min
      ? 'لضبط اليوم مع الحصص المثبّتة، خليك في حدود '+number(recommended)+' سعر.'
      : 'الحصص المثبّتة مش سايبة مساحة كافية للبديل ده.');
    $('swap-form').hidden=false;
    updatePreview();
    input.focus({preventScroll:true});
    $('swap-form').scrollIntoView({block:'nearest'});
  }
  function updatePreview() {
    const numberEntered=+$('swap-kcal').value;
    const preview=$('swap-preview');
    message('swap-error','');
    if(!numberEntered || !$('swap-kcal').checkValidity()) {preview.textContent='ادخل سعرات داخل النطاق المتاح.';return;}
    const portion=engine.portion(swap.selected,numberEntered);
    preview.replaceChildren(create('p',portion.meal.name),
      create('p',portion.items.map(item=>foods[item.id].name+' '+number(item.grams)+' جم').join(' · '),'hint'),
      create('p',number(portion.nutrition.k)+' سعر · '+number(portion.nutrition.p)+' جم بروتين','hint'));
  }
  $('swap-kcal').addEventListener('input',updatePreview);
  $('swap-search').addEventListener('input',()=>{swap.page=0;renderSwap();});
  $('swap-form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!swap?.selected||!$('swap-kcal').checkValidity()) return;
    const updated=engine.updateDay(plan.days[swap.index],swap.slot,swap.selected.id,+$('swap-kcal').value,plan.target);
    if(Math.abs(updated.delta)>12) {
      message('swap-error','الحصة دي هتخلّي اليوم '+number(Math.abs(updated.delta))+' سعر '+(updated.delta>0?'فوق':'تحت')+' الهدف. غيّر حجم الحصة، أو اقفل البدائل وفك تثبيت وجبة تانية.',true);
      return;
    }
    const slot=swap.slot;
    plan.days[swap.index]=updated;
    persist();
    $('swap-dialog').close();
    renderDay('تم تبديل '+slots[slot]+' وإعادة حساب حصص اليوم.');
    document.querySelector('[data-change="'+slot+'"]').focus({preventScroll:true});
  });

  function makeOption(value,label) {
    const option=create('option',label);
    option.value=value;
    return option;
  }
  function openConverter(slot) {
    const isComponent=Number.isInteger(slot);
    const index=week*7+day;
    const meal=isComponent ? plan.days[index].entries[slot] : null;
    component=meal ? {slot,index,meal,result:null} : null;
    $('converter-context').textContent=meal ? 'بدّل مكوّن من '+slots[slot]+' مع تثبيت باقي مكونات الوجبة، وسُفرة تضبط حصص باقي اليوم.' :
      'اعرف كام جرام من البديل يساوي حصتك في السعرات أو البروتين.';
    const original=$('converter-original'), alt=$('converter-alternative'), grams=$('converter-grams');
    original.replaceChildren(...(meal
      ? meal.items.map((item,i)=>makeOption(i,foods[item.id].name))
      : foodList.map(food=>makeOption(food.id,food.name))));
    if(!meal) original.value='rice';
    const blocked=new Set(meal ? plan.exclusions : []);
    const alternatives=foodList.filter(food=>!blocked.has(food.id)&&!food.tags.some(tag=>blocked.has('tag:'+tag)));
    alt.replaceChildren(...alternatives.map(food=>makeOption(food.id,food.name)));
    if(alternatives.some(food=>food.id==='boiledPotato')) alt.value='boiledPotato';
    grams.readOnly=!!meal;
    grams.value=meal ? meal.items[0].grams : 100;
    $('converter-mode').value='k';
    $('apply-component').hidden=true;
    message('converter-output','');
    $('converter-dialog').showModal();
  }
  document.querySelectorAll('[data-open-converter]').forEach(button=>button.addEventListener('click',()=>openConverter()));
  document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.close).close()));
  $('about-button').addEventListener('click',()=>$('about-dialog').showModal());
  $('converter-form').addEventListener('submit',event=>{
    event.preventDefault();
    const index=Number($('converter-original').value);
    const original=foods[component ? component.meal.items[index].id : $('converter-original').value];
    const alternative=foods[$('converter-alternative').value];
    $('apply-component').hidden=true;
    const unit=$('converter-mode').value;
    const grams=+$('converter-grams').value;
    if(original[unit]<=0||alternative[unit]<=0) {
      message('converter-output','التبديل بالطريقة دي مش متاح لأن عنصر المقارنة قيمته صفر. جرّب المقارنة بالسعرات.',true);
      return;
    }
    const weight=grams*original[unit]/alternative[unit];
    const first=number(grams,1)+' جم '+original.name+' ≈ '+number(weight,1)+' جم '+alternative.name+'.';
    const next=' الحصة البديلة فيها '+number(weight*alternative.k/100)+' سعر و'+number(weight*alternative.p/100,1)+' جم بروتين.';
    message('converter-output',first+next+(weight>800?' دي حصة كبيرة، جرّب بديل أقرب في القيمة الغذائية.':''));
    if(component&&weight<=2000) {
      component.result={ingredient:index,food:alternative.id,grams:Math.max(1,Math.round(weight))};
      $('apply-component').hidden=false;
    }
  });
  $('converter-form').addEventListener('input',event=>{
    if(component&&event.target===$('converter-original')) $('converter-grams').value=component.meal.items[+event.target.value].grams;
    $('apply-component').hidden=true;
    message('converter-output','');
  });
  $('apply-component').addEventListener('click',()=>{
    if(!component?.result) return;
    const {slot,index,result:{ingredient,food,grams}}=component;
    try {
      const next=engine.replaceItem(plan.days[index],slot,ingredient,food,grams,plan.target);
      if(Math.abs(next.delta)>12) {
        message('converter-output','البديل ده يخلّي اليوم يبعد '+number(Math.abs(next.delta))+' سعر عن الهدف. جرّب المساواة بالسعرات أو فك تثبيت حصة تانية.',true);
        return;
      }
      plan.days[index]=next;
      persist();
      $('converter-dialog').close();
      renderDay('تم تبديل المكوّن وإعادة حساب حصص اليوم.');
      document.querySelector('[data-replace="'+slot+'"]').focus({preventScroll:true});
    } catch(error) { message('converter-output',error.message,true); }
  });

  $('download-pdf').addEventListener('click',async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    button.textContent='بنجهّز الـ PDF…';
    try {
      const file=await SofraPDF.make(plan);
      const url=URL.createObjectURL(file);
      const link=create('a');
      link.href=url;
      link.download='Sofra-4-Week-Meal-Plan.pdf';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      message('plan-status','ملف PDF جاهز للتنزيل وبيضم آخر تعديلاتك.');
    } catch { message('plan-status','التصدير ماكملش. جرّب مرة تانية من نفس الصفحة.',true); }
    finally {button.disabled=false;button.textContent='نزّل PDF ↓';}
  });

  function manualEstimate(target) { return {manual:true,target,minimum:1200,maximum:5000}; }
  for(const control of document.querySelectorAll('[data-open-manual]')) control.addEventListener('click',()=>{
    $('manual-kcal').value=storage.manual?.target ?? '';
    $('manual-weight').value=storage.manual?.weight ?? '';
    $('manual-dialog').showModal();
  });
  $('manual-form').addEventListener('submit',event=>{
    event.preventDefault();
    const target=+$('manual-kcal').value;
    storage.manual={target,weight:$('manual-weight').value ? +$('manual-weight').value : null};
    storage.calorie=target;
    estimate=manualEstimate(target);
    persist();showSummary();$('manual-dialog').close();stage(2);
  });
  function renderModes() {
    $('plan-modes').replaceChildren(...Object.entries(engine.modes).map(([id,mode])=>tab(mode.label,()=>{
      storage.mode=id;persist();renderModes();
      $('plan-modes').querySelector('[aria-pressed="true"]').focus();
    },storage.mode===id)));
    $('mode-hint').textContent=engine.getMode(storage.mode).description;
  }
  function action(text,label,handler) {
    const button=create('button',text,'outline');
    button.type='button';
    button.setAttribute('aria-label',label);
    button.addEventListener('click',handler);
    return button;
  }
  function download(blob,name) {
    const url=URL.createObjectURL(blob);
    const link=create('a');
    link.href=url;link.download=name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function copyText(text,name,place) {
    try { await navigator.clipboard.writeText(text);message(place,'تم النسخ.'); }
    catch { download(new Blob([text],{type:'text/plain;charset=utf-8'}),name);message(place,'نزلت لك نسخة نصية.'); }
  }
  const currentDay=()=>plan.days[week*7+day];
  const journal=SofraTracking.start({currentDay,download,message,create});
  $('open-journal').addEventListener('click',()=>journal.open());
  $('refresh-day').addEventListener('click',()=>{
    try {
      plan.days[week*7+day]=engine.refreshDay(currentDay(),engine.eligible(plan.exclusions),plan.target,plan.macros,Date.now());
      persist();renderDay('تم تجديد الوجبات غير المثبّتة لليوم.');
    } catch(error) { message('plan-status',error.message,true); }
  });
  $('copy-day').addEventListener('click',()=>{
    const text=currentDay().entries.map((entry,i)=>slots[i]+' · '+number(entry.nutrition.k)+' سعر\n'+entry.items.map(item=>foods[item.id].name+' — '+number(item.grams)+' جم').join('\n'));
    copyText('سُفرة · اليوم '+number(week*7+day+1)+'\n\n'+text.join('\n\n'),'Sofra-Day.txt','plan-status');
  });

  let purchased={};
  try { purchased=JSON.parse(localStorage.getItem('sofra-shopping-v1'))||{}; } catch {}
  const weekItems=()=>engine.shoppingList(plan.days.slice(week*7,week*7+7));
  function renderShopping() {
    const items=weekItems();
    const part=purchased[week]||{};
    const update=()=>{$('shopping-progress').textContent=number(items.filter(item=>part[item.id]===item.grams).length)+' من '+number(items.length)+' صنف اتعلّم عليهم';};
    $('shopping-title').textContent='مشتريات الأسبوع '+number(week+1);
    $('shopping-items').replaceChildren(...items.map(item=>{
      const label=create('label',undefined,'shopping-row');
      const check=create('input');
      check.type='checkbox';check.checked=part[item.id]===item.grams;
      check.addEventListener('change',()=>{
        if(check.checked) part[item.id]=item.grams;
        else delete part[item.id];
        purchased[week]=part;
        try { localStorage.setItem('sofra-shopping-v1',JSON.stringify(purchased)); } catch {}
        update();
      });
      label.append(check,create('span',item.name),create('b',number(item.grams)+' جم'));
      return label;
    }));
    update();
  }
  $('open-shopping').addEventListener('click',()=>{
    renderShopping();message('shopping-message','');$('shopping-dialog').showModal();
  });
  $('copy-shopping').addEventListener('click',()=>{
    const rows=weekItems().map(item=>(purchased[week]?.[item.id]===item.grams?'✓ ':'□ ')+item.name+' — '+number(item.grams)+' جم');
    copyText('سُفرة · مشتريات الأسبوع '+number(week+1)+'\nالأوزان بعد التحضير\n\n'+rows.join('\n'),'Sofra-Shopping.txt','shopping-message');
  });

  function openBuilder(slot) {
    buildSlot=slot;
    const meal=currentDay().entries[slot];
    const blocked=new Set(plan.exclusions);
    const allowed=foodList.filter(food=>engine.allowedFood(food,blocked));
    $('build-title').textContent='ركّب وجبة '+slots[slot];
    $('build-items').replaceChildren(...Array.from({length:3},(_,i)=>{
      const row=create('div',undefined,'field-grid');
      const foodLabel=create('label','المكوّن '+number(i+1));
      const select=create('select');
      select.append(makeOption('','اختار مكوّن'),...allowed.map(food=>makeOption(food.id,food.name)));
      const gramsLabel=create('label','الوزن بالجرام');
      const grams=create('input');
      Object.assign(grams,{type:'number',min:'1',max:'2000',step:'1',value:meal.items[i]?.grams??100,inputMode:'numeric'});
      select.value=meal.items[i]?.id??'';
      foodLabel.append(select);gramsLabel.append(grams);row.append(foodLabel,gramsLabel);
      return row;
    }));
    $('build-auto').checked=true;
    showBuildPreview();
    $('build-dialog').showModal();
  }
  function readBuild() {
    const items=[...$('build-items').children].map(row=>({id:row.querySelector('select').value,grams:+row.querySelector('input').value})).filter(item=>item.id);
    const model=engine.buildMeal(buildSlot,items);
    const calories=$('build-auto').checked ? currentDay().entries[buildSlot].cal : model.base.k;
    const portion=engine.portion(model,calories);
    return {model,calories,portion};
  }
  function showBuildPreview() {
    try {
      const {portion}=readBuild();
      $('build-preview').textContent=portion.items.map(item=>foods[item.id].name+' '+number(item.grams)+' جم').join(' · ')+' — '+number(portion.nutrition.k)+' سعر / '+number(portion.nutrition.p)+' جم بروتين';
      message('build-error','');
    } catch(error) { $('build-preview').textContent='';message('build-error',error.message,true); }
  }
  $('build-form').addEventListener('input',showBuildPreview);
  $('build-form').addEventListener('submit',event=>{
    event.preventDefault();
    try {
      const {model,calories}=readBuild();
      const next=engine.updateDay(currentDay(),buildSlot,model.id,calories,plan.target);
      if(Math.abs(next.delta)>12) throw Error('الحصة دي بعيدة عن هدف اليوم. عدّل الكمية أو فك تثبيت وجبة تانية.');
      plan.days[week*7+day]=next;
      persist();$('build-dialog').close();renderDay('تم اعتماد الوجبة وإعادة ضبط حصص اليوم.');
    } catch(error) { message('build-error',error.message,true); }
  });

  function setTheme(dark) {
    document.documentElement.dataset.theme=dark ? 'dark' : 'light';
    $('theme-toggle').setAttribute('aria-pressed',dark);
    $('theme-toggle').textContent=dark ? '☀' : '☾';
  }
  try { setTheme(localStorage.getItem('sofra-theme')==='dark'); } catch {}
  $('theme-toggle').addEventListener('click',()=>{
    const dark=document.documentElement.dataset.theme!=='dark';
    setTheme(dark);
    try { localStorage.setItem('sofra-theme',dark?'dark':'light'); } catch {}
  });
  if(storage.profile&&estimate) for(const [name,value] of Object.entries(storage.profile)) $('profile').elements[name].value=value;
  showSummary();
  stage(plan?3:1,false);
})();
