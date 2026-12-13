/* Per 100 g as served. Estimates for home cooking, including the whole named component. */
(() => {
  const rows = [
    ['ful','فول مدمس بالليمون',110,7.6,20,0.4,5.4,'beans'],
    ['fulTom','فول بالطماطم والكمون',113,7,18,2,5,'beans tomato'],
    ['fulTah','فول بالطحينة',151,8,17,6,5,'beans sesame'],
    ['fulHerb','فول بالثوم والكزبرة',115,7.4,19,1.5,5.3,'beans garlic'],
    ['tameya','طعمية مصرية في الفرن',202,10,25,7,6,'beans sesame'],
    ['fulLentil','فول بالعدس الأصفر',117,8.5,19,1,6,'beans lentils'],
    ['boiledEgg','بيض مسلوق',155,12.6,1.1,10.6,0,'egg boiledEgg'],
    ['omelet','أومليت بالبقدونس',165,11,2,12,0.5,'egg'],
    ['shakshuka','شكشوكة مصرية',119,7.5,5,8,1.4,'egg tomato onion'],
    ['eggPotato','بيض بالطماطم والبطاطس',133,7.3,10,7.2,1.4,'egg tomato potato'],
    ['eggPepper','أومليت بالفلفل الأخضر',151,10.5,3,10.8,0.8,'egg'],
    ['areesh','جبنة قريش',102,13,4,3.7,0,'dairy'],
    ['areeshHerb','جبنة قريش بالزعتر',108,12.5,4,4.5,0.3,'dairy'],
    ['areeshPepper','جبنة قريش بالفلفل الحلو',93,11,5,3,0.4,'dairy'],
    ['areeshCucumber','جبنة قريش بالخيار والنعناع',87,10.5,4,3.2,0.4,'dairy cucumber'],
    ['whiteCheese','جبنة بيضاء خفيفة',171,14,4,11,0,'dairy'],
    ['laban','زبادي سادة',63,5.3,7,1.6,0,'dairy'],
    ['greek','زبادي مصفّى سادة',75,9,4,2.5,0,'dairy'],
    ['hummus','حمص مهروس بالطحينة',166,8,14.3,9.6,6,'chickpea sesame garlic'],
    ['dokka','زبادي بالدقة المصرية',102,7,5,6,1,'dairy sesame nuts'],
    ['potatoFeta','بطاطس مهروسة بالجبنة القريش',112,7,16,2.5,1.6,'potato dairy'],
    ['feseekhStyle','سلطة تونة بالبصل والليمون',122,23,2,2.4,0.4,'fish onion'],
    ['bread','عيش بلدي',266,9,53,2,6,'wheat'],
    ['sen','عيش سن',247,10,43,4.2,7,'wheat'],
    ['shamsi','عيش شمسي',267,9,53,2.1,3.8,'wheat'],
    ['rice','رز مصري مطبوخ',130,2.7,28,0.3,0.4,'rice'],
    ['vermicelli','رز بالشعرية',149,3,29,2.4,0.5,'rice wheat'],
    ['riceDill','رز بالشبت',137,2.7,27.5,1.6,0.7,'rice'],
    ['sayRice','رز صيادية',152,3,29,2.7,1,'rice onion'],
    ['brownRice','رز بني بالكمون',123,2.7,25.6,1,1.6,'rice'],
    ['freekeh','فريك بالبصل',139,5,26,2.2,4,'wheat onion'],
    ['pasta','مكرونة مطبوخة',157,5.8,31,0.9,1.8,'wheat'],
    ['potato','بطاطس في الفرن',103,2.6,21,1.3,2.2,'potato'],
    ['boiledPotato','بطاطس مسلوقة بالكمون',87,1.9,20,0.1,1.8,'potato'],
    ['sweetPotato','بطاطا مشوية',90,2,21,0.2,3.3,'sweetPotato'],
    ['whiteBeans','فاصوليا بيضا بالصلصة',126,7.7,20,2,5.8,'beans tomato onion'],
    ['salad','سلطة بلدي',30,1.2,5.5,0.5,1.7,'tomato cucumber onion'],
    ['tomatoSalad','طماطم بالكمون',28,1,5.4,0.4,1.5,'tomato garlic'],
    ['cucumber','خيار ونعناع',17,0.8,3.5,0.1,0.6,'cucumber'],
    ['greens','جرجير وخس',20,1.7,3,0.4,1.5,''],
    ['carrots','جزر وليمون',42,0.9,9.4,0.3,2.8,''],
    ['coleslaw','كرنب وجزر بالخل',37,1.3,7.8,0.3,2.6,''],
    ['beet','سلطة بنجر بالخل',46,1.6,10,0.3,2,''],
    ['zucchini','كوسة سوتيه',41,1.7,4.5,2,1.4,''],
    ['babaghanoug','بابا غنوج بالطحينة',90,2.5,9,5,3,'eggplant sesame garlic'],
    ['eggplant','باذنجان مشوي بالليمون',53,1.2,9,1.7,2.6,'eggplant garlic'],
    ['tahini','طحينة بالليمون',250,7.5,9,22,4,'sesame garlic'],
    ['yogSalad','سلطة زبادي بالخيار',58,4,5.3,2.4,0.3,'dairy cucumber'],
    ['oliveSalad','سلطة جرجير بالزيتون',54,1.5,4,3.8,2,'olive'],
    ['oilSalad','سلطة جرجير بزيت الزيتون',73,1.4,4,5.8,1.6,'oliveOil'],
    ['okra','بامية بالصلصة',60,2.2,8.7,2.2,3,'tomato garlic onion'],
    ['molokhia','ملوخية مصرية',57,3.2,5.8,2.4,2.5,'garlic'],
    ['veggies','خضار مشكّل مطبوخ',56,2.1,9,1.4,2.9,''],
    ['peas','بسلة وجزر بالصلصة',79,3.8,12,2,3.8,'tomato onion'],
    ['greenBeans','فاصوليا خضرا بالطماطم',55,1.9,8.2,2,3.1,'tomato onion'],
    ['cauliflower','قرنبيط متبل في الفرن',62,2.4,6.5,2.8,2.6,'garlic'],
    ['mushroom','مشروم بالبقدونس',59,3.3,4.8,3.2,1.3,''],
    ['lentilSoup','شوربة عدس أصفر',84,4.9,12,2,3.6,'lentils onion'],
    ['orzo','شوربة لسان عصفور',62,2.1,10.4,1.4,0.6,'wheat'],
    ['chicken','فراخ مشوية بالليمون',165,31,0,3.6,0,'poultry'],
    ['sheesh','شيش طاووق على الجريل',174,26,3,6,0.6,'poultry dairy'],
    ['chickenKo','كفتة فراخ بالبقدونس',172,26,3,6,0.6,'poultry onion'],
    ['chickenPan','فراخ بالفلفل والبصل',149,23,4.5,4.4,0.9,'poultry onion'],
    ['chickenPap','فراخ في الفرن بالبابريكا',183,28,1,7.5,0.3,'poultry'],
    ['chickenOn','فراخ بالبصل والسماق',162,24,4,5.5,0.7,'poultry onion'],
    ['chickenMal','فراخ بالثوم والكزبرة',170,28,1.4,6,0.3,'poultry garlic'],
    ['chickenShaw','شاورما فراخ بيتية',177,24,4,7.3,0.7,'poultry onion garlic'],
    ['chickenPane','بانيه فرن',193,24,10,6.5,0.7,'poultry wheat egg'],
    ['chickenThigh','وراك فراخ منزوعة الجلد',181,26,0,8,0,'poultry'],
    ['chickenLiver','كبدة فراخ بالبصل',171,23,4,6.6,0.7,'poultry onion'],
    ['chickenDaw','فراخ بالخل والثوم',166,27,1.8,5.6,0.3,'poultry garlic'],
    ['chickenTom','طاجن فراخ بالطماطم',151,22,4.8,5,0.9,'poultry tomato onion'],
    ['turkey','ديك رومي بالروزماري',161,28,0.5,5,0,'poultry'],
    ['duck','صدور بط في الفرن',206,25,0,11.8,0,'poultry'],
    ['rabbit','أرنب مسلوق ثم محمّر خفيف',176,29,0,6,0,''],
    ['kofta','كفتة مشوية بالبصل',217,22,2,13.5,0.4,'beef onion'],
    ['koftaRice','كفتة رز بالصلصة',175,13,15,7,1.2,'beef rice tomato onion'],
    ['beef','لحمة مسلوقة',203,29,0,9.5,0,'beef'],
    ['beefKebab','كباب لحم على الجريل',214,28,0,11.5,0,'beef'],
    ['beefPan','كباب حلة بالبصل',191,25,4,8.4,0.7,'beef onion'],
    ['beefGarlic','لحمة بالثوم والفلفل',194,27,2.3,8.5,0.4,'beef garlic'],
    ['beefTom','لحمة بالصلصة الخفيفة',177,23,5,7.2,1,'beef tomato onion'],
    ['beefShaw','شاورما لحمة بيتية',201,25,4,9.4,0.7,'beef garlic onion'],
    ['liver','كبدة إسكندراني',170,24,4,6.2,0.7,'beef garlic'],
    ['sausage','سجق بلدي بيتي',245,18,3,18,0.6,'beef'],
    ['boftek','بفتيك مشوي',223,26,1,12,0.2,'beef'],
    ['mombar','ممبار في الفرن',194,9,17,10,1.5,'beef rice onion tomato'],
    ['tilapia','بلطي مشوي بالردة',137,25,3.5,2.6,0.8,'fish wheat'],
    ['tilapiaL','بلطي بالليمون في الفرن',130,26,0.8,2.4,0.1,'fish'],
    ['boltiSin','صينية بلطي بالطماطم',128,22,4,2.7,0.8,'fish tomato onion'],
    ['mullet','بوري مشوي بالكمون',160,24,0,7,0,'fish'],
    ['mulletSin','صينية بوري بالفلفل',149,22,3.3,5.5,0.7,'fish onion'],
    ['denis','دنيس مشوي',153,23,0,6.8,0,'fish'],
    ['maqar','ماكريل مشوي',224,24,0,14,0,'fish'],
    ['sardine','سردين بالليمون والكمون',185,23,1,10,0,'fish'],
    ['shrimp','جمبري مشوي بالثوم',114,23,2,1.6,0.2,'shellfish garlic'],
    ['shrimpTom','جمبري في طاجن الصلصة',108,18,4,2.5,0.8,'shellfish tomato onion'],
    ['squid','سبيط بصوص الطماطم',113,17,5,2.8,0.8,'shellfish tomato onion'],
    ['tuna','تونة بالماء مصفّاة',116,25.5,0,0.8,0,'fish'],
    ['lentilKo','كفتة عدس في الفرن',157,9.5,25,2.6,6,'lentils onion'],
    ['chickpeaTom','حمص مطبوخ بالصلصة',135,7,20,3.1,5.8,'chickpea tomato onion'],
    ['chickpeaKo','كفتة حمص بالكمون',171,8.4,25,4.4,6.4,'chickpea onion'],
    ['koshari','كشري مصري بالعدس والحمص',148,5.6,27,2.4,4,'lentils chickpea rice wheat tomato onion garlic'],
    ['adsRice','رز بالعدس الأصفر',147,5.9,26,2.3,3.8,'lentils rice onion'],
    ['moussaka','مسقعة مصرية بالفرن',86,2.5,9,4.4,3,'eggplant tomato garlic'],
    ['moussakaMeat','مسقعة باللحمة المفرومة',153,9,9,9,2.7,'eggplant beef tomato onion garlic'],
    ['mahshi','محشي كوسة بالأرز',121,2.6,22,2.5,1.8,'rice tomato onion'],
    ['grape','محشي ورق عنب',150,3,24,4.7,2.8,'rice tomato onion'],
    ['mahshiCabbage','محشي كرنب',125,2.7,21,3.7,2.4,'rice tomato onion'],
    ['fatta','فتة مصرية باللحمة',178,10,23,5,0.9,'beef rice wheat tomato garlic'],
    ['macB','مكرونة بشاميل بيتية',166,9,20,5.8,1,'wheat dairy beef onion'],
    ['macRed','مكرونة بالصلصة الحمراء',130,4.3,24,2.2,2,'wheat tomato onion'],
    ['hawawshi','حواوشي في الفرن',234,13,27,8.4,2.1,'beef wheat tomato onion'],
    ['feteer','فطير مشلتت',405,7,45,22,1.4,'wheat dairy'],
    ['apple','تفاح',52,0.3,14,0.2,2.4,'apple'],
    ['orange','برتقال',47,0.9,12,0.1,2.4,'orange'],
    ['banana','موز',89,1.1,23,0.3,2.6,'banana'],
    ['guava','جوافة',68,2.6,14.3,1,5.4,'guava'],
    ['straw','فراولة',32,0.7,7.7,0.3,2,'strawberry'],
    ['pear','كمثرى',57,0.4,15,0.1,3.1,'pear'],
    ['melon','كنتالوب',34,0.8,8.2,0.2,0.9,'melon'],
    ['dates','بلح',282,2.5,75,0.4,8,'dates'],
    ['nuts','فول سوداني محمّص',587,24,21,50,8,'peanut'],
    ['almond','لوز محمّص',598,21,21,53,11,'nuts'],
    ['popcorn','فشار هوائي',387,13,78,4.5,14.5,'corn'],
    ['turmus','ترمس مسلوق',119,15.6,9.9,2.9,2.8,'lupin'],
    ['chickpeas','حمص مسلوق بالليمون',164,9,27,2.6,7.6,'chickpea'],
    ['ricePudding','رز بلبن خفيف',120,4,21,2.5,0.3,'rice dairy'],
    ['muhallabia','مهلبية لبن خفيفة',109,3.6,18,2.7,0.1,'dairy corn'],
    ['oats','شوفان جاف',379,13.2,68,6.5,10,'oats']
  ];
  const tagLabels = {
    boiledEgg:'البيض المسلوق', egg:'البيض كله', olive:'الزيتون', oliveOil:'زيت الزيتون', oats:'الشوفان',
    dairy:'الألبان والجبن', fish:'السمك', shellfish:'الجمبري والمحار', poultry:'الدواجن', beef:'اللحم الأحمر',
    wheat:'القمح', nuts:'المكسرات', peanut:'الفول السوداني', sesame:'السمسم والطحينة', lupin:'الترمس',
    beans:'الفول والفاصوليا البيضاء', lentils:'العدس', chickpea:'الحمص', rice:'الأرز', tomato:'الطماطم',
    onion:'البصل', garlic:'الثوم', eggplant:'الباذنجان', cucumber:'الخيار', potato:'البطاطس'
  };
  const foods = Object.fromEntries(rows.map(([id,name,k,p,c,f,fiber,tags]) => [
    id, {id,name,k,p,c,f,fiber,tags:tags ? tags.split(' ') : []}
  ]));
  foods.rabbit.tags.push('beef');
  const slots = ['فطار','غدا','عشا','سناك'];
  const meals = [];
  function add(slot,parts) {
    const ids = parts.map(([id]) => id);
    const items = parts.map(([id,grams]) => ({id,grams}));
    meals.push({id:slot+'-'+ids.join('-'),slot,name:ids.map(id=>foods[id].name).join(' + '),main:ids[0],items,
      tags:[...new Set(ids.flatMap(id=>foods[id].tags))]});
  }
  const classics = [
    ['ful',180],['fulTom',180],['fulTah',165],['fulHerb',175],['tameya',135],['fulLentil',175],['boiledEgg',110],
    ['omelet',155],['shakshuka',200],['eggPotato',170],['eggPepper',160],['areesh',175],['areeshHerb',165],['areeshPepper',170],
    ['areeshCucumber',175],['whiteCheese',120],['hummus',155],['potatoFeta',190],['greek',190],['dokka',170],['feseekhStyle',150]
  ];
  const breads = ['bread','sen','shamsi'];
  const fresh = ['salad','tomatoSalad','cucumber','greens','carrots','coleslaw','beet','oliveSalad','oilSalad'];
  for(const [id,g] of classics) for(const bread of breads) for(const side of fresh) {
    if((id==='areeshCucumber'&&side==='cucumber')||(id==='fulTom'&&side==='tomatoSalad')||(id==='greek'&& !['cucumber','carrots','greens'].includes(side))) continue;
    add(0,[[id,g],[bread,68],[side,100]]);
    if(!['dokka','greek'].includes(id)) add(2,[[id,Math.round(g*.87)],[bread,55],[side,110]]);
  }
  const mains = [
    'chicken','sheesh','chickenKo','chickenPan','chickenPap','chickenOn','chickenMal','chickenShaw','chickenPane','chickenThigh',
    'chickenLiver','chickenDaw','chickenTom','turkey','duck','rabbit','kofta','koftaRice','beef','beefKebab','beefPan','beefGarlic',
    'beefTom','beefShaw','liver','sausage','boftek','tilapia','tilapiaL','boltiSin','mullet','mulletSin','denis','maqar','sardine',
    'shrimp','shrimpTom','squid','lentilKo','chickpeaTom','chickpeaKo','whiteBeans','moussaka','moussakaMeat'
  ];
  const grains = ['rice','vermicelli','riceDill','sayRice','brownRice','freekeh','bread','sen','potato','boiledPotato','pasta'];
  for(const id of mains) {
    const isSea = foods[id].tags.some(x=>['fish','shellfish'].includes(x));
    const wantedGrains = isSea
      ? ['sayRice','riceDill','rice','bread','potato']
      : ['rice','vermicelli','freekeh','bread','potato','pasta','brownRice','sen'];
    const options = grains.filter(g => wantedGrains.includes(g) && (id!=='koftaRice' || !foods[g].tags.includes('rice')));
    const start = mains.indexOf(id) % options.length;
    const starches = [...options.slice(start),...options.slice(0,start)].slice(0,5);
    const vegetables = ['salad','greens','zucchini','veggies',
      ...(isSea ? ['tahini','beet','coleslaw'] : ['yogSalad','molokhia','peas','okra','greenBeans','eggplant'])];
    for(const grain of starches) for(const side of vegetables) {
      if((id.includes('moussaka')&&foods[side].tags.includes('eggplant')) || (isSea&&['molokhia','okra'].includes(side))) continue;
      const grams = foods[grain].tags.includes('wheat') && ['bread','sen','shamsi'].includes(grain) ? 75 : 150;
      add(1,[[id,165],[grain,grams],[side,128]]);
      if((fresh.includes(side)||['yogSalad','zucchini','veggies'].includes(side))&&['bread','sen','rice','potato','boiledPotato'].includes(grain))
        add(2,[[id,140],[grain,Math.round(grams*.82)],[side,110]]);
    }
  }
  for(const id of ['koshari','adsRice','mahshi','mahshiCabbage','grape','fatta','macB','macRed','hawawshi','mombar','lentilSoup','orzo']) {
    for(const side of [...fresh,'yogSalad','eggplant','veggies']) {
      const soup = ['lentilSoup','orzo'].includes(id);
      const sides = soup ? [[side,100],['bread',55]] : [[side,125]];
      add(1,[[id,soup?315:265],...sides]);
      add(2,[[id,soup?265:210],...(soup?[[side,90],['sen',45]]:sides)]);
    }
  }
  for(const fruit of ['apple','orange','banana','guava','straw','pear','melon','dates','sweetPotato']) {
    const grams = {dates:29,banana:105,melon:200,straw:190,sweetPotato:125}[fruit]||150;
    add(3,[[fruit,grams]]);
    for(const dairy of ['laban','greek','areesh']) add(3,[[dairy,115],[fruit,Math.round(grams*.6)]]);
  }
  for(const [id,g] of [['nuts',25],['almond',24],['popcorn',27],['turmus',125],['chickpeas',85],['ricePudding',135],['muhallabia',145],['feteer',39]])
    add(3,[[id,g]]);
  for(const veg of ['cucumber','carrots','greens','beet']) {
    add(3,[['areesh',125],[veg,130]]);
    add(3,[['turmus',110],[veg,100]]);
  }
  for(const fruit of ['apple','banana','dates','straw']) add(0,[['greek',190],['oats',42],[fruit,fruit==='dates'?25:110]]);
  globalThis.SofraCatalog = {foods,meals,slots,tagLabels};
})();
