'use strict';
globalThis.KMLibrary = (() => {
  const limit = 30000;
  const words = new Map(), lexemes = new Map();
  let byKanji = new Map();
  let connection;
  const storeName = 'words';
  const storageKey = 'kanji-manji-library';
  const limits = {text:100,reading:150,meaning:5000,sentence:1500,translation:1500};
  const containsJapanese = v=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(v);
  const allKana = v=>/^[\p{Script=Hiragana}\p{Script=Katakana}ー・]+$/u.test(v.replace(/\s+/g,''));
  const compact = value=>String(value??'').normalize('NFC').trim().replace(/\s+/g,' ');
  const quick = value=>compact(value).slice(0,80);
  function clean(raw) {
    const fragment=document.createElement('template');
    fragment.innerHTML=String(raw??'').slice(0,20000).replace(/\[sound:[^\]]*\]/gi,'');
    fragment.content.querySelectorAll('script,style,iframe,img,video,audio,object,svg,rt,rp').forEach(node=>node.remove());
    fragment.content.querySelectorAll('br,div,p,li,hr').forEach(node=>node.after(document.createTextNode('\n')));
    return fragment.content.textContent.replace(/\u00a0/g,' ').replace(/\r/g,'').replace(/\n\s*\n+/g,'\n').trim();
  }
  function annotatedReading(raw) {
    const value=compact(clean(raw));
    if(allKana(value)) return KM.kana(value.replace(/\s+/g,''));
    // Anki's Japanese support fields write explicit readings as 漢字[かんじ].
    const hasAnnotation=/\[[\p{Script=Hiragana}\p{Script=Katakana}ー]+\]/u.test(value);
    if(!hasAnnotation) return '';
    const reading=value.replace(/[^\s[\]]*?\[([\p{Script=Hiragana}\p{Script=Katakana}ー]+)\]/gu,'$1').replace(/\s+/g,'');
    return allKana(reading)?KM.kana(reading):'';
  }
  function parseDelimited(text) {
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const directives={};
    while(/^#[^\n]+\n/.test(text)){
      const newline=text.indexOf('\n');
      const match=text.slice(1,newline).match(/^([^:]+):(.*)$/);
      if(!match) break;
      directives[match[1].toLowerCase()]=match[2].trim();
      text=text.slice(newline+1);
    }
    const explicit={tab:'\t',comma:',',semicolon:';',pipe:'|'};
    const sample=text.split('\n',1)[0];
    const sep=explicit[directives.separator]??(sample.includes('\t')?'\t':sample.includes(',')?',':sample.includes(';')?';':sample.includes('|')?'|':null);
    const rows=[];
    let row=[], cell='', quote=false;
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='"'&&sep!==null){
        if(quote&&text[i+1]==='"'){cell+='"';i++;continue;}
        if(quote || cell===''){quote=!quote;continue;}
      }
      if(!quote&&(c==='\n'||c===sep)){
        row.push(cell);cell='';
        if(c==='\n'){if(row.some(x=>x.trim())) rows.push(row);row=[];}
      }else cell+=c;
      if(rows.length>limit) throw Error('Tek aktarımda en çok 30.000 satır işlenebilir.');
    }
    if(quote) throw Error('Dosyada kapanmamış bir CSV/TSV tırnağı var.');
    row.push(cell);
    if(row.some(x=>x.trim())) rows.push(row);
    if(!rows.length) throw Error('Aktarılacak satır bulunamadı.');
    const headers=/^(expression|word|vocabulary|kanji|kelime|reading|kana|okunuş|hiragana|meaning|definition|anlam|sentence|example|語彙|読み方|日本語例文)$/i;
    const colNames=directives.columns?.split(sep||'\t');
    const first=rows[0].filter(v=>headers.test(v.trim())).length;
    const provided=colNames ?? (first>=Math.min(2,rows[0].filter(Boolean).length)?rows.shift():[]);
    const tagsIndex=Number(directives['tags column'])-1;
    const groupIndex=Number(directives['notetype column'])-1;
    const columnsMeta=new Set(['guid column','notetype column','deck column','tags column'].map(key=>Number(directives[key])-1));
    const groups=new Map();
    for(const cells of rows){
      const name=cells[groupIndex]||'Metin dosyası';
      if(!groups.has(name)) groups.set(name,{name,headers:provided.filter((_,i)=>!columnsMeta.has(i)),rows:[]});
      groups.get(name).rows.push({cells:cells.filter((_,i)=>!columnsMeta.has(i)),tags:compact(cells[tagsIndex]).split(/\s+/).filter(Boolean)});
    }
    if(!groups.size) throw Error('Dosyada yalnızca alan başlıkları var.');
    return [...groups.values()];
  }
  function readApkg(buffer) {
    return new Promise((resolve,reject)=>{
      const worker=new Worker('anki-worker.js');
      const timeout=setTimeout(()=>finish(reject,Error('Anki paketi zaman sınırında açılamadı.')),45000);
      const finish=(done,value)=>{clearTimeout(timeout);worker.terminate();done(value);};
      worker.onmessage=({data})=>data.error?finish(reject,Error(data.error)):finish(resolve,data.groups);
      worker.onerror=()=>finish(reject,Error('Anki ayrıştırıcısı başlatılamadı.'));
      worker.postMessage(buffer,[buffer]);
    });
  }
  async function fileGroups(file) {
    if(file.size>80*1024*1024) throw Error('Dosya 80 MB sınırını aşıyor.');
    if(/\.apkg$/i.test(file.name)) return readApkg(await file.arrayBuffer());
    return parseDelimited(await file.text());
  }
  function preprocess(groups) {
    return groups.map(group=>{
      let headers=group.headers;
      let rows=group.rows;
      const cloze = raw => [...String(raw??'').matchAll(/\{\{c\d+::([\s\S]*?)\}\}/gi)].map(m=>clean(m[1].split('::')[0]));
      if(rows.slice(0,12).some(row=>row.cells.length===1&&cloze(row.cells[0]).length>=3)){
        headers=['Kelime','Okunuş','Anlam'];
        rows=rows.map(row=>{
          const data=cloze(row.cells[0]);
          const reading=data.find(allKana)??'';
          const word=data.find(x=>x!==reading&&containsJapanese(x))??data[1]??'';
          const meaning=data.filter(x=>x!==reading&&x!==word).join('\n');
          return {...row,cells:[word,reading,meaning]};
        });
      } else rows=rows.map(row=>({...row,cells:row.cells.map(clean)}));
      const width=Math.min(100,Math.max(headers.length,...rows.slice(0,64).map(row=>row.cells.length)));
      return {...group,headers:Array.from({length:width},(_,i)=>headers[i]||'Alan '+(i+1)),rows};
    });
  }
  function guess(group) {
    const find = re=>group.headers.findIndex(s=>re.test(s));
    const sample=group.rows.slice(0,16).map(x=>x.cells);
    const measure=(i,fn)=>sample.reduce((total,row)=>total+(fn(compact(row[i]))?1:0),0)/Math.max(1,sample.length);
    const best=(fn,excluded=[],cutoff=.35)=>{
      const options=group.headers.map((_,i)=>({i,score:excluded.includes(i)?-1:measure(i,fn)})).sort((a,b)=>b.score-a.score);
      return options[0]?.score>=cutoff?options[0].i:-1;
    };
    let text=find(/^(expression|japanese|vocabulary|word|kanji|front|kelime|語彙|単語|漢字)$/i);
    let reading=find(/^(reading|kana|hiragana|furigana|okunuş|読み方|読み|ふりがな)$/i);
    let meaning=find(/^(meaning|definition|anlam|translation|定義|意味)$/i);
    let sentence=find(/^(sentence|example|example sentence|örnek cümle|日本語例文|例文)$/i);
    const translation=find(/^(sentence translation|example translation|cümle çevirisi)$/i);
    const sentenceReading=find(/^(sentence reading|example reading|cümle okunuşu|例文の読み)$/i);
    if(text<0) text=best(v=>containsJapanese(v)&&!/[。！？\[\]]/.test(v)&&v.length<=35);
    if(reading<0) reading=best(v=>Boolean(annotatedReading(v)),[text]);
    if(sentence<0) sentence=best(v=>containsJapanese(v)&&/[。！？]$/.test(v)&&v.length>=8,[text,reading],.6);
    if(meaning<0) meaning=best(v=>/[a-zA-Zçğıöşü]/.test(v)&&!containsJapanese(v)&&v.length>1,[text,reading,sentence,translation]);
    if(meaning<0) meaning=find(/^back$/i);
    if(meaning<0) meaning=best(v=>/^[a-zA-Zçğıöşü]/.test(v)&&v.length>2,[text,reading,sentence,translation]);
    return {text,reading,meaning,sentence,translation,sentenceReading};
  }
  function normalizeWord(raw) {
    const text=compact(raw.text).slice(0,limits.text);
    if(!text||!containsJapanese(text)) return null;
    const reading=annotatedReading(raw.reading).slice(0,limits.reading);
    const meaning=String(raw.meaning??'').normalize('NFC').trim().slice(0,limits.meaning);
    const known=value=>['tr','en'].includes(value)?value:'source';
    const language=known(raw.language);
    const tags=[...new Set((Array.isArray(raw.tags)?raw.tags:[]).map(quick).filter(Boolean))].slice(0,40);
    const examples=(Array.isArray(raw.examples)?raw.examples:[]).slice(0,25).flatMap(example=>{
      const text=compact(example?.text).slice(0,limits.sentence);
      return text&&containsJapanese(text)?[{text,reading:compact(example.reading).slice(0,limits.sentence),
        meaning:compact(example.meaning).slice(0,limits.translation),language:known(example.language)}]:[];
    });
    const schedule={};
    for(const field of ['ease','due','interval','reps','errors']) if(Number.isFinite(raw.schedule?.[field])&&raw.schedule[field]>=0) schedule[field]=raw.schedule[field];
    return {id:KM.wordId(text,reading,meaning),lexemeId:KM.lexemeId(text,reading),text,reading,meaning,language,tags,examples,kanji:KM.han(text),schedule,studying:raw.studying===true};
  }
  function mapped(row,map,language) {
    const get=field=>row.cells[map[field]]??'';
    const raw=get('text').replace(/^~\s*/,'');
    const text=raw.replace(/\[[\p{Script=Hiragana}\p{Script=Katakana}ー]+\]/gu,'').replace(/\s+(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])/gu,'').split('\n')[0];
    return normalizeWord({text,reading:get('reading')||annotatedReading(raw),meaning:get('meaning'),language,tags:row.tags,
      examples:[{text:get('sentence'),reading:get('sentenceReading'),meaning:get('translation'),language}]});
  }
  function rebuild(list) {
    words.clear();
    byKanji=new Map();
    lexemes.clear();
    for(const word of list){
      const key=word.lexemeId??KM.lexemeId(word.text,word.reading);
      if(!lexemes.has(key)) lexemes.set(key,{id:key,text:word.text,reading:word.reading,senseIds:new Set()});
      lexemes.get(key).senseIds.add(word.id);
      words.set(word.id,word);
      for(const kanji of word.kanji){
        if(!byKanji.has(kanji)) byKanji.set(kanji,new Set());
        byKanji.get(kanji).add(word.id);
      }
    }
  }
  function getDb() {
    if(connection) return connection;
    connection = new Promise((resolve,reject)=>{
      const req=indexedDB.open('kanji-manji',1);
      req.onupgradeneeded=()=>req.result.createObjectStore(storeName,{keyPath:'id'});
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error('Kelime veritabanı başka bir sekmede kilitli.'));
    });
    return connection;
  }
  function transact(db,mode,callback) {
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,mode);
      const result=callback(tx.objectStore(storeName));
      tx.oncomplete=()=>resolve(result?.result);
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error||Error('Aktarım iptal edildi.'));
    });
  }
  const ready=(async()=>{
    try{
      const db=await getDb();
      rebuild(await transact(db,'readonly',store=>store.getAll()));
    }catch{
      try{rebuild(JSON.parse(localStorage.getItem(storageKey)||'[]').map(normalizeWord).filter(Boolean));}catch{}
    }
  })();
  let pending=Promise.resolve();
  function commit(makeChanges) {
    const work=pending.then(async()=>{
      await ready;
      let db;
      try{db=await getDb();}catch{}
      let change;
      if(db) {
        change=await new Promise((resolve,reject)=>{
          const tx=db.transaction(storeName,'readwrite');
          const store=tx.objectStore(storeName);
          const request=store.getAll();
          let result,error;
          request.onsuccess=()=>{
            try {
              result=makeChanges(new Map(request.result.map(item=>[item.id,item])));
              if(result.clear) store.clear();
              for(const id of result.remove??[]) store.delete(id);
              for(const item of result.put??[]) store.put(item);
            }catch(cause){error=cause;tx.abort();}
          };
          tx.oncomplete=()=>resolve(result);
          tx.onabort=()=>reject(error||tx.error||Error('Aktarım iptal edildi.'));
        });
      }else{
        const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');
        change=makeChanges(new Map(saved.map(item=>[item.id,item])));
        localStorage.setItem(storageKey,JSON.stringify([...change.next.values()]));
      }
      rebuild(change.next.values());
      return change.result;
    });
    pending=work.catch(()=>{});
    return work;
  }
  function merge(current,incoming) {
    const tags=[...new Set([...current.tags,...incoming.tags])].slice(0,40);
    const examples=[...new Map([...current.examples,...incoming.examples].map(e=>[JSON.stringify(e),e])).values()].slice(0,25);
    const language=['tr','en'].find(value=>current.language===value||incoming.language===value)??'source';
    return {...current,tags,examples,language};
  }
  function add(groups,language) {
    return commit(next=>{
      const result={added:0,merged:0,skipped:0,incomplete:0};
      const put=new Map();
      for(const group of groups) for(const row of group.rows){
        const word=mapped(row,group.map,language);
        if(!word){result.skipped++;continue;}
        if(!word.reading||!word.meaning) result.incomplete++;
        const existing=next.get(word.id);
        if(existing){
          const updated=merge(existing,word);
          if(JSON.stringify(updated)===JSON.stringify(existing)){result.skipped++;continue;}
          result.merged++;
          next.set(updated.id,updated);put.set(updated.id,updated);
        }else if(KM.words.has(word.id)&&!word.tags.length&&word.examples.length===0){
          result.skipped++;
        }else{
          result.added++;next.set(word.id,word);put.set(word.id,word);
        }
      }
      if(next.size>limit) throw Error('Kelime koleksiyonu 30.000 kayıt sınırını aşıyor.');
      return {next,put:put.values(),result};
    });
  }
  function edit(id,fields) {
    return commit(next=>{
      const old=next.get(id);
      if(!old) throw Error('Kelime bulunamadı.');
      const newWord=normalizeWord({...old,...fields});
      if(!newWord) throw Error('Japonca kelime alanı gerekli.');
      if(id!==newWord.id&&next.has(newWord.id)) throw Error('Aynı yazılış, okunuş ve anlamla bir kayıt var.');
      next.delete(id);next.set(newWord.id,newWord);
      return {next,remove:id===newWord.id?[]:[id],put:[newWord],result:newWord};
    });
  }
  function remove(id) {
    return commit(next=>{next.delete(id);return {next,remove:[id]};});
  }
  // Kayıt kimliği değişmediği için toplu ekleme yeni kayıt üretmez; eski tekrar planı korunur.
  function study(ids) {
    return commit(next=>{
      const put=[];
      for(const id of ids){
        const word=next.get(id);
        if(!word||word.studying) continue;
        const updated={...word,studying:true};
        next.set(id,updated);put.push(updated);
      }
      return {next,put,result:put.length};
    });
  }
  function restore(records) {
    return commit(()=>{
      if(!Array.isArray(records)||records.length>limit) throw Error('Yedek kelime koleksiyonu geçersiz.');
      const list=records.map(normalizeWord);
      if(list.some(word=>!word)) throw Error('Yedekte geçersiz kelime var.');
      const next=new Map(list.map(word=>[word.id,word]));
      return {next,clear:true,put:next.values()};
    });
  }
  const linked=kanji=>[...(byKanji.get(kanji)||[])].map(id=>words.get(id));
  const pendingWords=()=>[...words.values()].filter(w=>w.studying&&(w.schedule.due??0)<=Date.now());
  return {words,lexemes,ready,parseDelimited,fileGroups,preprocess,guess,mapped,add,edit,remove,study,restore,linked,pendingWords};
})();
