'use strict';
const sourceFiles=KM_SOURCE_DATA.files;
const sourceCharacters=new Map(Object.entries(KM_SOURCE_DATA.characters).map(([k,[level,files,meta]])=>
  [k,{k,level,files,meta}]));
const sourceOnly=[...sourceCharacters.values()].filter(e=>!KM.kanji.has(e.k));
const sourceCourse=sourceOnly.filter(e=>e.level==='N1'||e.level==='N2').sort((a,b)=>
  (a.meta?.[1]||999)-(b.meta?.[1]||999)||(a.meta?.[5]||9999)-(b.meta?.[5]||9999)||a.k.localeCompare(b.k,'ja'));
const sourceCourseKeys=new Set(sourceCourse.map(e=>e.k));
const uniqueCatalogCount=new Set([...KM.kanji.keys(),...sourceCharacters.keys(),...Object.keys(supplemental)]).size;
for(const {k,meta} of sourceCharacters.values()){
  if(!meta) continue;
  reference.meta[k]??=meta;
  const [base,,,,,,components]=meta;
  for(const part of new Set([base,...components.flatMap(p=>p.slice(0,2))].filter(Boolean))){
    if(!refsByPart.has(part)) refsByPart.set(part,new Set());
    refsByPart.get(part).add(k);
  }
}

const sourceStudyGlosses={
  '態':'durum, tutum','姿':'biçim, duruş','影':'gölge, yansıma','響':'yankı, etki','応':'yanıt vermek, uymak',
  '創':'yaratmak, kurmak','構':'yapı kurmak, düzenlemek','拠':'dayanak, dayanmak','拡':'genişletmek',
  '抗':'direnmek, karşı koymak','握':'kavramak, sıkmak','措':'önlem almak','控':'dizginlemek, geri durmak',
  '秘':'gizli, sır','穏':'sakin, istikrarlı','促':'teşvik etmek, hızlandırmak','催':'düzenlemek, tetiklemek',
  '葬':'gömmek, cenaze','墓':'mezar','株':'hisse, bitki kökü','維':'korumak, bir arada tutmak',
  '凌':'aşmak, dayanmak','揺':'sarsılmak, sallanmak','誘':'davet etmek, yöneltmek',
  '境':'sınır, çevre','映':'yansımak, görüntülemek','担':'üstlenmek, taşımak',
  '復':'geri dönmek, eski hâline getirmek','絡':'bağlanmak, ilişki kurmak','繰':'tekrarlamak, bir makaraya sarmak'
};
const sourceMeaning=k=>uiLang()==='en'?kanjiEn(k):KM.kanji.get(k)?.tr||supplemental[k]?.tr||sourceStudyGlosses[k]||'';
const sourceDue=()=>sourceCourse.filter(e=>{
  const card=state.cards[e.k];
  return card?.learned&&(card.due??0)<=Date.now();
}).sort((a,b)=>(state.cards[a.k].due??0)-(state.cards[b.k].due??0));
const sourceReadingMatch=(entry,query)=>{
  if(!query) return true;
  const meta=radicalInfo(entry.k);
  const normalized=KM.kana(query).replace(/[.・-]/g,'');
  const readings=[...(meta?.[2]??[]),...(meta?.[3]??[])];
  return entry.k.includes(query)||sourceMeaning(entry.k).toLocaleLowerCase(loc()).includes(query)||
    Boolean(normalized)&&readings.some(r=>KM.kana(r).replace(/[.・-]/g,'').includes(normalized));
};
function sourceMatches(p) {
  const query=p.query.trim().toLocaleLowerCase(loc());
  const pool=p.kind==='study'?sourceCourse:[...sourceCharacters.values()];
  return pool.filter(e=>(p.level==='all'||(e.level||'none')===p.level)&&
    (p.file==='all'||e.files.includes(Number(p.file)))&&(!p.radical||radicalInfo(e.k)?.[0]===p.radical)&&sourceReadingMatch(e,query));
}
function sourceSelect(id,label,options,current) {
  return '<label>'+esc(label)+'<select id="'+id+'">'+options.map(([value,text])=>
    '<option value="'+esc(value)+'" '+(String(value)===String(current)?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
}
function sourceList(p) {
  const matches=sourceMatches(p);
  const study=p.kind==='study';
  const fresh=study?matches.filter(e=>!state.cards[e.k]?.learned):[];
  return '<div class="between"><p class="muted"><strong data-source-count>'+matches.length+'</strong> kanji</p>'+
    (fresh.length?btn(t('Sıradaki {n} kanjiyi çalış',{n:Math.min(fresh.length,8)}),'source-start','','primary','book'):'')+'</div>'+
    (matches.length?'<div class="source-grid">'+matches.slice(0,p.limit).map(e=>{
      const meta=radicalInfo(e.k), mark=state.cards[e.k]?.learned;
      return '<button class="card source-tile '+(mark?'known-glyph':'')+'" '+act('inspect-kanji',e.k)+'><span class="jp source-glyph" lang="ja">'+esc(e.k)+'</span>'+
        '<span class="small muted">'+esc([meta?.[0],e.level||(KM.kanji.get(e.k)?.level??'')].filter(Boolean).join(' · '))+'</span>'+
        (sourceMeaning(e.k)?'':'<span class="small muted">'+noMeaning()+'</span>')+
        (mark?'<span class="small">✓ '+t('Öğrenildi')+'</span>':'')+'</button>';
    }).join('')+'</div>':'<p>'+t('Bu filtrelerle eşleşen kanji yok.')+'</p>')+
    (matches.length>p.limit?btn(t('Daha fazla göster'),'source-more','','soft'):'');
}
function sourcesKanjiScreen(p) {
  const study=p.kind==='study';
  const levelOptions=[['all',t('Tüm seviyeler')],['N1','N1'],['N2','N2'],...(!study?[['N3','N3'],['none',t('Bu listelerde sınıflandırılmamış')]]:[])];
  const radicals=[...new Set((study?sourceCourse:[...sourceCharacters.values()]).map(e=>radicalInfo(e.k)?.[0]).filter(Boolean))];
  radicals.sort((a,b)=>a.localeCompare(b,'ja'));
  return {label:t(study?'Kaynak çalışma yolu':'Kaynak kanjileri'),body:inner(
    '<h1>'+t(study?'Kaynak kartları':'Kaynak kanjileri')+'</h1>'+
    (!study?'<p class="muted">'+sourceCharacters.size+' kanji · '+t('{n} dosya',{n:sourceFiles.length})+'</p>':'')+
    '<input id="source-search" type="search" placeholder="'+t('Kanji veya okunuş ara')+'" aria-label="'+t('Kaynak kanjilerinde ara')+'" value="'+esc(p.query)+'">'+
    fold('source-filters',t(p.file!=='all'||p.radical?'Filtreler · Etkin':'Filtreler'),
      '<div class="source-filters">'+sourceSelect('source-level',t('Seviye'),levelOptions,p.level)+
      sourceSelect('source-radical',t('Klasik radikal'),[['',t('Tüm radikaller')],...radicals.map(k=>[k,k+(glyphPart(k)?' · '+glyphPart(k):'')])],p.radical)+
      (!study?sourceSelect('source-file',t('Kaynak dosya'),[['all',t('Beş dosyanın tamamı')],...sourceFiles.map(([name],i)=>[i,name])],p.file):'')+'</div>','target')+
    '<div id="source-list" class="stack">'+sourceList(p)+'</div>'+
    fold('source-tools',t('Diğer kaynak seçenekleri'),'<div class="chips">'+
      btn(t(study?'Kaynak dosyaları':'N1/N2 kartlarını çalış'),'open-source',study?'all':'study','soft',study?'search':'book')+
      btn(t('Kaynak tekrarları')+' ('+sourceDue().length+')','source-review','','soft','repeat')+'</div>'+
      (!study?'<ul>'+sourceFiles.map(([label,count,target])=>'<li>'+esc(label)+' · '+count+' '+t(target?'hedef kanji':'kelimelerdeki kanji')+'</li>').join('')+'</ul>':''),'book'))};
}
const refreshSourceList=p=>{
  const list=$('#source-list',overlay);
  if(list) list.innerHTML=sourceList(p);
};
function sourceFlashScreen(p) {
  const label=t('Kaynak kanji kartları');
  const k=p.queue[p.index];
  if(!k) return {label,pct:100,body:center(maru('wave')+'<h1>'+t('Oturum tamamlandı')+'</h1><p>'+t('{n} kanjinin tekrar zamanı kaydedildi.',{n:p.index})+'</p>'),footer:btn(t('Kapat'),'close')};
  const [rad,num,on,kun,,,components]=radicalInfo(k);
  const readings=(title,items)=>'<div><strong>'+title+'</strong><p class="jp" lang="ja">'+esc(items.join('、')||'—')+'</p></div>';
  const card=state.cards[k]??{};
  const footer=p.flipped?'<div class="rating">'+['Tekrar','Zor','İyi','Kolay'].map((name,i)=>
    btn(t(name)+'<small>'+(i?t('{n} gün',{n:interval(card,i).interval}):t('10 dk'))+'</small>','source-rate',String(i),'soft')).join('')+'</div>':
    btn(t('Okunuşu göster'),'source-flip');
  return {label,pct:p.index/p.queue.length*100,body:inner('<div class="between"><span class="tag">'+(p.index+1)+' / '+p.queue.length+'</span><span class="tag">'+
    sourceCharacters.get(k).level+'</span></div><div class="card flash"><div class="glyph jp" lang="ja">'+esc(k)+'</div>'+
    (p.flipped?'<h2>'+esc(sourceMeaning(k)||noMeaning())+'</h2>'+englishNote(sourceMeaning(k),kanjiEn(k)):'<p class="muted">'+t('Okunuşunu ve radikalini hatırlamaya çalış.')+'</p>')+'</div>'+
    (p.flipped?'<section class="card reading-grid">'+readings('Onyomi',on)+readings('Kunyomi',kun)+'</section>'+
      (rad?'<div class="chips">'+radicalChip(rad)+'<span class="tag">Kangxi #'+num+'</span></div>':'')+
      (components.length?'<div class="chips">'+components.map(([p,base])=>radicalChip(p,base)).join('')+'</div>':'')+
      btn(t('Kanji ayrıntısını aç'),'inspect-kanji',k,'soft','search'):'')
  ),footer};
}
function handleSourceClick(action,value) {
  const p=panel();
  switch(action){
    case 'open-source':{
      const study=value!=='all';
      pushPanel('source',{kind:study?'study':'all',level:study&&sourceCourse.some(e=>e.level===value)?value:'all',file:'all',radical:'',query:'',limit:60});
      break;
    }
    case 'source-more':p.limit+=60;refreshSourceList(p);break;
    case 'source-start':{
      const queue=sourceMatches(p).filter(e=>!state.cards[e.k]?.learned).slice(0,8).map(e=>e.k);
      if(queue.length) pushPanel('sourceFlash',{queue,index:0,flipped:false});
      break;
    }
    case 'source-review':{
      const queue=sourceDue().slice(0,16).map(e=>e.k);
      if(queue.length) pushPanel('sourceFlash',{queue,index:0,flipped:false});
      else toast(t('Şu anda kaynak kanji tekrarı beklemiyor.'));
      break;
    }
    case 'source-flip':p.flipped=true;renderOverlay();$('.action-bar button',overlay)?.focus();break;
    case 'source-rate':{
      const k=p.queue[p.index],rating=Number(value);
      if(!k||!p.flipped||![0,1,2,3].includes(rating)) break;
      const card=state.cards[k]??={};
      Object.assign(card,interval(card,rating),{learned:true,missed:false});
      gain(3,'review');
      p.index++;
      p.flipped=false;
      renderOverlay();
      $('.action-bar button',overlay)?.focus();
      break;
    }
    default:return false;
  }
  return true;
}
