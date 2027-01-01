'use strict';
const panelStack = [];
const panel = () => panelStack.at(-1);
function pushPanel(type,fields={}) {
  panelStack.push({type,...fields});
  renderOverlay();
  focusOverlay();
}
function popPanel() {
  if (!panelStack.length) return false;
  if (panel().busy) return true;
  const closed=panelStack.pop();
  render();
  // Vazgeçilen geri yüklemede yapıştırılan kod kaybolmasın.
  const area=closed.type==='restore'?$('#backup',app):null;
  if(area) area.value=closed.code;
  if(panel()||dict||session) focusOverlay();
  else $(closed.type==='restore'?'[data-act=import]':'.top [data-act=dictionary]',app)?.focus();
  return true;
}
const imported = id=>KMLibrary.words.get(id);
const pendingBuiltin = () => Object.entries(state.wordCards)
  .filter(([id,r])=>r.studying&&(r.due??0)<=Date.now()&&KM.words.has(id)).map(([id])=>id);
// Hiç puanlanmamış ve yanlışlardan gelmeyen kart yenidir; "Tekrar" puanı reps:0 yazdığı için tekrar sayılmaz.
const isNewCard = card => card.reps===undefined&&!card.errors;
const newWordsLeft = () => Math.max(0,state.newLimit-(daily().newWords??0));
function wordQueue(filter) {
  // Tekrarlar yeni kartlardan önce, her grupta en gecikmiş olan ilk sırada.
  const due=[
    ...(filter==='builtin'?[]:KMLibrary.pendingWords().map(w=>({id:w.id,source:'imported',card:w.schedule}))),
    ...(filter==='imported'?[]:pendingBuiltin().map(id=>({id,source:'builtin',card:state.wordCards[id]})))
  ].sort((a,b)=>Number(isNewCard(a.card))-Number(isNewCard(b.card))||(a.card.due??0)-(b.card.due??0));
  let left=newWordsLeft(), held=0;
  const queue=[];
  for(const {id,source,card} of due){
    if(isNewCard(card)){
      if(!left){held++;continue;}
      left--;
    }
    queue.push({id,source});
  }
  return {queue,held};
}
const openCollection = () => pushPanel('collection',{query:'',filter:'all',limit:60});
const openImporter = () => pushPanel('importer',{group:0,language:'source',text:''});
const openWord = (id,source='builtin') => pushPanel('word',{id,source});
const getWord = p=>p.source==='imported'?imported(p.id):KM.words.get(p.id);
const sentenceExamples = word => word.examples ?? word.sentenceIds.map(id=>KM.sentences.get(id));
function wordButton(word,source='builtin') {
  return '<button class="entry card jp" lang="ja" '+act('open-word',source+'|'+word.id)+'>'+rubyText(word.text,word.reading)+
    '<span class="small muted">'+esc(wordGloss(word)?.split('\n')[0].slice(0,75)||missingMeaning(word))+'</span></button>';
}
// Yerleşik kayıtlarda eksik anlam arayüz dilindeki anlamdır; içe aktarılanlar kaynak dilinde olabilir.
function missingMeaning(word) { return KM.words.has(word.id)?noMeaning():t('Anlam eksik'); }
const wordEnglishNote = word => word.schedule?'':englishNote(word.meaning,wordEn(word.text,word.reading));
function rubyText(text,reading,reveal=state.furigana) {
  if(!reveal||!reading||text.length>14||reading.length>32||/[・/]/.test(reading)||!KM.han(text).length) return esc(text);
  const shape=text.match(/^([\p{Script=Hiragana}]*)([\p{Script=Han}々]+)([\p{Script=Hiragana}]*)$/u);
  if(shape){
    const [,prefix,glyphs,suffix]=shape;
    if(reading.startsWith(prefix)&&reading.endsWith(suffix)&&reading.length>prefix.length+suffix.length){
      return esc(prefix)+'<ruby>'+esc(glyphs)+'<rt>'+esc(reading.slice(prefix.length,reading.length-suffix.length))+'</rt></ruby>'+esc(suffix);
    }
  }
  return '<ruby>'+esc(text)+'<rt>'+esc(reading)+'</rt></ruby>';
}
function studyToggle(word,p) {
  const working=p.source==='imported'?word.studying:state.wordCards[word.id]?.studying;
  return btn(t(working?'Öğrenme listesinde':'Öğrenme listeme ekle'),'word-study',working?'remove':'add',working?'soft':'primary',working?'check':'repeat');
}
function wordScreen(p) {
  const word=getWord(p);
  if(!word) return {label:t('Kelime'),body:inner('<h1>'+t('Kelime bulunamadı')+'</h1>')};
  const meaningTitle=p.source!=='imported'?(uiLang()==='en'?'İngilizce anlamı':'Türkçe anlamı'):
    !word.language||word.language==='tr'?'Türkçe anlamı':word.language==='en'?'İngilizce anlamı':'Kaynak anlamı';
  const known=word.kanji.map(k=>KM.kanji.get(k)).filter(Boolean);
  const examples=sentenceExamples(word);
  const key=word.lexemeId??KM.lexemeId(word.text,word.reading);
  const otherSenses=p.source==='imported'?
    [...(KMLibrary.lexemes.get(key)?.senseIds||[])].filter(id=>id!==word.id).map(imported):
    [...(KM.lexemes.get(key)?.senseIds||[])].filter(id=>id!==word.id).map(id=>KM.words.get(id));
  const translation=e=>p.source!=='imported'&&uiLang()==='en'?'<small class="muted">'+t('İngilizce çeviri yok')+'</small>':
    e.meaning?'<p>'+esc(e.meaning)+'</p>':'<small class="muted">'+t('Cümle çevirisi eksik.')+'</small>';
  return {label:t('Kelime sözlüğü'),body:inner(
    '<div class="between"><div><h1 class="jp" lang="ja">'+rubyText(word.text,word.reading)+'</h1><p class="muted jp">'+esc(word.reading||t('Okunuş eksik'))+'</p></div>'+
      (state.voice?iconBtn(t('Kelimeyi dinle'),p.source==='imported'?'say-local':'say','sound',word.text):'')+'</div>'+
    '<div class="card stack"><h2>'+t(meaningTitle)+'</h2>'+
      '<p class="word-meaning">'+esc(wordGloss(word)||missingMeaning(word))+'</p>'+wordEnglishNote(word)+
      (word.source==='jmdict'?'<small class="muted">'+t('Yazım ve okunuş · JMdict')+'</small>':'')+(word.language==='source'&&word.meaning?'<small class="muted">'+t('Türkçe karşılığı doğrulanmadı. Düzenle bölümünden ekleyebilirsin.')+'</small>':'')+
      (word.tags?.length?'<div class="chips">'+word.tags.map(tag=>'<span class="tag">'+esc(tag)+'</span>').join('')+'</div>':'')+
      '<div class="chips">'+studyToggle(word,p)+(p.source==='imported'?btn(t('Düzenle'),'word-edit','','soft','pencil'):'')+'</div></div>'+
    (word.kanji.length?'<h2>'+t('İlgili kanjiler')+'</h2><div class="chips">'+word.kanji.map(k=>'<button class="chip jp" '+act('inspect-kanji',k)+'>'+esc(k)+'</button>').join('')+'</div>':'')+
    (known.length?'<p class="muted">'+t('Kanjilerin çalışma seviyesi')+' · '+[...new Set(known.map(e=>e.level))].join(' / ')+'</p>':'')+
    (examples.length?'<h2>'+t('Örnek cümleler')+'</h2>'+examples.map(e=>'<div class="card detail"><div class="between"><p class="jp interactive-text" lang="ja">'+
      showSentence(e.text,e.reading,word.id,p.source,true)+'</p>'+(state.voice?iconBtn(t('Cümleyi dinle'),p.source==='imported'?'say-local':'say','sound',e.text):'')+'</div>'+
      translation(e)+
      (p.source==='imported'?(e.reading?'<p class="jp muted">'+esc(e.reading)+'</p>':'<small class="muted">'+t('Cümlenin okunuşu eksik.')+'</small>'):'')+'</div>').join(''):'')+
    (otherSenses.length?'<h2>'+t('Aynı yazım ve okunuşta diğer anlamlar')+'</h2><div class="dictionary-list">'+otherSenses.map(w=>wordButton(w,p.source)).join('')+'</div>':'')+
    relatedWords(known,word.id)
  )};
}
function relatedWords(known,excluded) {
  const unique=new Map();
  for(const k of known) for(const w of [...KM.linked(k.k),...KMLibrary.linked(k.k)]){
    if(w.id!==excluded) unique.set(w.id,w);
  }
  if(!unique.size) return '';
  return '<h2>'+t('Bağlantılı kelimeler')+'</h2><div class="dictionary-list">'+[...unique.values()].slice(0,12).map(w=>wordButton(w,w.schedule?'imported':'builtin')).join('')+'</div>';
}
function showSentence(text,reading,id,source='builtin',interactive=true,segments=null) {
  const word=source==='builtin'?KM.words.get(id):imported(id);
  if (!segments&&source==='builtin') {
    const match=KM.entries.find(e=>e.sentence===text&&e.wordId===id);
    if(match) segments=reference.tokens[match.k];
  }
  if (segments?.length) {
    const marked=segments.map(([token,kana])=>{
    const markup=rubyText(token,kana);
    const isTarget=word?.text===token&&word.reading===kana;
    const candidates=(KM.wordsByText.get(token)||[]).filter(w=>w.reading===kana);
    const other=isTarget?word:candidates.length===1?candidates[0]:null;
    if(isTarget||other){
      const classes='text-link jp'+(isTarget?' focused-word':'');
      return interactive?'<button class="'+classes+'" '+act('open-word',source+'|'+other.id)+'>'+markup+'</button>':
        isTarget?'<mark class="focused-word">'+markup+'</mark>':markup;
    }
    const keys=KM.han(token);
    return interactive&&keys.length?'<button class="text-link jp" '+act('inspect-token',JSON.stringify([token,kana]))+'>'+markup+'</button>':markup;
    });
    for(let i=1;i<segments.length;i++){
      if(!/^[。、！？」』）]$/.test(segments[i][0])) continue;
      marked[i-1]='<span class="jp-no-break">'+marked[i-1]+marked[i]+'</span>';
      marked[i]='';
    }
    return marked.join('');
  }
  const term=word?.text;
  const at=term?text.indexOf(term):-1;
  const fragment=value=>[...value].map(char=>interactive&&KM.han(char).length?
    '<button class="text-link jp" '+act('inspect-kanji',char)+'>'+esc(char)+'</button>':esc(char)).join('');
  if(at<0) return reading?rubyText(text,reading):fragment(text);
  const highlighted=rubyText(term,word.reading);
  return fragment(text.slice(0,at))+
    (interactive?'<button class="text-link focused-word jp" '+act('open-word',source+'|'+word.id)+'>'+highlighted+'</button>':'<mark class="focused-word">'+highlighted+'</mark>')+
    fragment(text.slice(at+term.length));
}
function wordEditScreen(p) {
  const word=imported(p.id);
  if(!word) return {label:t('Kelime düzenle'),body:inner('<p>'+t('Kelime bulunamadı.')+'</p>')};
  const input=(name,label,value)=>'<label>'+label+'<input name="'+name+'" value="'+esc(value)+'"></label>';
  const text=(name,label,value)=>'<label>'+label+'<textarea name="'+name+'" rows="3">'+esc(value)+'</textarea></label>';
  const example=word.examples[0]||{};
  return {label:t('Kelime düzenle'),body:inner('<h1>'+esc(word.text)+'</h1><form id="word-editor" class="card edit-form">'+
    input('text',t('Kelime'),word.text)+input('reading',t('Hiragana okunuşu'),word.reading)+text('meaning',t('Anlam'),word.meaning)+
    '<label>'+t('Anlamın dili')+'<select name="language">'+[['tr','Türkçe'],['en','English'],['source',t('Kaynak dili / doğrulanmadı')]].map(([id,label])=>
      '<option value="'+id+'" '+((word.language??'source')===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
    input('tags',t('Etiketler (virgülle ayır)'),word.tags.join(', '))+text('sentence',t('Örnek cümle'),example.text)+
    input('sentenceReading',t('Cümlenin okunuşu'),example.reading)+text('translation',t('Örnek cümle çevirisi'),example.meaning)+
    (word.examples.length>1?'<small class="muted">'+t('Diğer {n} örnek korunur.',{n:word.examples.length-1})+'</small>':'')+
    (p.error?'<p role="alert" class="note">'+esc(t(p.error))+'</p>':'')+'</form>'+
    (p.confirm?'<div class="card stack"><p>'+t('Bu kelime ve kelimeye ait tekrar kaydı silinecek.')+'</p>'+btn(t('Silmeyi onayla'),'word-delete-now','','primary')+'</div>':btn(t('Kelimeyi sil'),'word-delete','','soft'))),
    footer:p.busy?'<p role="status">'+t('Kaydediliyor…')+'</p>':btn(t('Kaydet'),'word-save')};
}
const lexemeKey = word=>word.lexemeId??KM.lexemeId(word.text,word.reading);
function filteredWords(p) {
  const query=p.query.trim().toLocaleLowerCase(loc());
  return [...KMLibrary.words.values()].filter(w=>
    (p.filter==='all'||p.filter==='studying'&&w.studying||p.filter==='missing'&&(!w.reading||!w.meaning))&&
    (!query||[w.text,w.reading,w.meaning,...w.tags].some(v=>v.toLocaleLowerCase(loc()).includes(query))));
}
// Aynı yazım ve okunuştan tek kart: listede (içe aktarılan ya da yerleşik) olanlar atlanır.
function studyCandidates(list) {
  const taken=new Set([...KMLibrary.words.values()].filter(w=>w.studying).map(lexemeKey));
  for(const [id,card] of Object.entries(state.wordCards)) if(card.studying&&KM.words.has(id)) taken.add(lexemeKey(KM.words.get(id)));
  const ids=[];
  for(const word of [...list.filter(w=>w.meaning),...list.filter(w=>!w.meaning)]){
    const key=lexemeKey(word);
    if(word.studying||taken.has(key)) continue;
    taken.add(key);ids.push(word.id);
  }
  return ids;
}
function collectionList(p) {
  const all=filteredWords(p);
  const grouped=[...new Map(all.map(word=>[lexemeKey(word),word])).values()];
  const addable=studyCandidates(all).length;
  return '<p class="muted">'+t('{n} içe aktarılan yazım ve okunuş · {m} anlam kaydı',{n:grouped.length,m:all.length})+'</p>'+
    (p.busy?'<p role="status">'+t('Ekleniyor…')+'</p>':addable?btn(t('Listelenen {n} kelimeyi çalışmaya ekle',{n:addable}),'collection-study','','soft','check')+
      '<small class="muted">'+t('Aynı yazım ve okunuş için tek kart eklenir. Günlük yeni kart sınırı: {n}.',{n:state.newLimit})+'</small>':'')+
    (p.error?'<p role="alert" class="note">'+esc(t(p.error))+'</p>':'')+
    (grouped.length?'<div class="dictionary-list">'+grouped.slice(0,p.limit).map(w=>wordButton(w,'imported')).join('')+'</div>':'<p>'+t('Bu filtrede gösterilecek kelime yok.')+'</p>')+
    (grouped.length>p.limit?btn(t('Daha fazla göster'),'collection-more','','soft'):'');
}
function collectionScreen(p) {
  return {label:t('İçe aktarılan kelimeler'),body:inner('<h1>'+t('Kelime koleksiyonum')+'</h1><div class="chips">'+
    btn(t('İçe aktar'),'open-import','','primary','arrow')+btn(t('Kelime tekrarı')+' ('+wordQueue('imported').queue.length+')','word-review','imported','soft','repeat')+'</div>'+
    '<div class="collection-filters"><input id="collection-search" type="search" placeholder="'+t('Kelime ya da etiket ara')+'" aria-label="'+t('Koleksiyonda ara')+'" value="'+esc(p.query)+'">'+
    '<select id="collection-filter" aria-label="'+t('Koleksiyon filtresi')+'">'+[['all','Tüm içe aktarılanlar'],['studying','Öğrenme listem'],['missing','Eksik bilgiler']].map(([id,label])=>
    '<option value="'+id+'" '+(id===p.filter?'selected':'')+'>'+t(label)+'</option>').join('')+'</select></div>'+
    '<div id="collection-list" class="stack">'+collectionList(p)+'</div>')};
}
function importerScreen(p) {
  const fields={text:'Kelime',reading:'Okunuş',meaning:'Anlam',sentence:'Örnek cümle',sentenceReading:'Cümle okunuşu',translation:'Cümle çevirisi'};
  const group=p.groups?.[p.group];
  const select=(id,label,options,chosen)=>'<label>'+t(label)+'<select id="'+id+'">'+options.map(([value,text])=>
    '<option value="'+value+'" '+(value===chosen?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
  const header=h=>/^Alan \d+$/.test(h)?t('Alan {n}',{n:h.slice(5)}):t(h);
  const preview=group ? group.rows.slice(0,6).map(row=>KMLibrary.mapped(row,group.map,p.language)) : [];
  const report=p.report;
  const body='<h1>'+t('Kelime içe aktar')+'</h1><p class="muted">'+t('CSV, TSV, TXT ve Anki APKG dosyaları bu cihazda işlenir.')+'</p>'+
    (!group&&!report?'<div class="card edit-form"><label>'+t('Dosya seç')+'<input id="import-file" type="file" accept=".csv,.tsv,.txt,.apkg"></label>'+
      '<label>'+t('Veya satırları yapıştır')+'<textarea id="import-text" rows="5" placeholder="語彙&#9;ごい&#9;'+t('sözcük dağarcığı')+'">'+esc(p.text)+'</textarea></label>'+
      btn(t('Yapıştırılan metni önizle'),'import-text','','soft')+'</div>':'')+
    (group?'<details class="card" '+(p.mappingOpen?'open':'')+'><summary>'+t('Alan eşleştirmesini değiştir')+'</summary><div class="edit-form mapping-form">'+select('import-group','Not türü',p.groups.map((g,i)=>[i,t(g.name)+' · '+t('{n} satır',{n:g.rows.length})]),p.group)+
      Object.entries(fields).map(([id,label])=>select('map-'+id,label,[[-1,t('Eşleme yok')],...group.headers.map((h,i)=>[i,header(h)])],group.map[id])).join('')+
      select('import-language','Anlamların dili',[['source',t('Kaynak dili / doğrulanmadı')],['tr','Türkçe'],['en','English']],p.language)+'</div></details>'+
      '<h2>'+t('Önizleme')+'</h2><p class="muted">'+t('{n} satır',{n:p.groups.reduce((n,g)=>n+g.rows.length,0)})+' · '+t('{n} not türü',{n:p.groups.length})+'</p>'+
      '<div class="stack">'+preview.map(w=>w?'<div class="card"><strong class="jp">'+rubyText(w.text,w.reading)+'</strong><p>'+esc(w.meaning||t('Anlam eksik'))+'</p>'+
        '<small class="muted">'+esc((w.reading||t('Okunuş eksik'))+' · '+w.kanji.join(' '))+'</small></div>':'<p class="note">'+t('Japonca kelime alanı eksik. Bu satır atlanır.')+'</p>').join('')+'</div>':'')+
    (report?'<div class="stat-grid">'+[['added','İçe aktarılan'],['merged','Birleştirilen'],['skipped','Atlanan'],['incomplete','Eksik okunuş veya anlam']].map(([id,label])=>
      '<div class="card"><strong data-import-stat="'+id+'">'+report[id]+'</strong>'+t(label)+'</div>').join('')+'</div>'+
      '<div class="chips">'+btn(t('Koleksiyonumu aç'),'import-collection','','primary')+btn(t('Başka dosya'),'import-reset','','soft')+'</div>':'')+
    (p.error?'<p role="alert" class="note">'+esc(t(p.error))+'</p>':'')+(p.busy?'<p role="status">'+t('Dosya işleniyor…')+'</p>':'');
  return {label:t('İçe aktar'),body:inner(body),footer:group&&!p.busy?btn(t('Koleksiyona aktar'),'import-confirm')+btn(t('Baştan başla'),'import-reset','','soft'):''};
}
function restoreScreen(p) {
  const summary=(data,words)=>[
    data.name||'—', data.level, data.xp,
    Object.values(data.cards).filter(c=>c.learned).length,
    Object.keys(data.lessons).length,
    Object.keys(data.days).filter(date=>data.days[date].xp>0).sort().at(-1)||'—',
    words
  ];
  const now=summary(state,KMLibrary.words.size);
  const backup=summary(p.next,p.words??t('Değişmez'));
  const labels=['İsim','Seviye','XP','Öğrenilen kanji','Tamamlanan ders','Son çalışma günü','İçe aktarılan kelime'].map(label=>t(label));
  return {label:t('Yedeği yükle'),body:inner('<h1>'+t('Yedeği yükle')+'</h1><p>'+
    t(p.words===undefined?'Yükleme, bu cihazdaki ilerlemenin üzerine yazar. Yedekte kelime koleksiyonu yok; kelimelerin korunur.':'Yükleme, bu cihazdaki ilerlemenin ve kelime koleksiyonunun üzerine yazar.')+'</p>'+
    '<div class="card stack">'+labels.map((label,i)=>'<div style="overflow-wrap:anywhere"><small class="muted">'+label+'</small><br>'+
      t('Şu an:')+' '+esc(now[i])+' → '+t('Yedek:')+' <strong>'+esc(backup[i])+'</strong></div>').join('')+'</div>'+
    (p.error?'<p role="alert" class="note">'+esc(t(p.error))+'</p>':'')),
    footer:p.busy?'<p role="status">'+t('Yükleniyor…')+'</p>':btn(t('Onayla ve yükle'),'restore-confirm')+btn(t('Vazgeç'),'restore-cancel','','soft')};
}
function extraScreen() {
  const p=panel();
  if(!p) return null;
  return ({collection:collectionScreen,importer:importerScreen,word:wordScreen,edit:wordEditScreen,wordReview:wordReviewScreen,
    kanji:inspectKanjiScreen,known:knownScreen,radicals:radicalsScreen,radical:radicalScreen,compare:compareScreen,token:tokenScreen,solutions:solutionsScreen,source:sourcesKanjiScreen,sourceFlash:sourceFlashScreen,restore:restoreScreen}[p.type]||collectionScreen)(p);
}
async function previewImport(p,load) {
  p.busy=true;p.error='';renderOverlay();
  try {p.groups=KMLibrary.preprocess(await load()).map(g=>({...g,map:KMLibrary.guess(g)}));p.group=0;}
  catch(error){p.error=error.message;}
  finally{p.busy=false;renderOverlay();}
}
function updateCollection(p) {
  const list=$('#collection-list',overlay);
  if(list) list.innerHTML=collectionList(p);
}
function handleExtraInput(el) {
  const p=panel();
  if(!p) return;
  if(el.id==='collection-search'){p.query=el.value;p.limit=60;updateCollection(p);}
  if(el.id==='import-text') p.text=el.value;
  if(el.id==='source-search'){p.query=el.value;p.limit=60;refreshSourceList(p);}
  if(el.id==='radical-search'){p.query=el.value;$('#radical-list',overlay).innerHTML=radicalsList(p);}
}
function handleExtraChange(el) {
  const p=panel();
  if(!p) return;
  if(p.type==='source'&&['source-level','source-file','source-radical'].includes(el.id)){p[el.id.slice(7)]=el.value;p.limit=60;refreshSourceList(p);}
  if(el.id==='collection-filter'){p.filter=el.value;p.limit=60;updateCollection(p);}
  if(el.id==='import-file'&&el.files?.[0]){const file=el.files[0];void previewImport(p,()=>KMLibrary.fileGroups(file));}
  if(el.id.startsWith('import-')||el.id.startsWith('map-')) p.mappingOpen=$('.mapping-form',overlay)?.parentElement.open||false;
  if(el.id==='import-group'){p.group=Number(el.value);renderOverlay();}
  if(el.id==='import-language'){p.language=el.value;renderOverlay();}
  if(el.id.startsWith('map-')&&p.groups?.[p.group]){
    p.groups[p.group].map[el.id.slice(4)]=Number(el.value);
    renderOverlay();
  }
}
async function extraTask(p,task) {
  if(p.busy) return;
  p.busy=true;p.error='';renderOverlay();
  try { await task(); } catch(error){p.error=error.message;}
  finally{p.busy=false;renderOverlay();}
}
function handleExtraClick(action,value) {
  if(handleSourceClick(action,value)) return true;
  const p=panel();
  switch(action){
    case 'open-collection':openCollection();break;
    case 'open-import':openImporter();break;
    case 'import-collection':panelStack.pop();openCollection();break;
    case 'collection-more':p.limit+=60;updateCollection(p);break;
    case 'collection-study':
      void extraTask(p,async()=>{
        const added=await KMLibrary.study(studyCandidates(filteredWords(p)));
        toast(t('{n} kelime öğrenme listene eklendi.',{n:added}));
      });break;
    case 'restore-cancel':popPanel();break;
    case 'restore-confirm':
      void extraTask(p,async()=>{
        try{await restoreBackup(p.code);}
        catch{throw Error('Yedek yüklenemedi veya kaydedilemedi.');}
        panelStack.splice(panelStack.indexOf(p),1);
      });break;
    case 'open-word':{
      const delimiter=value.indexOf('|');
      openWord(value.slice(delimiter+1),value.slice(0,delimiter));break;
    }
    case 'inspect-kanji':{
      pushPanel('kanji',{k:value});
      const current=panel();
      if(!radicalInfo(value)) void lookupMore().then(()=>{if(panel()===current) renderOverlay();});
      break;
    }
    case 'inspect-token':{
      const [text,reading]=JSON.parse(value);
      pushPanel('token',{text,reading});break;
    }
    case 'open-radicals':pushPanel('radicals',{query:'',all:false});break;
    case 'all-radicals':p.all=!p.all;renderOverlay();break;
    case 'open-radical':pushPanel('radical',{key:value});break;
    case 'exam-solutions':pushPanel('solutions',{history:session.history});break;
    case 'start-radical':panelStack.length=0;dict=null;startPractice('component');break;
    case 'compare-kanji':pushPanel('compare',{keys:value.split(' ')});break;
    case 'import-text':void previewImport(p,()=>Promise.resolve(KMLibrary.parseDelimited(p.text)));break;
    case 'import-reset':Object.assign(p,{groups:null,report:null,error:'',text:''});renderOverlay();break;
    case 'import-confirm':
      void extraTask(p,async()=>{
        if(p.groups.some(g=>g.map.text<0)) throw Error('Her not türü için kelime alanını eşleştir.');
        p.report=await KMLibrary.add(p.groups,p.language);p.groups=null;
      });break;
    case 'word-edit':pushPanel('edit',{id:p.id});break;
    case 'word-save':{
      const form=new FormData($('#word-editor',overlay));const old=imported(p.id);
      const language=form.get('language');
      const edits={text:form.get('text'),reading:form.get('reading'),meaning:form.get('meaning'),language,
        tags:form.get('tags').split(','),
        examples:[{text:form.get('sentence'),reading:form.get('sentenceReading'),meaning:form.get('translation'),language},...old.examples.slice(1)]};
      void extraTask(p,async()=>{
        const updated=await KMLibrary.edit(p.id,edits);
        for(const screen of panelStack) if(screen.id===p.id) screen.id=updated.id;
        panelStack.pop();toast(t('Kelime güncellendi.'));
      });break;
    }
    case 'word-delete':p.confirm=true;renderOverlay();break;
    case 'word-delete-now':void extraTask(p,async()=>{await KMLibrary.remove(p.id);panelStack.splice(-2);toast(t('Kelime silindi.'));});break;
    case 'word-study':{
      const studying=value==='add';
      if(p.source==='imported') void extraTask(p,async()=>KMLibrary.edit(p.id,{studying}));
      else {state.wordCards[p.id]??={};state.wordCards[p.id].studying=studying;save();renderOverlay();}
      break;
    }
    case 'word-review':beginWordReview(value);break;
    case 'word-review-flip':p.flipped=true;renderOverlay();break;
    case 'word-rate':void extraTask(p,async()=>rateWord(p,Number(value)));break;
    case 'open-known':pushPanel('known');break;
    case 'set-known':{
      const entry=KM.kanji.get(value);
      if(!entry&&!sourceCourseKeys.has(value)) break;
      const card=state.cards[value]??={};
      card.known=!card.known;
      if(card.known&&!card.learned) Object.assign(card,interval(card,3),{learned:true});
      const y=$('.overlay-body',overlay)?.scrollTop??0;
      save();renderOverlay();
      $('.overlay-body',overlay).scrollTop=y;
      $('[data-act=set-known][data-value="'+value+'"]',overlay)?.focus({preventScroll:true});
      break;
    }
    default:return false;
  }
  return true;
}
function beginWordReview(filter) {
  pushPanel('wordReview',{...wordQueue(filter),index:0,flipped:false});
}
function wordReviewScreen(p) {
  const item=p.queue[p.index];
  const w=item&&getWord(item);
  const label=t('Kelime tekrarı');
  const pct=p.queue.length?p.index/p.queue.length*100:0;
  if(!w) return {label,pct,body:center(maru(p.index?'wave':'')+'<h1>'+label+'</h1><p>'+t(p.index?'Kelime tekrarı tamamlandı.':p.held?'Şu anda çalışılacak kelime yok.':'Bekleyen kelime yok. Kelime sözlüğünden öğrenme listene ekleyebilirsin.')+'</p>'+
    (p.held?'<p class="muted">'+t('Günlük yeni kart sınırı nedeniyle {n} yeni kelime bekletiliyor. Sınırı Profil → Ayarlar bölümünden değiştirebilirsin.',{n:p.held})+'</p>':'')),footer:btn(t('Kapat'),'close')};
  const schedule=item.source==='imported'?w.schedule:state.wordCards[w.id];
  return {label,pct,body:inner('<div class="tag">'+(p.index+1)+' / '+p.queue.length+'</div><div class="card flash"><h1 class="jp">'+
    rubyText(w.text,w.reading,p.flipped&&state.furigana)+'</h1>'+(p.flipped?'<p class="jp">'+esc(w.reading||t('Okunuş eksik'))+'</p><h2>'+esc(wordGloss(w)||missingMeaning(w))+'</h2>'+wordEnglishNote(w):
    '<p class="muted">'+(wordGloss(w)?t('Okunuşu ve anlamı hatırla.'):t('Okunuşu hatırla.')+' '+missingMeaning(w)+'.')+'</p>')+'</div>'+(p.error?'<p role="alert">'+esc(t(p.error))+'</p>':'')),
    footer:p.busy?t('Kaydediliyor…'):p.flipped?'<div class="rating">'+['Tekrar','Zor','İyi','Kolay'].map((name,i)=>btn(t(name)+'<small>'+(i?t('{n} gün',{n:interval(schedule,i).interval}):t('10 dk'))+'</small>','word-rate',i,'soft')).join('')+'</div>':btn(t('Kartı çevir'),'word-review-flip')};
}
async function rateWord(p,rating) {
  const item=p.queue[p.index],w=getWord(item);
  const card=item.source==='imported'?w.schedule:state.wordCards[w.id];
  const first=isNewCard(card);
  const schedule=interval(card,rating);
  if(item.source==='imported') await KMLibrary.edit(w.id,{schedule});
  else Object.assign(state.wordCards[w.id],schedule);
  if(first){
    const today=state.days[dayKey()]??={};
    today.newWords=(today.newWords??0)+1;
  }
  gain(3,'review');
  p.index++;
  p.flipped=false;
}
const kanjiTitle = sourceMeaning;
function radicalChip(part,canonical='') {
  const gloss=glyphPart(part,canonical);
  return '<button class="chip radical-chip" '+act('open-radical',part)+'><span class="jp" lang="ja">'+esc(part)+'</span>'+
    (gloss?'<small>'+esc(gloss)+'</small>':'')+'</button>';
}
// showMissing yalnız true ise yazılı işaret eklenir (.map dizin numarası geçirir).
function kanjiTile(k,showMissing) {
  const learned=Boolean(state.cards[k]?.learned);
  return '<button class="chip kanji-link '+(learned?'known-glyph':'')+'" '+act('inspect-kanji',k)+' aria-label="'+esc(k+' · '+(kanjiTitle(k)||noMeaning())+' · '+t(learned?'öğrenildi':'öğrenilmedi'))+'">'+
    '<span class="jp" lang="ja">'+esc(k)+'</span>'+(showMissing===true&&!kanjiTitle(k)?'<small class="muted">'+noMeaning()+'</small>':'')+(learned?icon('check'):'')+'</button>';
}
function compareCandidates(k) {
  if(familyKeys.includes(k)) return familyKeys;
  const entry=KM.kanji.get(k), glyphs=pieces(k).map(p=>p[0]);
  const candidates=new Set(glyphs.flatMap(part=>[...(refsByPart.get(part)||[])]).filter(c=>c!==k&&(KM.kanji.has(c)||Object.hasOwn(supplemental,c))));
  if(entry) for(const other of related(entry)) candidates.add(other.k);
  return [k,...[...candidates].slice(0,4)];
}
function inspectKanjiScreen(p) {
  const k=p.k, entry=KM.kanji.get(k), supplement=supplemental[k], meta=radicalInfo(k);
  const [rad,num,on,kun,strokes,freq,components]=meta??['',0,[],[],0,0,[]];
  const origin=originFamily[k];
  const choices=compareCandidates(k);
  const allWords=[...KM.linked(k),...KMLibrary.linked(k)];
  const words=[...new Map(allWords.map(w=>[w.id,w])).values()].sort((a,b)=>Boolean(wordGloss(b))-Boolean(wordGloss(a)));
  const source=sourceCharacters.get(k);
  const level=entry?.level||source?.level||supplement?.level;
  const reading=(name,list)=>'<div><strong>'+name+'</strong><p class="jp" lang="ja">'+esc(list.join('、')||'—')+'</p></div>';
  const parts=components.length?components.map(([gl,base,phon])=>{
    const role=origin?.[0]===gl?'Anlam bileşeni':phon||origin?.[1]===gl?'Ses bileşeni':'Görsel bileşen';
    return '<div class="component-row">'+radicalChip(gl,base)+'<span class="muted">'+t(role)+'</span></div>';
  }).join(''):'<p class="muted">'+t('Bu kayıt için görsel ayrım bulunmuyor.')+'</p>';
  const relatedSet=new Set(components.flatMap(a=>[...(refsByPart.get(a[0])||[])]));
  relatedSet.delete(k);
  const common=[...relatedSet].sort((a,b)=>Boolean(KM.kanji.get(b))-Boolean(KM.kanji.get(a))).slice(0,30);
  return {label:t('Kanji sözlüğü'),body:inner('<div class="between dict-detail"><div><div class="glyph jp" lang="ja">'+esc(k)+'</div><h1>'+esc(kanjiTitle(k)||noMeaning())+'</h1>'+englishNote(kanjiTitle(k),kanjiEn(k))+'</div>'+
    '<div class="stack">'+(level?'<span class="tag">'+level+'</span>':'')+
    (strokes?'<span class="tag">'+t('{n} çizgi',{n:strokes})+'</span>':'')+'</div></div>'+
    (meta?'<section class="card reading-grid">'+reading('Onyomi',on)+reading('Kunyomi',kun)+'</section>':'')+
    (entry||sourceCourseKeys.has(k)?'<div class="chips">'+btn(t(state.cards[k]?.known?'Biliyorum ✓':'Biliyorum'),'set-known',k,'soft','check')+'</div>':'')+
    (source?'<section class="card stack"><h2>'+t('Kaynak dosyalar')+'</h2><div class="chips">'+source.files.map(i=>'<span class="tag">'+esc(sourceFiles[i][0])+'</span>').join('')+'</div></section>':'')+
    (entry?wordDetail(entry):supplement?'<p class="note"><strong>'+t('Hafıza hikâyesi')+'</strong><br>'+esc(uiLang()==='en'?t('İngilizce hafıza ipucu yok'):supplement.hint)+'</p>':'')+
    (rad?'<section class="card stack"><h2>'+t('Geleneksel radikal')+' · '+num+'</h2><div class="chips">'+radicalChip(rad)+'</div></section>':'')+
    '<section class="card stack"><h2>'+t('Görsel yapı')+'</h2>'+parts+
    (freq?'<small class="muted">'+t('KANJIDIC2 gazete kullanım sırası')+' · '+freq+'</small>':'')+
    (origin?'<h3>'+t('Oluşum ve tarihsel kayıt')+'</h3><p>'+(uiLang()==='en'?t('İngilizce köken notu yok'):origin[2])+'</p><a href="https://ctext.org/dictionary.pl?if=en&amp;char='+encodeURIComponent(origin[3]||k)+'" target="_blank" rel="noopener">Chinese Text Project · '+(origin[3]||k)+'</a>':
      '<p class="muted">'+t('Bu kanji için tarihsel oluşum notu bulunmuyor.')+'</p>')+'</section>'+
    (choices.length>1?'<div class="chips">'+btn(t('Benzerlerini karşılaştır'),'compare-kanji',choices.join(' '),'soft','grid')+'</div>':'')+
    (words.length?'<h2>'+t('Bağlantılı kelimeler')+'</h2><div class="dictionary-list">'+words.slice(0,24).map(w=>wordButton(w,w.schedule?'imported':'builtin')).join('')+'</div>':'')+
    (common.length?'<h2>'+t('Ortak bileşenli kanjiler')+'</h2><div class="chips">'+common.map(kanjiTile).join('')+'</div>':'')
  )};
}
function tokenScreen(p) {
  const links=KM.wordsByText.get(p.text)||[];
  return {label:t('Cümledeki ifade'),body:inner('<h1 class="jp" lang="ja">'+rubyText(p.text,p.reading)+'</h1><p class="muted jp">'+esc(p.reading||t('Okunuş eksik'))+'</p>'+
    (state.voice?btn(t('Dinle'),'say',p.text,'soft','sound'):'')+
    (links.length?'<div class="dictionary-list">'+links.map(w=>wordButton(w)).join('')+'</div>':'<p class="muted">'+t('Bu ifade için doğrulanmış Türkçe sözlük kaydı bulunmuyor.')+'</p>')+
    '<h2>'+t('İlgili kanjiler')+'</h2><div class="chips">'+KM.han(p.text).map(kanjiTile).join('')+'</div>')};
}
function radicalsList(p) {
  const q=p.query.trim().toLocaleLowerCase(loc());
  const options=Object.entries(reference.radicals).filter(([id,k])=>
    (p.all||refsByPart.has(k)||q)&&(!q||String(id)===q||k.includes(q)||glyphPart(k).toLocaleLowerCase(loc()).includes(q)||radicalVariants[k]?.some(v=>v.includes(q))));
  return '<p class="muted">'+t('{n} radikal',{n:options.length})+'</p><div class="radical-grid">'+options.map(([id,k])=>
    '<button class="card radical-card" '+act('open-radical',k)+'><span class="radical-symbol jp" lang="ja">'+k+'</span><strong>'+esc(glyphPart(k)||t('Radikal')+' '+id)+'</strong><small class="muted">#'+id+'</small></button>').join('')+'</div>';
}
function radicalsScreen(p) {
  return {label:t('Radikal keşfi'),body:inner('<h1>'+t('Radikal keşfi')+'</h1><div class="chips">'+btn(t(p.all?'Katalogda görülenler':'214 radikali göster'),'all-radicals','','soft','grid')+
    (session?'':btn(t('Bileşen alıştırması'),'start-radical','','soft','bolt'))+'</div>'+
    '<input id="radical-search" type="search" placeholder="'+t('Radikal, anlam veya numara ara')+'" aria-label="'+t('Radikallerde ara')+'" value="'+esc(p.query)+'">'+
    '<div id="radical-list" class="stack">'+radicalsList(p)+'</div>')};
}
function radicalScreen(p) {
  const key=p.key;
  const base=Object.hasOwn(radicalVariants,key)?key:variantBase.get(key);
  const equivalents=[...new Set([key,base,...(radicalVariants[base]||[])])].filter(Boolean);
  const keys=[...new Set(equivalents.flatMap(k=>[...(refsByPart.get(k)||[])]))].sort((a,b)=>Boolean(KM.kanji.get(b))-Boolean(KM.kanji.get(a)));
  const shortlist=key==='青'||key==='靑'?familyKeys:keys.slice(0,4);
  const ids=Object.entries(reference.radicals).find(([,k])=>k===key||k===base);
  return {label:t('Radikal ve bileşen'),body:inner('<div class="between dict-detail"><div><div class="glyph jp" lang="ja">'+esc(key)+'</div><h1>'+esc(glyphPart(key,base)||t('Görsel bileşen'))+'</h1></div>'+
    (ids?'<span class="tag">Kangxi #'+ids[0]+'</span>':'')+'</div>'+
    (equivalents.length>1?'<h2>'+t('Varyasyonlar')+'</h2><div class="chips">'+equivalents.map(k=>radicalChip(k)).join('')+'</div>':'')+
    (shortlist.length>1?btn(t('Kanji ailesini karşılaştır'),'compare-kanji',shortlist.join(' '),'soft','grid'):'')+
    '<h2>'+t('İlişkili kanjiler')+'</h2><p class="muted">'+keys.length+' kanji · ✓ '+t('Öğrenilen')+'</p><div class="chips">'+keys.map(kanjiTile).join('')+'</div>'
  )};
}
function compareScreen(p) {
  const readable=['sol','sağ','üst','alt'];
  const position={left:readable[0],right:readable[1],top:readable[2],bottom:readable[3]};
  return {label:t('Kanji karşılaştır'),body:inner('<h1>'+t('Kanji karşılaştır')+'</h1><div class="compare-grid">'+p.keys.map(k=>{
    const meta=radicalInfo(k),origin=originFamily[k];
    return '<article class="card stack">'+kanjiTile(k)+'<h2>'+esc(kanjiTitle(k)||noMeaning())+'</h2>'+englishNote(kanjiTitle(k),kanjiEn(k))+
      (meta?'<p class="jp">'+esc(meta[2][0]||meta[3][0]||'')+'</p><p><strong>'+t('Radikal')+'</strong> <span class="jp">'+esc(meta[0])+'</span></p>':'')+
      (origin?'<p><strong>'+t('Anlam')+'</strong> <span class="jp">'+origin[0]+'</span> · '+esc(glyphPart(origin[0]))+'<br><strong>'+t('Ses')+'</strong> <span class="jp">'+origin[1]+'</span></p>':
        '<p>'+pieces(k).map(([part,,phon,pos])=>'<span class="jp">'+esc(part)+'</span>'+(phon?' · '+t('Ses'):position[pos]?' · '+t(position[pos]):'')).join('<br>')+'</p>')+
      (KM.linked(k)[0]?'<p class="jp">'+rubyText(KM.linked(k)[0].text,KM.linked(k)[0].reading)+'</p>':'')+'</article>';
  }).join('')+'</div>')};
}
function knownScreen() {
  return {label:t('Bildiğim kanjiler'),body:inner('<h1>'+t('Bildiğim kanjiler')+'</h1><p class="muted">'+t('Bildiğini işaretle. Bu kartlar derslerden çıkar ve planlı tekrarları sürer.')+'</p>'+
    chapter().map(l=>'<section class="card stack"><h2>'+t(l.tr)+'</h2><div class="known-grid">'+l.cards.map(e=>{
      const selected=Boolean(state.cards[e.k]?.known);
      return '<button class="chip known-chip" '+act('set-known',e.k)+' aria-pressed="'+selected+'"><span class="jp">'+e.k+'</span><small>'+esc(shownMeaning(e))+'</small></button>';
    }).join('')+'</div></section>').join(''))};
}

function solutionsScreen(p) {
  return {label:t('Deneme çözümleri'),body:inner('<h1>'+t('Deneme çözümleri')+'</h1>'+p.history.map(({q,choice,right},i)=>
    '<article class="card detail"><div class="between"><h2>'+(i+1)+' · '+esc(q.title)+'</h2><span class="tag">'+t(right?'Doğru':'Yanlış')+'</span></div>'+
    '<div class="jp interactive-text" lang="ja">'+showSentence(q.e.sentence,q.e.sentenceKana,q.e.wordId,'builtin',true,reference.tokens[q.e.k])+'</div>'+
    '<p><strong>'+t('Doğru cevap')+'</strong> '+rubyText(q.correct,q.correct===q.e.word?q.e.kana:'')+'</p>'+
    (!right?'<p class="muted">'+t('Seçimin')+' · '+esc(choice)+'</p>':'')+'<p>'+esc(q.why||'')+'</p></article>').join(''))};
}
