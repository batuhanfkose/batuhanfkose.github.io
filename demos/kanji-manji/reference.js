'use strict';
const reference = KM_REFERENCE;
const extraKanji = Object.create(null);
const radicalNames = {
  '一':'bir, yatay çizgi','丨':'dikey çizgi','丶':'nokta','丿':'sola eğik çizgi','乙':'kıvrım','二':'iki','亠':'kapak','人':'insan','儿':'bacaklar',
  '入':'girmek','八':'sekiz, ayrılan çizgiler','冂':'açık çerçeve','冖':'örtü','冫':'buz','几':'küçük masa','凵':'açık kap','刀':'bıçak',
  '力':'güç','勹':'sarmak','匕':'kaşık','匚':'açık kutu','十':'on','卜':'fal','卩':'diz çöken kişi, mühür','厂':'uçurum',
  '厶':'özel, kendine ait','又':'sağ el','口':'ağız','囗':'çevre, kuşatma','土':'toprak','士':'bilgin, savaşçı','夂':'arkadan gelen adım',
  '夊':'yavaş adım','夕':'akşam','大':'büyük','女':'kadın','子':'çocuk','宀':'çatı','寸':'el, ölçü','小':'küçük',
  '尢':'eğik bacak','尸':'uzanmış beden','屮':'filiz','山':'dağ','巛':'akıntı','工':'iş, zanaat','己':'kendi','巾':'kumaş',
  '干':'direk, kurutmak','幺':'ince ip','广':'saçak','廴':'uzun adım','廾':'iki el','弋':'kazık','弓':'yay','彐':'el biçimi',
  '彡':'çizgiler, tüy','彳':'kısa adım','心':'kalp, duygu','戈':'teber','戶':'kapı','手':'el','支':'dal, destek','攴':'vurmak',
  '文':'yazı, desen','斗':'ölçü kabı','斤':'balta','方':'yön, köşe','无':'yokluk','日':'güneş, gün','曰':'demek',
  '月':'ay','木':'ağaç','欠':'açık ağız, eksiklik','止':'durmak, ayak izi','歹':'kemik, ölüm','殳':'sopa','毋':'yasak, yapma',
  '比':'karşılaştırma','毛':'kıl','氏':'soy','气':'hava, buhar','水':'su','火':'ateş','爪':'pençe','父':'baba','爻':'çapraz çizgiler',
  '爿':'yarım tahta','片':'parça','牙':'diş','牛':'sığır','犬':'köpek','玄':'koyu, esrarlı','玉':'yeşim','瓜':'kavun',
  '瓦':'kiremit','甘':'tatlı','生':'yaşam','用':'kullanım','田':'tarla','疋':'ayak, kumaş topu','疒':'hastalık',
  '癶':'iki yana açılan adım','白':'beyaz','皮':'deri','皿':'kap, tabak','目':'göz','矛':'mızrak','矢':'ok','石':'taş','示':'sunak, işaret',
  '禸':'iz','禾':'tahıl başağı','穴':'mağara','立':'ayakta durmak','竹':'bambu','米':'pirinç','糸':'iplik','缶':'çömlek','网':'ağ',
  '羊':'koyun','羽':'kanat','老':'yaşlı','而':'sakal','耒':'saban','耳':'kulak','聿':'yazı fırçası','肉':'et, beden','臣':'tebaa',
  '自':'kendi, burun','至':'varmak','臼':'havan','舌':'dil','舛':'zıt yönlü ayaklar','舟':'tekne','艮':'durmak','色':'renk',
  '艸':'ot','虍':'kaplan','虫':'böcek','血':'kan','行':'yol, yürümek','衣':'giysi','襾':'örtmek','見':'görmek','角':'boynuz',
  '言':'söz','谷':'vadi','豆':'fasulye, kap','豕':'domuz','豸':'uzun gövdeli hayvan','貝':'kabuk, para','赤':'kırmızı',
  '走':'koşmak','足':'ayak','身':'beden','車':'araç','辛':'acı, zahmet','辰':'eski takvim işareti','辵':'yürüyüş, yol',
  '邑':'yerleşim','酉':'içki kabı','釆':'ayırt etmek','里':'köy, uzaklık ölçüsü','金':'metal','長':'uzun','門':'kapı',
  '阜':'tepe','隶':'yakalamak','隹':'kısa kuyruklu kuş','雨':'yağmur','靑':'mavi, yeşil','非':'değil','面':'yüz',
  '革':'işlenmiş deri','韋':'tabaklanmış deri','韭':'yabani soğan','音':'ses','頁':'baş, sayfa','風':'rüzgâr','飛':'uçmak',
  '食':'yemek','首':'baş','香':'koku','馬':'at','骨':'kemik','高':'yüksek','髟':'uzun saç','鬥':'dövüş','鬯':'kokulu içki',
  '鬲':'üç ayaklı kap','鬼':'ruh','魚':'balık','鳥':'kuş','鹵':'tuz','鹿':'geyik','麥':'buğday','麻':'kenevir','黃':'sarı',
  '黍':'darı','黑':'siyah','黹':'nakış','黽':'kurbağa','鼎':'üç ayaklı kazan','鼓':'davul','鼠':'fare','鼻':'burun','齊':'düzenli, eşit',
  '齒':'diş','龍':'ejderha','龜':'kaplumbağa','龠':'flüt',
  '青':'mavi, yeşil','寺':'tapınak','包':'sarmak','令':'emir','曽':'önce, eskiden','正':'doğru','意':'düşünce, niyet',
  '京':'başkent','各':'her biri','半':'yarım','共':'birlikte','可':'olabilir','肖':'benzemek','同':'aynı',
  '良':'iyi','真':'gerçek','亦':'yine','要':'gerekli','成':'başarmak','昔':'eskiden','分':'ayırmak','義':'adalet',
  '台':'tabla, kaide','召':'çağırmak','兼':'birleşik, aynı anda','東':'doğu','告':'bildirmek','果':'meyve, sonuç',
  '直':'düz','原':'kaynak, ova','合':'birleşmek','岡':'tepe','名':'ad','童':'çocuk','宿':'konaklamak','莫':'geç, alacakaranlık'
};
const radicalVariants = {
  '人':['亻'],'刀':['刂','⺈'],'心':['忄','⺗'],'手':['扌'],'水':['氵','氺'],'火':['灬'],'爪':['爫'],'犬':['犭'],'示':['礻'],
  '肉':['⺼','月'],'艸':['艹','䒑'],'衣':['衤'],'网':['罒','罓'],'辵':['辶','⻌'],'邑':['阝 (sağ)'],'阜':['阝 (sol)'],
  '靑':['青'],'戶':['戸'],'麥':['麦'],'齊':['斉'],'齒':['歯'],'龜':['亀'],'龍':['竜'],'食':['飠','饣'],'言':['訁'],'攴':['攵'],'玉':['王'],
  '老':['耂'],'羊':['⺶','⺷'],'竹':['⺮'],'足':['⻊'],'金':['釒'],'黑':['黒'],'黃':['黄']
};
const supplemental = {
  '清':{tr:'berrak, temiz',level:'N2',hint:'Mavi (青) ve berrak suyu (氵) düşün.'},
  '情':{tr:'duygu, durum',level:'N3',hint:'Mavi (青) bir zarf kalbindeki (忄) duyguları taşısın.'},
  '精':{tr:'ince, arıtılmış; öz',level:'N3',hint:'Mavi (青) bir kasedeki pirinci (米) tane tane ayıkla.'},
  '青':{tr:'mavi, yeşil',hint:'Mavi gökyüzünün altındaki yeşil tarlayı düşün.'}
};
const originFamily = {
  '清':['氵','青','水 ve 青 birleşir. Shuōwén Jiězì, suyu anlam, 青 biçimini ses öğesi olarak kaydeder.'],
  '晴':['日','青','Gün ve hava durumuyla ilişkili 日, 青 ses ailesiyle birleşir. Erken biçimler için tarihsel sözlükteki 夝 kaydına bak.','夝'],
  '情':['忄','青','Shuōwén Jiězì, 心 (kalp ve duygu) ile 青 ses öğesini ayırır.'],
  '精':['米','青','Shuōwén Jiězì kaydında 米, pirinci ayıklama anlam alanını gösterir. 青 ses öğesidir.'],
  '請':['言','青','Shuōwén Jiězì, konuşma ve talep alanındaki 言 öğesini 青 ses öğesinden ayırır.']
};
const familyKeys=Object.keys(originFamily);
const radicalInfo = k=>reference.meta[k]||extraKanji[k];
const pieces = key=>radicalInfo(key)?.[6]||[];
const variantBase = new Map();
for(const [base,variants] of Object.entries(radicalVariants)) for(const variant of variants) if(!variantBase.has(variant)) variantBase.set(variant,base);
const glyphPart = (part,canonical='')=>uiLang()==='en' ? kanjiEn(part)||kanjiEn(canonical)||kanjiEn(variantBase.get(part)) :
  radicalNames[part]||radicalNames[canonical]||radicalNames[variantBase.get(part)]||'';
const refsByPart = new Map();
for(const [k,meta] of Object.entries(reference.meta)){
  const structural=new Set([meta[0],...meta[6].flatMap(a=>a.slice(0,2))].filter(Boolean));
  for(const part of structural){
    if(!refsByPart.has(part)) refsByPart.set(part,new Set());
    refsByPart.get(part).add(k);
  }
}
let referencePending;
function lookupMore() {
  return referencePending??=fetch('kanji-more.json').then(r=>{if(!r.ok) throw Error('Reference');return r.json();})
    .then(rows=>Object.assign(extraKanji,rows)).catch(()=>{referencePending=null;});
}
for(const [text,reading,meaning] of reference.words){
  const id=KM.wordId(text,reading,meaning);
  if(!KM.words.has(id)) KM.linkWord({id,text,reading,meaning,kanji:KM.han(text),sentenceIds:[],source:'jmdict'});
}
