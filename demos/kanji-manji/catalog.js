'use strict';
// Arayüz dili. app.js henüz yüklenmediyse Türkçe; anahtar Türkçe metnin kendisidir.
globalThis.uiLang = () => { try { return state.lang==='en'?'en':'tr'; } catch { return 'tr'; } };
globalThis.loc = () => uiLang()==='en'?'en-GB':'tr-TR';
globalThis.t = (text,params) => {
  const out = uiLang()==='en' ? globalThis.KM_UI_EN?.[text] ?? text : text;
  return params ? out.replace(/\{(\w+)\}/g,(match,name)=>params[name] ?? match) : out;
};
// İngilizce anlamlar ayrı katmandır: kelime kimlikleri Türkçe anlamla kurulmaya devam eder.
globalThis.kanjiEn = k => globalThis.KM_EN?.kanji?.[k] || '';
globalThis.wordEn = (text,reading) => globalThis.KM_EN?.words?.[text+'|'+KM.kana(reading)] || '';
// İçe aktarılan kelime (schedule alanı olan) kendi anlamını gösterir.
globalThis.wordGloss = word => uiLang()==='en'&&!word.schedule ? wordEn(word.text,word.reading) : word.meaning;
globalThis.noMeaning = () => t(uiLang()==='en'?'İngilizce anlam yok':'Türkçe anlam yok');
globalThis.englishNote = (tr,en) => uiLang()==='tr'&&!tr&&en ?
  '<p class="muted small">İngilizce (KANJIDIC2/JMdict): <span lang="en">'+esc(en)+'</span></p>' : '';
globalThis.KM =(() => {
  const kanji = new Map(), words = new Map(), sentences = new Map(), wordsByText = new Map(), lexemes = new Map(), byCharacter = new Map();
  const han = text => [...new Set(text.match(/\p{Script=Han}/gu) || [])];
  const kana = text => text.normalize('NFKC').replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-96)).trim();
  const normalized = text => text.normalize('NFC').trim().replace(/\s+/g,' ');
  const lexemeId = (text,reading)=>JSON.stringify([normalized(text),kana(reading)]);
  const wordId = (text, reading, meaning) => JSON.stringify([normalized(text),kana(reading),normalized(meaning).toLocaleLowerCase('tr-TR')]);
  const linkWord = word => {
    if(!words.has(word.id)){
      if(!wordsByText.has(word.text)) wordsByText.set(word.text,[]);
      wordsByText.get(word.text).push(word);
    }
    word.lexemeId=lexemeId(word.text,word.reading);
    if(!lexemes.has(word.lexemeId)) lexemes.set(word.lexemeId,{id:word.lexemeId,text:word.text,reading:word.reading,senseIds:new Set()});
    lexemes.get(word.lexemeId).senseIds.add(word.id);
    words.set(word.id,word);
    for (const char of word.kanji) {
      if (!byCharacter.has(char)) byCharacter.set(char,new Set());
      byCharacter.get(char).add(word.id);
    }
  };
  const linked = char => [...(byCharacter.get(char) || [])].map(id=>words.get(id));
  const lessons = LESSON_TOPICS.slice(0,12).map(([tr,icon],id)=>({tr,icon,id,cards:[]}));
  const entries = KANJI_ROWS.trim().split(/\n+/).map((line,index)=>{
    const [k,reading,tr,word,wordKana,wordTr,sentence,sentenceKana,sentenceTr,parts,hintTr,target,targetKana] = line.split('|');
    const lesson = Math.floor(index/8), level = index<96?'N3':index<176?'N2':'N1';
    const id = wordId(word,wordKana,wordTr);
    const sid = JSON.stringify([sentence,sentenceKana,sentenceTr]);
    const wordRecord = words.get(id) || {id,text:word,reading:wordKana,meaning:wordTr,kanji:han(word),sentenceIds:[]};
    if (!wordRecord.sentenceIds.includes(sid)) wordRecord.sentenceIds.push(sid);
    linkWord(wordRecord);
    if (!sentences.has(sid)) sentences.set(sid,{id:sid,text:sentence,reading:sentenceKana,meaning:sentenceTr,kanji:han(sentence),targets:[]});
    sentences.get(sid).targets.push({wordId:id,text:target,reading:targetKana});
    // Views retain the existing lesson and quiz interface while sharing word and sentence records.
    const entry = {k,reading,tr,parts,hintTr,level,lesson,wordId:id,sentenceId:sid,
      get word(){return words.get(id).text;},get kana(){return words.get(id).reading;},get wordTr(){return words.get(id).meaning;},
      get sentence(){return sentences.get(sid).text;},get sentenceKana(){return sentences.get(sid).reading;},get sentenceTr(){return sentences.get(sid).meaning;},
      target,targetKana
    };
    if (kanji.has(k)) throw Error('Tekrarlanan kanji: '+k);
    kanji.set(k,entry);
    lessons[lesson].cards.push(entry);
    return entry;
  });
  return {kanji,words,wordsByText,lexemes,lexemeId,sentences,linked,entries,lessons,han,kana,normalized,wordId,linkWord};
})();
