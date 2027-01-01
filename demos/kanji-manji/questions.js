'use strict';
const contextQuestions = [
  {k:'講',kind:'usage',answer:'大学で経済学の講義を受ける。',choices:['大学で経済学の講義を受ける。','研究結果を先生の講義に提出した。','会議の議事録に講義を押した。','就職先との交渉を講義した。'],
    why:'講義, üniversitede veya benzer bir ortamda verilen derstir. Ders alan kişi için 講義を受ける doğal bir kullanımdır.',
    wrong:'Bir sonuç bir kişiye 提出 edilir, tutanağa 印鑑 basılır ve bir işverenle 交渉する denir.'},
  {k:'担',kind:'usage',answer:'新入社員の研修を担当する。',choices:['新入社員の研修を担当する。','その企画に担当して意見を伝えた。','新しい製品の利益を担当した。','来客が着くまで三十分を担当する。'],
    why:'担当する, bir işin sorumluluğunu üstlenmek demektir. 研修を担当する, eğitimden sorumlu olmak anlamına gelir.',
    wrong:'Bir projeye katılmak için 参加する, kârı güvenceye almak için 確保する, sürenin geçmesini beklemek için 待つ kullanılır.'},
  // 減 ders kartlarında yok: soru, cümlesinde 減 geçen 損 kartına bağlı; hata 減る kelimesine yazılır.
  {k:'損',focus:'減',word:['減る','へる','azalmak'],kind:'synonym',prompt:'減る',answer:'少なくなる',choices:['少なくなる','小さく分ける','細かく調べる','低く見積もる'],
    why:'減る, sayının veya miktarın kendiliğinden azalmasıdır. 少なくなる bu değişimi ifade eder.',
    wrong:'分ける bölme, 調べる araştırma, 見積もる ise tahmin etme eylemidir.'},
  {k:'預',kind:'context',prompt:'旅行中、友人に猫を＿＿ことにした。',answer:'預ける',choices:['預ける','預かる','譲る','任せられる'],
    why:'預ける, birini veya bir şeyi başkasının geçici bakımına bırakmaktır. Cümlenin öznesi kedisini arkadaşına bırakır.',
    wrong:'預かる bakım verenin eylemidir. 譲る kalıcı devir anlamına gelir. 任せられる bu özne ve nesneyle doğal değildir.'},
  {k:'損',kind:'context',prompt:'取引先が倒産し、会社は大きな＿＿を被った。',answer:'損失',choices:['損失','利益','経費','割引'],
    why:'損失を被る, zarar görmek anlamına gelen yerleşik bir ifadedir.',
    wrong:'利益 kârı, 経費 olağan harcamayı, 割引 fiyat indirimini bildirir.'},
  {k:'停',word:['停車','ていしゃ','aracın durması'],kind:'context',prompt:'車両点検のため、電車は一時＿＿した。',answer:'停車',choices:['停車','駐車','発車','乗車'],
    why:'停車する, aracın geçici olarak durmasıdır. Araç trense ve amaç araç kontrolüyse yerleşik kullanım 停車 olur.',
    wrong:'駐車 araç park etmektir. 発車 kalkışı, 乗車 ise yolcunun binmesini anlatır.'},
  {k:'蒸',kind:'synonym',prompt:'蒸す',answer:'蒸気で加熱する',choices:['蒸気で加熱する','油で揚げる','火で直接あぶる','湯の中でゆでる'],
    why:'蒸す, yiyeceği suya batırmadan su buharıyla pişirmektir.',
    wrong:'揚げる yağda, あぶる doğrudan ateşte, ゆでる sıcak suyun içinde pişirmeyi anlatır.'},
  {k:'講',kind:'context',prompt:'大学の公開＿＿で、日本の近代史について学んだ。',answer:'講義',choices:['講義','稽古','取材','調査'],
    why:'公開講義, üniversitenin halka açık akademik dersi için kullanılan ifadedir.',
    wrong:'稽古 pratik çalışmadır. 取材 bilgi toplamayı, 調査 araştırmayı anlatır.'},
  {k:'慎',kind:'context',prompt:'影響が大きいだけに、結論を出す前に＿＿な検討が必要だ。',answer:'慎重',choices:['慎重','厳重','深刻','重大'],
    why:'慎重な検討, sonuca varmadan önce dikkatli ve temkinli düşünmek demektir.',
    wrong:'厳重 daha çok gözetim ve güvenlik, 深刻 olayın ağırlığı, 重大 sonuçların önemi için kullanılır.'},
  {k:'惑',kind:'synonym',prompt:'困惑する',answer:'どうしたらよいか分からない',choices:['どうしたらよいか分からない','相手の失敗を責める','事前に対策を取る','意見をはっきり述べる'],
    why:'困惑する, beklenmedik bir durumda ne yapacağını bilememektir.',
    wrong:'Diğer ifadeler suçlamayı, hazırlık yapmayı ve düşünceyi açıkça söylemeyi anlatır.'},
  {k:'請',kind:'usage',prompt:'申請',answer:'市に営業許可を申請した。',choices:['市に営業許可を申請した。','友人に昨日の失礼を申請した。','早起きして気分を申請した。','事故が起きないように注意を申請した。'],
    why:'申請する resmî bir izin veya belge için yetkili kuruma başvurmaktır. 営業許可を申請する buna örnektir.',
    wrong:'Özür için 謝罪, duygudurumdan söz etmek için 気分, dikkatli davranmak için 注意 kullanılır.'},
  {k:'統',kind:'synonym',prompt:'統合する',answer:'いくつかを一つにまとめる',choices:['いくつかを一つにまとめる','一つを別々に切り離す','時間をかけて順番に選ぶ','強い圧力をかけて止める'],
    why:'統合する, birden çok öğeyi tek bir bütün hâline getirmektir.',
    wrong:'Diğer seçenekler ayrı tutma, sırayla seçme ve durdurma işlemlerini anlatır.'},
  {k:'潮',kind:'usage',prompt:'潮が引く',answer:'潮が引いたので、砂浜を歩いた。',choices:['潮が引いたので、砂浜を歩いた。','海が荒れて、潮が引かれた。','潮が引くため、港は水没した。','砂浜の上で、手で潮を引いた。'],
    why:'潮が引く, deniz seviyesinin gelgit nedeniyle düşmesidir. Yürünebilir kumluk alan bu süreçte ortaya çıkar.',
    wrong:'潮が引く kendiliğinden gerçekleşir ve deniz seviyesinin yükselmesini anlatmaz.'},
  {k:'審',kind:'context',prompt:'提出された書類は委員会の＿＿を経て承認された。',answer:'審査',choices:['審査','観察','監視','検索'],
    why:'審査, belge veya başvuruyu ölçütlere göre inceleyip bir karar vermektir.',
    wrong:'観察 gözlem, 監視 gözetim, 検索 arama işlemidir.'},
  {k:'膜',kind:'context',prompt:'空気が乾燥すると、鼻の＿＿が刺激を受けやすい。',answer:'粘膜',choices:['粘膜','表面張力','皮下脂肪','骨格'],
    why:'粘膜, burun içi gibi yerlerin iç yüzeyini döşeyen dokudur ve kurulukla tahriş olabilir.',
    wrong:'表面張力 sıvı yüzeyine, 皮下脂肪 deri altına, 骨格 iskelete ilişkindir.'},
  {k:'緩',kind:'synonym',prompt:'規制を緩和する',answer:'規制をゆるめる',choices:['規制をゆるめる','規制を厳しくする','規制の理由を隠す','規制を守ったか調べる'],
    why:'緩和, bir kuralın etkisini gevşetmek veya yükü hafifletmek demektir.',
    wrong:'厳しくする sıkılaştırmaktır. Gerekçeyi gizlemek ve denetlemek, kuralı gevşetmez.'}
];
// Cevabı ders kelimesinden farklı olan sorular kendi kelime kaydını taşır.
for(const row of contextQuestions){
  if(!row.word) continue;
  const [text,reading,meaning]=row.word;
  row.wordId=KM.wordId(text,reading,meaning);
  if(!KM.words.has(row.wordId)) KM.linkWord({id:row.wordId,text,reading,meaning,kanji:KM.han(text),sentenceIds:[]});
}
const contextualKinds=['context','usage','synonym'];
const radicalKinds=['radical','component','compose'];
const skillLabels={recognition:'Kanji tanıma',reading:'Okunuş',meaning:'Kanji anlamı',word:'Kelime bilgisi',context:'Bağlam'};
const candidatesForMode = (level,mode) => contextualKinds.includes(mode) ?
  contextQuestions.filter(q=>q.kind===mode&&KM.kanji.get(q.k)?.level===level) : [];
const familyScore = (a,b)=> {
  const sameParts=pieces(a.k).filter(([p])=>pieces(b.k).some(([q])=>p===q)).length;
  return sameParts*5+(a.lesson===b.lesson?4:0)+(radicalInfo(a.k)?.[1]===radicalInfo(b.k)?.[1]?2:0);
};
const lexicalShape = word=>{
  if(/^[\p{Script=Han}\p{Script=Katakana}]+$/u.test(word)) return 'noun';
  if(/い$/.test(word)) return 'i';
  if(/[うくすつぬぶむるぐ]$/.test(word)) return 'verb';
  return 'other';
};
function sharesMeaning(a,b) {
  const senses=text=>String(text??'').split(/[,;]/)
    .map(part=>part.trim().toLocaleLowerCase(loc()).replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim())
    .filter(Boolean).map(part=>' '+part+' ');
  const other=senses(b);
  return senses(a).some(x=>other.some(y=>x.includes(y)||y.includes(x)));
}
const sameRadical = (a,b) => {
  const root=x=>variantBase.get(x)||x;
  return a===b||variantBase.get(a)===b||variantBase.get(b)===a||root(a)===root(b);
};
function radicalQuestion(e,type,others) {
  const own=pieces(e.k);
  const klass=radicalInfo(e.k)?.[0];
  const position={left:'solda',right:'sağda',top:'üstte',bottom:'altta'};
  const out={e,type,jp:true,hasAudio:false,subtitle:''};
  if(type==='compose'){
    const visible=own.slice(0,3).map(([p])=>p);
    const equivalent=x=>pieces(x.k).slice(0,3).map(([p])=>p).join('')===visible.join('');
    out.correct=e.k;
    out.title=t('Bu düzen hangi kanjiyi oluşturur?');
    out.prompt=own.slice(0,3).map(([p,,,pos])=>esc(p)+(position[pos]?' <small class="muted">'+t(position[pos])+'</small>':'')).join(' ＋ ');
    out.options=[e.k,...others.filter(x=>!equivalent(x)).map(x=>x.k)];
    out.why=t('KanjiVG görsel ayrımı {parts} biçiminde gösterir.',{parts:visible.join(' + ')});
  } else {
    const isRadical=type==='radical';
    const pick=own.find(([p])=>p!==klass)||own[0];
    out.correct=isRadical?klass:pick[0];
    out.title=t(isRadical?'Klasik sözlük radikali hangisi?':'Kanjide hangi görsel bileşen var?');
    out.prompt=e.k;
    const ownGlyphs=new Set(own.flatMap(p=>p.slice(0,2)).filter(Boolean));
    const alternatives=isRadical?[...ownGlyphs,...others.map(x=>radicalInfo(x.k)?.[0])]:others.flatMap(x=>pieces(x.k).map(p=>p[0])).filter(p=>!ownGlyphs.has(p));
    const variants=new Set(isRadical?own.filter(p=>p[1]&&sameRadical(p[1],klass)).flatMap(p=>p.slice(0,2)):[]);
    out.options=[out.correct,...(isRadical?alternatives.filter(x=>x&&!variants.has(x)&&!sameRadical(x,klass)):alternatives)];
    out.why=isRadical?t('KANJIDIC2 sınıflandırmasında klasik radikal {radical} (#{n}).',{radical:klass,n:radicalInfo(e.k)[1]}):
      t('KanjiVG bu kanjinin görsel yapısında {part} bileşenini işaretler.',{part:out.correct});
  }
  out.options=shuffled([...new Set(out.options.filter(Boolean))].slice(0,4));
  return out;
}
function questionSkill(q) {
  const type=q.type, wordId=q.wordId??q.e.wordId;
  if (['reading-test','reading','listen','writing-test'].includes(type)) return ['reading',wordId];
  if (['usage','context','cloze'].includes(type)) return ['context',wordId];
  if (['word','synonym'].includes(type)) return ['word',wordId];
  if(type==='meaning') return ['meaning',q.e.k];
  return ['recognition',q.e.k];
}
function trackQuestion(q,right) {
  const [skill,id]=questionSkill(q);
  const key=JSON.stringify([skill,id]);
  // Eskiden ders kelimesine yazılmış aynı soru kaydı sonsuza dek beklemesin.
  if(q.wordId){
    const old=JSON.stringify([skill,q.e.wordId]);
    if(state.skills[old]?.type===q.type) delete state.skills[old];
  }
  const card=state.skills[key]??={k:q.e.k,type:q.type,attempts:0,correct:0};
  card.attempts++;
  if(right){
    card.correct++;
    Object.assign(card,interval(card,2),{missed:false});
  } else {
    card.missed=true;
    card.type=q.type;
    card.due=Date.now()+(card.lastWrong&&Date.now()-card.lastWrong<10*60000?10*60000:0);
    card.lastWrong=Date.now();
    if(id===q.e.k) scheduleMiss(q.e);
    else {
      // "Hatalarım" sayacı kelime sorusu yanlışlarını da izler; errors=0 temizlenmiş demektir.
      const own=state.cards[q.e.k];
      if(own?.errors!==undefined&&!q.focus) own.errors++;
      const word=state.wordCards[id]??={};
      word.studying=true;
      word.due=card.due;
      word.errors=(word.errors??0)+1;
    }
  }
}
// Seçili dilde anlamı olmayan anlam/kelime sorusu okunuşa döner ve kaydı hiç kapanmaz.
// Böyle kayıtlar kuyruğa ve sayaca girmez; silinmez, anlamı olan dilde geri gelir.
const askableSkill = ({k,type}) => ['meaning','kanji','similar'].includes(type) ? Boolean(meaning(byKanji[k])) :
  ['word','cloze'].includes(type) ? Boolean(wordMeaning(byKanji[k])) : true;
const pendingSkills = () => Object.values(state.skills).filter(c=>c.missed&&c.due<=Date.now()&&askableSkill(c));