(() => {
  const {foods, meals} = SofraCatalog;
  const byId = Object.fromEntries(meals.map(meal => [meal.id, meal]));
  const keys = ['k','p','c','f','fiber'];
  const shares = [0.27,0.37,0.26,0.10];
  const minimumScale = 0.52;
  const maximumScale = 3.0;
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));
  const sum = vectors => Object.fromEntries(keys.map(key => [key, vectors.reduce((total, next) => total + next[key], 0)]));
  function nutrients(items) {
    return sum(items.map(item => Object.fromEntries(keys.map(key => [key, foods[item.id][key] * item.grams / 100]))));
  }
  meals.forEach(meal => { meal.base = nutrients(meal.items); });
  function findMeal(id) {
    if(typeof id!=='string') return undefined;
    if(Object.hasOwn(byId,id)) return byId[id];
    const match=/^custom:([0-3]):([a-zA-Z0-9]+@[0-9]+(?:,[a-zA-Z0-9]+@[0-9]+){0,2})$/.exec(id);
    if(!match) return undefined;
    const slot=Number(match[1]);
    const items=match[2].split(',').map(item=>{
      const [id,grams]=item.split('@');
      return {id,grams:Number(grams)};
    });
    if(items.some(item=>!Object.hasOwn(foods,item.id)||item.grams<1||item.grams>2000)) return undefined;
    return {id,slot,items,main:items[0].id,name:items.map(item=>foods[item.id].name).join(' + '),
      tags:[...new Set(items.flatMap(item=>foods[item.id].tags))],base:nutrients(items)};
  }
  function portion(meal, calories) {
    const ratio = clamp(calories / meal.base.k, minimumScale, maximumScale);
    const items = meal.items.map(item => ({id:item.id, grams: Math.max(1, Math.round(item.grams * ratio))}));
    return {meal,items,nutrition:nutrients(items)};
  }
  function calculate({sex,age,weight,height,activity,goal}) {
    const rmr = 10 * weight + 6.25 * height - 5 * age + (sex === 'm' ? 5 : -161);
    const maintenance = Math.round(rmr * activity);
    const minimum = sex === 'm' ? 1500 : 1200;
    const bmi = weight / ((height / 100) ** 2);
    const allowed = bmi < 18.5 ? ['maintain','gain'] : ['lose','maintain','gain'];
    if (!allowed.includes(goal)) throw Error('مع الوزن والطول المسجّلين، اختار التثبيت أو الزيادة بدل هدف النزول.');
    const adjustment = goal === 'lose' ? -Math.min(500, maintenance*.2) : goal === 'gain' ? 250 : 0;
    const target = Math.max(minimum,Math.round((maintenance + adjustment) / 10) * 10);
    return {rmr:Math.round(rmr),maintenance,target,minimum,bmi,maximum:Math.max(minimum,Math.min(5000,maintenance+600))};
  }
  const modes = {
    balanced:{label:'متوازن',description:'توزيع مرن بين البروتين والكارب والدهون.', protein:.24,maxProtein:.35,fat:.28,blocked:[]},
    protein:{label:'بروتين أعلى',description:'أولوية أكبر للوجبات الأعلى في البروتين.', protein:.30,maxProtein:.38,fat:.28,blocked:[]},
    lowerCarb:{label:'كارب أقل',description:'هدف أقل للكارب مع أولوية لأطباق البروتين والخضار.', protein:.28,maxProtein:.34,fat:.38,blocked:[]},
    vegetarian:{label:'نباتي',description:'من غير لحوم أو دواجن أو سمك. البيض والألبان متاحين حسب تفضيلاتك.', protein:.22,maxProtein:.28,fat:.30,
      blocked:['tag:beef','tag:poultry','tag:fish','tag:shellfish','molokhia','orzo','sayRice']}
  };
  const getMode = mode => Object.hasOwn(modes,mode) ? modes[mode] : modes.balanced;
  function macroTarget(target, weight, mode='balanced') {
    const preset=getMode(mode);
    const mass=Number.isFinite(weight)&&weight>0 ? weight*(mode==='protein'?1.4:1.15) : target*preset.protein/4;
    const p = Math.round(Math.min(mass,target*preset.maxProtein/4,180));
    const f = Math.round(target * preset.fat / 9);
    return {p,f,c:Math.round((target - p * 4 - f * 9)/4),fiber:Math.round(target*.014)};
  }
  function exclusionsFor(excluded,mode) {
    return [...new Set([...excluded,...getMode(mode).blocked])];
  }
  function allowedFood(food,blocked) {
    return !blocked.has(food.id)&&!food.tags.some(tag=>blocked.has('tag:'+tag));
  }
  function eligible(excluded) {
    const blocked = new Set(excluded);
    const pools = [[],[],[],[]];
    for(const meal of meals) {
      if(meal.items.every(item=>allowedFood(foods[item.id],blocked))) pools[meal.slot].push(meal);
    }
    return pools;
  }
  function fitDay(entries,target) {
    const fixed = entries.map(entry => !!entry.fixed);
    const models = entries.map(entry=>findMeal(entry.id));
    const mins = models.map(meal=>meal.base.k * minimumScale);
    const maxs = models.map(meal=>meal.base.k * maximumScale);
    const hints = entries.map(({cal},i) => clamp(cal,mins[i],maxs[i]));
    let low = -15000, high = 15000;
    for(let step=0; step<32; step++) {
      const mid = (low+high)/2;
      const total = hints.reduce((n,v,i)=>n+(fixed[i] ? v : clamp(v+mid*shares[i],mins[i],maxs[i])),0);
      if(total<target) low=mid; else high=mid;
    }
    const alreadyFit=Math.abs(hints.reduce((total,value)=>total+value,0)-target)<0.004;
    const adjusted = entries.map((entry,i)=> {
      const ideal = Number((fixed[i] || alreadyFit ? hints[i] : clamp(hints[i]+high*shares[i],mins[i],maxs[i])).toFixed(3));
      const result = portion(models[i],ideal);
      return {...result,cal:ideal,fixed:fixed[i]};
    });
    const totals = sum(adjusted.map(entry=>entry.nutrition));
    return {entries:adjusted,totals,delta:totals.k-target};
  }
  function updateDay(day, slot, mealId, calories, target) {
    if (findMeal(mealId)?.slot !== slot) throw Error('اختار وجبة من نفس النوع.');
    return fitDay(day.entries.map((entry,i) => i === slot
      ? {id:mealId,cal:calories,fixed:true}
      : {id:entry.meal.id,cal:entry.cal,fixed:entry.fixed}),target);
  }
  function replaceItem(day,slot,index,foodId,grams,target) {
    const items=day.entries[slot].items.map((item,i)=>i===index ? {id:foodId,grams} : item);
    const id='custom:'+slot+':'+items.map(item=>item.id+'@'+item.grams).join(',');
    const meal=findMeal(id);
    if(!meal) throw Error('وزن المكوّن خارج النطاق المتاح.');
    return updateDay(day,slot,id,meal.base.k,target);
  }
  function toggleFixed(day,slot,target) {
    return fitDay(day.entries.map((entry,i)=>({
      id:entry.meal.id,cal:entry.cal,fixed:i===slot ? !entry.fixed : entry.fixed
    })),target);
  }
  function random(seed) {
    let state = seed >>> 0 || 1;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }
  function generate(pools,target,macros,seed,dayCount=28) {
    if(pools.some(pool=>!pool.length)) throw Error('الاستبعادات دي شالت كل الاختيارات من نوع وجبة واحد على الأقل. راجع اختياراتك وجرب تاني.');
    const extremes = pools.map(pool => pool.reduce((choice,meal)=>({
      min:meal.base.k<choice.min.base.k ? meal : choice.min,
      max:meal.base.k>choice.max.base.k ? meal : choice.max
    }),{min:pool[0],max:pool[0]}));
    const floor = Math.ceil(extremes.reduce((total,{min})=>total+min.base.k*minimumScale,0));
    const ceiling = Math.floor(extremes.reduce((total,{max})=>total+max.base.k*maximumScale,0));
    if(target<floor||target>ceiling) throw Error('مع الاستبعادات دي، الحصص المتاحة تغطّي هدف من '+floor+' لـ '+ceiling+' سعر. عدّل الهدف أو الاستبعادات.');
    const rng = random(seed);
    const used = new Map();
    const usedRecipe = new Map();
    const days = [];
    for(let day=0;day<dayCount;day++) {
      let best;
      let bestScore = Infinity;
      for(let trial=0;trial<105;trial++) {
        const selected = pools.map((pool,i) => {
          const meal = trial===0 ? extremes[i].max : trial===1 ? extremes[i].min : pool[Math.floor(rng()*pool.length)];
          return {id:meal.id,cal:target*shares[i]};
        });
        const pre = selected.map(({id,cal})=>portion(byId[id],cal));
        const nutrition = sum(pre.map(entry=>entry.nutrition));
        const recency = pre.reduce((value,{meal},i)=>{
          const key=i+'-'+meal.main;
          const lastDay = used.get(key);
          const repeated = lastDay === undefined ? 0 : Math.max(0,4-(day-lastDay))*7;
          const identical = (usedRecipe.get(meal.id)||0)*12;
          return value+repeated+identical;
        },0);
        const duplicateMains = 4-new Set(pre.map(entry=>entry.meal.main)).size;
        const allBase=pre.reduce((total,{meal})=>total+meal.base.k,0);
        const cannotFit=Math.max(0,target-allBase*maximumScale,allBase*minimumScale-target);
        const score = cannotFit*40 + Math.abs(nutrition.k-target)*.30 + Math.max(0,macros.p-nutrition.p)*1.4 +
          Math.max(0,nutrition.p-macros.p)*.28 + Math.abs(nutrition.f-macros.f)*.55 +
          Math.abs(nutrition.c-macros.c)*.40 +
          recency+duplicateMains*25;
        if(score<bestScore) { best=selected; bestScore=score; }
      }
      best.forEach(({id},i)=>{
        used.set(i+'-'+byId[id].main,day);
        usedRecipe.set(id,(usedRecipe.get(id)||0)+1);
      });
      days.push(fitDay(best,target));
    }
    return days;
  }
  function buildMeal(slot,items) {
    if(!Array.isArray(items)||new Set(items.map(item=>item.id)).size!==items.length) throw Error('اختار مكونات مختلفة للوجبة.');
    const id='custom:'+slot+':'+items.map(item=>item.id+'@'+item.grams).join(',');
    const model=findMeal(id);
    if(!model) throw Error('اختار من مكوّن واحد لحد ٣ وحدّد الأوزان بالجرام.');
    return model;
  }
  function refreshDay(day,pools,target,macros,seed) {
    if(day.entries.every(entry=>entry.fixed)) throw Error('فك تثبيت وجبة واحدة على الأقل عشان تجدّد اليوم.');
    for(let attempt=0;attempt<18;attempt++) {
      const [proposal]=generate(pools,target,macros,seed+attempt,1);
      const fit=fitDay(day.entries.map((entry,i)=>entry.fixed
        ? {id:entry.meal.id,cal:entry.cal,fixed:true}
        : {id:proposal.entries[i].meal.id,cal:proposal.entries[i].cal}),target);
      if(Math.abs(fit.delta)<=12 && fit.entries.some((entry,i)=>entry.meal.id!==day.entries[i].meal.id)) return fit;
    }
    throw Error('مفيش تجديد مناسب مع الحصص المثبّتة حاليًا. جرّب تفك تثبيت وجبة.');
  }
  function shoppingList(days) {
    const totals=new Map();
    for(const day of days) for(const entry of day.entries) for(const {id,grams} of entry.items)
      totals.set(id,(totals.get(id)||0)+grams);
    return [...totals].map(([id,grams])=>({id,grams,name:foods[id].name}))
      .sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  }
  function restore(saved, target) {
    if(!Array.isArray(saved)||saved.length!==28) return null;
    if(saved.some(day=>!Array.isArray(day)||day.length!==4||day.some((entry,i)=>findMeal(entry.id)?.slot!==i||!Number.isFinite(entry.cal)||entry.cal<=0))) return null;
    return saved.map(entries=>fitDay(entries,target));
  }
  function maxSwap(day,slot,meal,target) {
    const restMin = day.entries.reduce((total,entry,i) => i===slot ? total :
      total+(entry.fixed ? entry.cal : entry.meal.base.k*minimumScale),0);
    return Math.round(Math.min(meal.base.k*maximumScale, target-restMin));
  }
  const count = new Set(meals.map(meal=>meal.items.map(item=>item.id).join('-'))).size;
  globalThis.SofraPlanner = {calculate,macroTarget,eligible,generate,portion,updateDay,replaceItem,toggleFixed,restore,byId,findMeal,maxSwap,count,minimumScale,maximumScale,modes,getMode,exclusionsFor,allowedFood,buildMeal,refreshDay,shoppingList};
})();
