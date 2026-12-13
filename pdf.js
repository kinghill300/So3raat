(() => {
  const {foods,slots} = SofraCatalog;
  const ink='#242c20', muted='#515b4e', orange='#9e442d', green='#283b2c', cream='#f7f3ea';
  const number = n => new Intl.NumberFormat('ar-EG',{maximumFractionDigits:0}).format(n);
  function box(ctx,x,y,w,h,r,color) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle=color;
    ctx.fill();
  }
  function label(ctx,value,x,y,size,{align='right',color=ink,weight=650,maxWidth}={}) {
    const supportedWeight=Math.round(weight/100)*100;
    ctx.font=supportedWeight+' '+size+'px Cairo,Tahoma,Arial,sans-serif';
    ctx.direction='rtl';
    ctx.textAlign=align;
    ctx.textBaseline='top';
    ctx.fillStyle=color;
    if(maxWidth) ctx.fillText(value,x,y,maxWidth); else ctx.fillText(value,x,y);
  }
  function blankPage() {
    const canvas=document.createElement('canvas');
    canvas.width=1240;
    canvas.height=1754;
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.fillStyle=cream;
    ctx.fillRect(0,0,1240,1754);
    return {canvas,ctx};
  }
  function drawPage(plan, week) {
    const {canvas,ctx}=blankPage();
    box(ctx,45,42,1150,186,26,green);
    label(ctx,'سُفرة',1136,65,53,{color:'#fff4df',weight:900});
    label(ctx,'خطة الوجبات المصرية',1136,142,27,{color:'#e8ddc8',weight:700});
    box(ctx,82,77,360,111,17,'#3c5140');
    label(ctx,'الأسبوع '+number(week+1)+' من ٤',410,85,28,{color:'#fff5e2',weight:900});
    label(ctx,'الهدف اليومي  '+number(plan.target)+' سعر',410,131,23,{color:'#f3d5ae'});
    label(ctx,'كل الكميات بالجرام للأكل الجاهز. القيم تقديرية حسب طريقة التحضير.',1180,244,19,{color:muted});
    for (let index=0;index<7;index++) {
      const day=plan.days[week*7+index];
      const y=290+index*190;
      box(ctx,45,y,1150,177,18,'#fffdf7');
      box(ctx,45,y,1150,42,14,'#eee5d6');
      label(ctx,'اليوم '+number(week*7+index+1),1171,y+3,23,{color:orange,weight:900});
      const n=day.totals;
      const totals=number(n.k)+' سعر  ·  '+number(n.p)+' جم بروتين  ·  '+number(n.c)+' جم كارب  ·  '+number(n.f)+' جم دهون';
      label(ctx,totals,68,y+8,17,{align:'left',color:green,weight:750});
      for(let slot=0;slot<4;slot++) {
        const entry=day.entries[slot];
        const right=1172-slot*280;
        if(slot>0) {
          ctx.fillStyle='#e9dfd1';
          ctx.fillRect(right+14,y+54,1,106);
        }
        label(ctx,slots[slot],right,y+50,20,{color:orange,weight:900});
        label(ctx,number(entry.nutrition.k)+' سعر',right-247,y+53,15,{align:'left',color:muted});
        entry.items.forEach((item,index)=>{
          const row=y+85+index*23;
          label(ctx,foods[item.id].name,right,row,16,{maxWidth:187});
          label(ctx,number(item.grams)+' جم',right-247,row,15,{align:'left',color:muted,maxWidth:54});
        });
      }
    }
    const footer=1630;
    box(ctx,45,footer,1150,77,14,'#eae7d9');
    label(ctx,'لو هتبدّل مكوّن بنفس السعرات',1174,footer+2,18,{color:green,weight:900});
    label(ctx,'وزن البديل = وزن حصتك × سعرات كل ١٠٠ جم من الأكلة الأصلية ÷ سعرات كل ١٠٠ جم من البديل.',1174,footer+31,16,{color:muted});
    label(ctx,number(week+1)+' / ٤',68,footer+20,19,{align:'left',color:orange,weight:850});
    return canvas;
  }
  function drawGuide(plan) {
    const {canvas,ctx}=blankPage();
    box(ctx,45,42,1150,186,26,green);
    label(ctx,'دليل البدائل',1136,65,50,{color:'#fff4df',weight:900});
    label(ctx,'عدّل حصتك من الأكل المتاح عندك',1136,143,27,{color:'#e8ddc8',weight:700});
    box(ctx,45,269,1150,240,20,'#fffdf7');
    label(ctx,'طريقة الحساب',1154,283,27,{color:orange,weight:900});
    label(ctx,'١. اضرب وزن حصتك في السعرات لكل ١٠٠ جم من الأكلة الأصلية.',1154,345,22);
    label(ctx,'٢. اقسم الناتج على السعرات لكل ١٠٠ جم من الأكلة البديلة.',1154,395,22);
    label(ctx,'لو بتساوي البروتين، استخدم عمود البروتين بدل السعرات. أعد حساب باقي العناصر بعد التبديل.',1154,450,19,{color:muted});
    const blocked=new Set(plan.exclusions);
    const preferred=['chicken','tilapiaL','tuna','beef','areesh','greek','ful','lentilSoup','chickpeas','bread','sen','rice','vermicelli','boiledPotato','sweetPotato','pasta','salad','yogSalad','apple','orange','guava','straw'];
    const used=plan.days.flatMap(day=>day.entries.flatMap(entry=>entry.items.map(item=>item.id)));
    const list=[...new Set([...preferred,...used])].map(id=>foods[id])
      .filter(food=>!blocked.has(food.id)&&!food.tags.some(tag=>blocked.has('tag:'+tag))).slice(0,20);
    label(ctx,'القيم التقريبية لكل ١٠٠ جم، بالحالة المكتوبة',1175,545,25,{color:green,weight:850});
    box(ctx,45,606,1150,55,12,green);
    label(ctx,'الأكلة',1160,613,22,{color:'#fff7e6',weight:900});
    for(const [index,title] of ['سعر','بروتين (جم)','كارب (جم)','دهون (جم)'].entries())
      label(ctx,title,675-index*173,616,17,{align:'center',color:'#fff7e6',weight:800});
    list.forEach((food,index)=>{
      const y=674+index*42;
      box(ctx,45,y,1150,37,6,index%2 ? '#f0e9db' : '#fffdf7');
      label(ctx,food.name,1160,y+2,17,{maxWidth:400});
      for(const [i,key] of ['k','p','c','f'].entries()) {
        const value=new Intl.NumberFormat('ar-EG',{maximumFractionDigits:1}).format(food[key]);
        label(ctx,value,675-i*173,y+3,17,{align:'center',color:muted});
      }
    });
    const shown=new Set(list.map(food=>food.id));
    if(shown.has('rice')&&shown.has('boiledPotato')) {
      box(ctx,45,1550,1150,91,15,'#eae7d9');
      label(ctx,'مثال  ·  ١٠٠ جم رز مطبوخ ↔ حوالي ١٤٩ جم بطاطس مسلوقة بالكمون',1157,1558,21,{color:green,weight:850});
      label(ctx,'السعرات متقاربة، والبروتين والكارب والدهون ممكن يختلفوا.',1157,1599,17,{color:muted});
    }
    label(ctx,'سُفرة  ·  القيم بتتغير مع الماركة وطريقة الطبخ',1175,1673,18,{color:muted});
    return canvas;
  }
  function pack(images) {
    const encoder=new TextEncoder();
    const chunks=[];
    const offsets=[0];
    let at=0;
    function write(chunk) {
      const bytes = typeof chunk==='string' ? encoder.encode(chunk) : chunk;
      chunks.push(bytes);
      at+=bytes.length;
    }
    function object(number,content) {
      offsets[number]=at;
      write(number+' 0 obj\n');
      for(const part of content) write(part);
      write('\nendobj\n');
    }
    write('%PDF-1.4\n');
    write(Uint8Array.from([37,226,227,207,211,10]));
    object(1,['<< /Type /Catalog /Pages 2 0 R >>']);
    object(2,['<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
    images.forEach((image,i)=>{
      const page=3+i*3, picture=page+1, stream=page+2;
      object(page,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Sheet '+picture+' 0 R >> >> /Contents '+stream+' 0 R >>']);
      object(picture,['<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.byteLength+' >>\nstream\n',image,'\nendstream']);
      const paint='q\n595.28 0 0 841.89 0 0 cm\n/Sheet Do\nQ\n';
      object(stream,['<< /Length '+paint.length+' >>\nstream\n'+paint+'endstream']);
    });
    const xref=at;
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
  }
  async function make(plan) {
    if(document.fonts) {
      await document.fonts.load('900 25px Cairo');
      await document.fonts.ready;
    }
    const images=[];
    for(let page=0;page<5;page++) {
      const canvas=page<4 ? drawPage(plan,page) : drawGuide(plan);
      const jpeg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject(Error('تعذّر تجهيز الصفحة.')), 'image/jpeg',.94));
      images.push(new Uint8Array(await jpeg.arrayBuffer()));
      canvas.width=1; canvas.height=1;
    }
    return pack(images);
  }
  globalThis.SofraPDF={make};
})();
