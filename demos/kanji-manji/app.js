'use strict';
const $ = (query, root = document) => root.querySelector(query);
const app = $('#app');
const overlay = $('#overlay');
const effects = $('#effects');
const key = 'kanji-manji-v2';
const previousKey = 'kanji-michi-v1';
const {entries,lessons} = KM;
const byKanji = Object.fromEntries(KM.kanji);
const courseLevels = ['N3','N2','N1'].filter(level=>entries.some(e=>e.level===level));
const parts = [...refsByPart.keys()].sort((a,b)=>a.localeCompare(b,'ja'));
const paths = {
  home:'m3 10 9-7 9 7v10h-6v-6H9v6H3z',gate:'M3 6c6 1 12 1 18 0M5 9h14M7 9v12m10-12v12M4 13h16m-8-4v4',
  bolt:'m13 2-9 12h7l-1 8 10-12h-7z',person:'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  search:'M15 15l5 5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',moon:'M20 15A9 9 0 0 1 9 4 9 9 0 1 0 20 15Z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  flame:'M12 2c3 4 2 6 3 8l2-2c2 3 3 5 3 7a8 7 0 0 1-16 0c0-3 2-6 5-9 0 3 1 4 2 4 2-3 1-6 1-8Z',
  repeat:'M19 4v5h-5M5 20v-5h5M4 10a8 8 0 0 1 14-4l1 3M20 14a8 8 0 0 1-14 4l-1-3',
  arrow:'M4 12h15m-6-6 6 6-6 6',chevron:'m9 5 7 7-7 7',close:'m6 6 12 12M18 6 6 18',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0m-5 0h.01',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12H3V7a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 10h18m-13 4h.01m4 0h.01m4 0h.01',
  spark:'m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',book:'M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2v15',
  check:'m4 12 5 5L20 6',lock:'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4m-4 4v3',heart:'M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13Z',
  coin:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-12-4 3 4 3-4m-3 4v5m-3-4h6m-6 2h6',cup:'M4 8h13v6a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6zm13 1h2a3 3 0 0 1 0 6h-2M8 2v3m5-3v3',
  case:'M3 7h18v13H3zM8 7V4h8v3M3 12h18m-9 0v3',leaf:'M20 3C6 3 2 10 6 17S22 17 20 3ZM4 21l11-11',
  shield:'M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5Zm-4 9 3 3 5-5',
  shirt:'m8 4-5 3 2 6 3-1v9h8v-9l3 1 2-6-5-3c0 5-8 5-8 0Z',sound:'M3 9h4l5-4v14l-5-4H3zm13 0q3 3 0 6m2-9q6 6 0 12',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-9-5v5l3 2',pencil:'m3 21 2-6L17 3l4 4L9 19zm11-15 4 4',
  award:'m12 2 3 2 4 1 1 4 2 3-2 3-1 4-4 1-3 2-3-2-4-1-1-4-2-3 2-3 1-4 4-1zm-3 10 2 2 4-4',
  game:'M7 8h10c3 0 5 5 5 8 0 3-2 4-4 2l-2-2H8l-2 2c-2 2-4 1-4-2 0-3 2-8 5-8Zm0 3v4m-2-2h4m7-1h.01m3 2h.01',
  grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const newLimits = [0,5,10,20,30,50,100];
const fresh = () => ({version:2, lang:'tr',curriculum:2, unlocked:[], intro:false, name:'', level:'N3', goal:50, newLimit:20, theme:'auto', voice:true, sound:true, confetti:true,
  cards:{}, skills:{}, wordCards:{}, furigana:true, lessons:{}, days:{}, xp:0, attempts:0, correct:0, exams:0, passed:0, games:0, record:0, writes:0, matched:0, duels:0});
const numeric = x => Number.isFinite(x) && x >= 0;
const record = x => x && typeof x === 'object' && !Array.isArray(x);
function normalize(input) {
  if (!record(input) || ![1,2].includes(input.version)) throw Error('version');
  const result = fresh();
  for (const name of ['intro','voice','sound','confetti','furigana']) if (typeof input[name] === 'boolean') result[name] = input[name];
  for (const name of ['xp','attempts','correct','exams','passed','games','record','writes','matched','duels']) if (numeric(input[name])) result[name] = Math.min(100000000, Math.floor(input[name]));
  // Eski 'es' seçimi İngilizceye taşınır.
  result.lang = ['en','es'].includes(input.lang) ? 'en' : 'tr';
  if (typeof input.name === 'string') result.name = input.name.trim().slice(0, 32);
  // N3 yalnız yeni profilin varsayılanıdır; seviyesi yazılmamış eski kayıtlar N2'de kalır.
  result.level = courseLevels.includes(input.level) ? input.level : 'N3';
  if ([30,50,100].includes(input.goal)) result.goal = input.goal;
  if (newLimits.includes(input.newLimit)) result.newLimit = input.newLimit;
  if (['auto','light','dark'].includes(input.theme)) result.theme = input.theme;
  for (const [k, val] of Object.entries(record(input.cards) ? input.cards : {})) {
    if (!(Object.hasOwn(byKanji,k)||sourceCourseKeys.has(k)) || !record(val)) continue;
    const card = {};
    for (const field of ['due','interval','ease','reps','errors']) if (numeric(val[field])) card[field] = val[field];
    card.learned = val.learned === true;
    card.missed = val.missed === true;
    card.known = val.known === true;
    result.cards[k] = card;
  }
  for (const [id,val] of Object.entries(record(input.wordCards)?input.wordCards:{})) {
    if (!KM.words.has(id)||!record(val)) continue;
    result.wordCards[id]=Object.fromEntries(['due','interval','ease','reps','errors'].filter(field=>numeric(val[field])).map(field=>[field,val[field]]));
    result.wordCards[id].studying=val.studying===true;
  }
  for (const [id,val] of Object.entries(record(input.skills)?input.skills:{})) {
    if(!record(val)||!KM.kanji.has(val.k)||typeof val.type!=='string') continue;
    try{
      const [skill,target]=JSON.parse(id);
      if(!Object.hasOwn(skillLabels,skill)||!(KM.kanji.has(target)||KM.words.has(target))) continue;
      const clean=Object.fromEntries(['attempts','correct','due','ease','interval','reps','lastWrong'].filter(field=>numeric(val[field])).map(field=>[field,val[field]]));
      result.skills[id]={attempts:0,correct:0,due:0,...clean,k:val.k,type:val.type,missed:val.missed===true};
    }catch{}
  }
  for (const {id,cards} of lessons) {
    if (input.lessons?.[id] === true && (input.curriculum===2 || cards.every(c=>result.cards[c.k]?.learned))) result.lessons[id] = true;
  }
  if (Array.isArray(input.unlocked)) result.unlocked = [...new Set(input.unlocked.filter(id=>Number.isInteger(id)&&id>=0&&id<17))];
  for (const [date,val] of Object.entries(record(input.days) ? input.days : {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !record(val)) continue;
    result.days[date] = Object.fromEntries(['xp','review','lessons','correct','newWords'].filter(k => numeric(val[k])).map(k => [k, val[k]]));
  }
  return result;
}
const corruptKey = 'kanji-manji-v2-bozuk'; // gitleaks:allow (localStorage anahtar adı, sır değil)
let state = fresh();
let lastRaw = null;
let storageFailed = false;
let saveBlocked = false;
let restoring = false;
function keepCorrupt(raw) {
  try {
    const kept = localStorage.getItem(corruptKey);
    // Dolu yedek ezilmez; farklı bir bozuk kayıt ayrı anahtarda saklanır.
    if (kept !== raw) localStorage.setItem(kept === null ? corruptKey : corruptKey + '-' + Date.now(), raw);
    return true;
  } catch { return false; }
}
try {
  const saved = localStorage.getItem(key);
  lastRaw = saved;
  const previous = saved ? null : localStorage.getItem(previousKey);
  if (saved) {
    try { state = normalize(JSON.parse(saved)); }
    catch {
      saveBlocked = !keepCorrupt(saved);
      toast(t(saveBlocked ? 'Kayıt okunamadı ve yedeklenemedi. Bu oturumda ilerleme kaydedilmeyecek.' : 'Kayıt okunamadı. Boş profil açıldı.'));
    }
  } else if (previous) {
    state = normalize(JSON.parse(previous));
    const raw = JSON.stringify(state);
    localStorage.setItem(key, raw);
    lastRaw = raw;
  }
} catch {}
function warnStorage() {
  if (!storageFailed) { storageFailed = true; toast(t('İlerleme bu cihazda kaydedilemedi.')); }
}
function save() {
  if (saveBlocked) { warnStorage(); return; }
  try {
    const raw = JSON.stringify(state);
    localStorage.setItem(key, raw);
    lastRaw = raw;
  } catch { warnStorage(); }
}
function syncFromStorage() {
  if (storageFailed || restoring) return;
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw === lastRaw) return;
    state = normalize(JSON.parse(raw));
    lastRaw = raw;
  } catch { return; }
  if (!session && !dict && !panel()) render();
}
const english = () => state.lang==='en';
const meaning = e => english() ? kanjiEn(e.k) : e.tr;
const displayReading = e => e.word[0]===e.k && /^\p{Script=Hiragana}+$/u.test(e.word.slice(1)) ? e.kana : e.reading;
const wordMeaning = e => english() ? wordEn(e.word,e.kana) : e.wordTr;
// Ders cümlesi ve hafıza ipucunun lisanslı İngilizce kaynağı yok: boş kalır ve işaretlenir.
const sentenceMeaning = e => english() ? '' : e.sentenceTr;
const hint = e => english() ? '' : e.hintTr;
const shownMeaning = e => meaning(e)||noMeaning();
const shownWordMeaning = e => wordMeaning(e)||noMeaning();
const shownHint = e => hint(e)||t('İngilizce hafıza ipucu yok');
const navLabels = () => [['home','Ana sayfa','home'],['path','Dersler','gate'],['practice','Pratik','bolt'],['profile','Profil','person']]
  .map(([id,label,glyph])=>[id,t(label),glyph]);
const modes = () => Object.fromEntries(Object.entries({
  context:['Bağlama uygun kelime','Yakın seçenekler arasından doğru kullanımı seç','book'],
  usage:['Doğru kelime kullanımı','Kelimenin doğal biçimde kullanıldığı cümleyi seç','pencil'],
  synonym:['Yakın anlam','Aynı anlamı taşıyan ifadeyi seç','repeat'],
  radical:['Radikal tanıma','Geleneksel sözlük radikalini bul','grid'],
  component:['Bileşeni seç','Kanji içinde görünen parçayı bul','grid'],
  compose:['Parçalardan kanji','Görsel parçaların oluşturduğu kanjiyi seç','grid'],
  skills:['Hata tekrarı','Becerilere göre bekleyen sorular','target'],
  exam:['JLPT deneme sınavı','20 soru · Okuma, yazım ve bağlam','book'],
  cloze:['Cümle boşluk doldurma','Kelimeyi bağlamından bul','pencil'],
  listen:['Dinleme','Japonca sesi dinle','sound'],
  mixed:['Karışık quiz','Anlam, okunuş ve yazılış','spark'],
  typed:['Yazarak hatırlama','Okunuşu kana, anlamı Türkçe yaz','pencil'],
  speed:['60 saniye hız oyunu','Rekor · {n}','clock'],
  match:['Kanji–anlam eşleştirme','45 saniyede 6 çift','grid'],
  duel:['İki kişilik düello','Tek telefonda sırayla oynayın','game'],
  similar:['Benzer kanjiler','Ortak parçaları ayırt et','search'],
  errors:['Hatalarım','Yanlış cevaplarını çalış','target'],
  write:['Parmakla yazma','Rehber kanjiyi izle','pencil']
}).map(([id,[label,description,glyph]])=>[id,[t(label),t(description,{n:state.record}),glyph]]));
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const dayKey = (date = new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const dayOffset = (offset, base = new Date()) => { const date = new Date(base); date.setDate(date.getDate() + offset); return date; };
const daily = () => state.days[dayKey()] ?? {};
const countDays = () => Object.values(state.days).filter(d => d.xp > 0).length;
const learned = () => [...entries,...sourceCourse].filter(e => state.cards[e.k]?.learned);
const chapter = () => lessons.filter(l => l.cards[0].level === state.level);
const lessonComplete = l => Boolean(state.lessons[l.id]) || l.cards.every(e=>state.cards[e.k]?.known);
const nextLesson = () => chapter().find(l => !lessonComplete(l));
const rank = () => 1 + Math.floor(state.xp/150);
// En gecikmiş kart önce gelir.
const due = () => entries.filter(e => {const c = state.cards[e.k]; return c && (c.missed || (c.learned && (c.due ?? 0) <= Date.now()));})
  .sort((a,b)=>(state.cards[a.k].due??0)-(state.cards[b.k].due??0));
const interval = (c, rating) => {
  const old = c.interval ?? 0;
  const ease = c.ease ?? 2.5;
  if (rating === 0) return {interval:0, ease:Math.max(1.3,ease-.2), reps:0, due:Date.now()+10*60000};
  const days = rating === 1 ? Math.max(1,Math.round(old*1.2)) :
    rating === 2 ? (old <= 1 ? (c.reps > 0 ? 3 : 1) : Math.round(old*ease)) : Math.max(4,Math.round(old*(ease+.35)));
  return {interval:days, ease:rating === 1 ? Math.max(1.3,ease-.15) : rating === 3 ? Math.min(3.1,ease+.1) : ease,
    reps:(c.reps ?? 0)+1, due:+dayOffset(days)};
};
function streak() {
  let offset = daily().xp ? 0 : -1;
  let length = 0;
  while (state.days[dayKey(dayOffset(offset))]?.xp > 0) { length++; offset--; }
  return length;
}
const badgeCriteria = () => [
  ['İlk adım',Object.keys(state.lessons).length >= 1], ['Üç ders',Object.keys(state.lessons).length >= 3],
  ['N3 yolu',lessons.slice(0,12).every(l=>state.lessons[l.id])],['N2 yolu',lessons.length>12&&lessons.slice(12,22).every(l=>state.lessons[l.id])],
  ['İlk tekrar',Object.values(state.days).some(d=>d.review>0)],['10 kanji',learned().length>=10],
  ['50 kanji',learned().length>=50],['100 kanji',learned().length>=100],
  ['3 gün',streak()>=3],['7 gün',streak()>=7],['20 doğru',state.correct>=20],
  ['100 doğru',state.correct>=100],['Sınavı geç',state.passed>=1],
  ['Hız ustası',state.record>=10],['Çiftleri bul',state.matched>=1],
  ['İlk düello',state.duels>=1],['İlk fırça',state.writes>=1]
];
const badges = () => badgeCriteria().map(([label,active], i)=>[label,active||state.unlocked.includes(i)]);
function updateBadges() {
  badgeCriteria().forEach(([label,active], i) => {
    if (active && !state.unlocked.includes(i)) {
      state.unlocked.push(i);
      toast(t('Yeni rozet · {label}',{label:t(label)}));
    }
  });
}
function gain(amount, counter) {
  const before = rank();
  const d = state.days[dayKey()] ??= {};
  if (counter) d[counter] = (d[counter] ?? 0) + 1;
  d.xp = (d.xp ?? 0)+amount;
  state.xp += amount;
  if (rank()>before) toast(t('Seviye atladın · {n}',{n:rank()}));
  updateBadges();
  save();
}
function toast(message) {
  const item = document.createElement('div');
  item.className = 'toast';
  item.textContent = message;
  effects.replaceChildren(...[...effects.children].filter(x=>!x.classList.contains('toast')),item);
  setTimeout(()=>item.remove(),2800);
}
const act = (name, value = '') => 'data-act="'+name+'" data-value="'+esc(value)+'"';
const btn = (label, name, value = '', style = 'primary', glyph = '') => '<button type="button" class="btn '+style+'" '+act(name,value)+'>'+(glyph ? icon(glyph) : '')+label+'</button>';
const iconBtn = (label, name, glyph, value = '') => '<button type="button" class="icon-btn" aria-label="'+esc(label)+'" '+act(name,value)+'>'+icon(glyph)+'</button>';
const progress = pct => '<div class="progress" role="progressbar" aria-valuenow="'+Math.min(100,Math.max(0,Math.round(pct)))+'" aria-label="'+t('İlerleme')+'"><i style="width:'+Math.min(100,Math.max(0,pct))+'%"></i></div>';
const section = (label,glyph) => '<h2 class="section-title">'+icon(glyph)+label+'</h2>';
const maru = (mood = '') => '<img class="maru-small '+mood+'" src="maru.svg'+(mood==='wave'?'#arm':mood==='sad'?'#sad':'')+'" alt="Maru">';
const brand = '<div class="brand"><span class="brand-mark jp" lang="ja">字</span><div><strong>Kanji Manji</strong><small class="jp" lang="ja">漢字</small></div></div>';
let tab = 'home';
let wizard = 0;
let session = null;
let dict = null;
let timer = null;
let previousFocus = null;
let composing = false;
function nav(mobile) {
  return '<nav class="'+(mobile?'mobile-nav':'nav')+'" aria-label="'+t('Ana menü')+'">'+navLabels().map(([id,label,glyph]) =>
    '<button type="button" '+act('nav',id)+' class="'+(id===tab?'active':'')+'" '+(id===tab?'aria-current="page"':'')+'>'+icon(glyph)+label+'</button>').join('')+'</nav>';
}
function rememberOpen(container) {
  container.querySelectorAll('details[data-fold]').forEach(el=>{
    if(el.open) expanded.add(el.dataset.fold);else expanded.delete(el.dataset.fold);
  });
}
function render() {
  rememberOpen(app);
  const dark = state.theme === 'auto' ? systemTheme.matches : state.theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark':'light';
  document.documentElement.lang = state.lang;
  const label = navLabels().find(x=>x[0]===tab)[1];
  app.innerHTML = '<div class="shell"><aside class="rail">'+brand+nav(false)+'<div class="rail-foot">'+icon('gate')+' JLPT N3 / N2 / N1</div></aside>'+
    '<main class="main"><header class="top">'+brand+'<span class="head-label">'+label+'</span><div class="top-tools">'+
    '<span class="top-pill level">'+state.level+'</span>'+
    iconBtn(t('Temayı değiştir'),'theme',dark?'sun':'moon')+
    iconBtn(t('Sözlük'),'dictionary','search')+'</div></header>'+
    ({home,path,practice,profile}[tab])()+'</main></div>'+nav(true);
  renderOverlay();
}
const expanded = new Set();
function fold(id,label,body,glyph='') {
  return '<details class="card disclosure" data-fold="'+id+'" '+(expanded.has(id)?'open':'')+'><summary>'+
    (glyph?icon(glyph):'')+'<span>'+label+'</span>'+icon('chevron')+'</summary><div class="stack disclosure-body">'+body+'</div></details>';
}
function actionRow(label,description,glyph,action,value='') {
  return '<button type="button" class="tile card simple-row" '+act(action,value)+'><span class="tile-icon">'+icon(glyph)+'</span><span><strong>'+label+
    '</strong><small>'+description+'</small></span>'+icon('chevron')+'</button>';
}
const reviewCount = () => due().length+sourceDue().length;
const errorCount = k => state.cards[k]?.errors ??
  Object.entries(state.skills).filter(([id,card])=>card.k===k&&(KM.words.get(JSON.parse(id)[1])?.kanji.includes(k)??true)).map(([,card])=>card).reduce((n,card)=>n+Math.max(0,card.attempts-card.correct),0);
function home() {
  const lesson=nextLesson();
  const amount=daily().xp??0;
  const start=-((new Date().getDay()+6)%7);
  const days=Array.from({length:7},(_,i)=>dayOffset(start+i));
  const tasks=[['1 ders tamamla',daily().lessons,1],['5 kanji tekrar et',daily().review,5],['10 doğru cevap ver',daily().correct,10],['Günlük XP hedefine ulaş',amount,state.goal]]
    .map(([label,...rest])=>[t(label),...rest]);
  const pool=chapter().flatMap(item=>item.cards);
  const i=Math.floor(Date.parse(dayKey())/86400000);
  const e=pool[i%pool.length];
  const kanjiCount=reviewCount();
  const wordCount=wordQueue('builtin').queue.length;
  const count=kanjiCount+wordCount;
  return '<div class="page simple-home"><section class="card today-card"><div class="today-heading"><div><p class="muted small">JLPT '+state.level+'</p><h1>'+
    (state.name?t('Merhaba, {name}',{name:esc(state.name)}):t('Bugün'))+'</h1></div>'+maru()+'</div>'+
    '<div class="today-actions">'+(lesson?
      btn(t('Derse başla'),'next-lesson','','primary','book')+ '<p class="muted small">'+esc(t(lesson.tr))+'</p>':
      btn(t('Dersleri gör'),'nav','path','primary','book'))+
    btn(count?t('Tekrar et · {n}',{n:count}):t('Tekrar et'),!kanjiCount&&wordCount?'word-review':'review',!kanjiCount&&wordCount?'builtin':'','soft','repeat')+'</div></section>'+
    '<section class="card daily-progress"><div class="between"><strong>'+t('Bugünkü hedef')+'</strong><span class="muted">'+amount+' / '+state.goal+' XP</span></div>'+
    progress(amount/state.goal*100)+'<small class="muted">'+icon('flame')+t('{n} günlük seri',{n:streak()})+'</small></section>'+
    '<section class="card daily-card"><div class="daily-kanji" lang="ja">'+e.k+'</div><div class="daily-copy"><div class="kicker">'+t('Günün kanjisi')+'</div><h2>'+
    esc(shownMeaning(e))+'</h2><span class="jp muted" lang="ja">'+esc(displayReading(e))+'</span></div>'+iconBtn(t('Kanjiyi incele'),'kanji','arrow',e.k)+'</section>'+
    fold('today-details',t('Günlük görevler ve takvim'),
      '<div class="week">'+days.map(d=>{
        const date=dayKey(d),done=state.days[date]?.xp>0;
        return '<div class="day '+(date===dayKey()?'today ':'')+(done?'done':'')+'">'+new Intl.DateTimeFormat(loc(),{weekday:'short'}).format(d)+
          '<b>'+(done?'✓':d.getDate())+'</b></div>';
      }).join('')+'</div><div class="tasks">'+tasks.map(([label,current=0,total])=>
        '<div><div class="between small"><strong>'+label+'</strong><span class="muted">'+Math.min(current,total)+' / '+total+'</span></div>'+progress(current/total*100)+'</div>').join('')+'</div>','calendar')+
    '</div>';
}
function path() {
  const rows=chapter();
  const complete=rows.filter(lessonComplete).length;
  const next=nextLesson();
  const sourceCount=sourceCourse.filter(e=>e.level===state.level).length;
  return '<div class="page"><h1>'+t('Dersler')+'</h1><section class="card course-overview"><div class="between"><div class="tabs" aria-label="'+t('JLPT seviyesi')+'">'+
    courseLevels.map(level=>'<button '+act('level',level)+' aria-pressed="'+(state.level===level)+'">'+level+'</button>').join('')+
    '</div><small class="muted">'+t('{done} / {total} tamamlandı',{done:complete,total:rows.length})+'</small></div>'+progress(complete/rows.length*100)+'</section>'+
    (next?'<section class="card next-lesson"><div><small class="muted">'+t('Sıradaki ders')+'</small><h2>'+esc(t(next.tr))+'</h2></div>'+btn(t('Başla'),'next-lesson','','primary','arrow')+'</section>':'')+
    fold('path-tools',t('Kaynak kartları ve bildiğim kanjiler'),
      (sourceCount?actionRow(t('Kaynak kartlarını çalış'),t('{n} ek {level} kanjisi',{n:sourceCount,level:state.level}),'book','open-source',state.level):'')+
      actionRow(t('Bildiğim kanjiler'),t('Bildiğin kartları işaretle'),'check','open-known'),'grid')+
    '<ol class="card lesson-list" aria-label="'+t('{level} ders sırası',{level:state.level})+'">'+rows.map((lesson,i)=>{
      const done=lessonComplete(lesson),current=lesson===next,locked=!done&&!current;
      return '<li><button type="button" class="lesson-row '+(current?'current':'')+'" '+act('lesson',lesson.id)+(locked?' disabled':'')+
        ' aria-label="'+esc(t(lesson.tr)+(locked?' · '+t('Kilitli'):done?' · '+t('Tamamlandı'):''))+'"><span class="lesson-number">'+(done?icon('check'):i+1)+
        '</span><strong>'+esc(t(lesson.tr))+'</strong>'+icon(locked?'lock':'chevron')+'</button></li>';
    }).join('')+'</ol>'+'</div>';
}
function practice() {
  const queue=reviewCount();
  const classic=due().length;
  const builtinWords=wordQueue('builtin').queue.length;
  const stages=[0,0,0,0];
  for(const e of entries){
    const card=state.cards[e.k];
    stages[!card?.learned?0:(card.interval??0)<3?1:card.interval<21?2:3]++;
  }
  const upcoming=Object.values(state.cards).filter(c=>c.learned&&!c.missed&&c.due>Date.now());
  const forecast=Array.from({length:7},(_,i)=>{
    const date=dayOffset(i);
    const start=new Date(date).setHours(0,0,0,0);
    const end=new Date(dayOffset(1,date)).setHours(0,0,0,0);
    return {date,amount:(i===0?queue+builtinWords:0)+upcoming.filter(c=>c.due>=start&&c.due<end).length};
  });
  const all=modes();
  const row=id=>{const [label,description,glyph]=all[id];return actionRow(esc(label),esc(description),glyph,'practice',id);};
  return '<div class="page simple-practice"><h1>'+t('Pratik')+'</h1><div class="main-practice">'+
    actionRow(t('Kanji tekrarı'),queue?t('{n} kanji bekliyor',{n:queue}):t('Şu anda bekleyen kart yok'),'repeat','review')+
    actionRow(t('Kısa test'),t('Karışık sorularla pratik yap'),'bolt','practice','mixed')+row('exam')+'</div>'+row('typed')+
    fold('word-practice',t('Kelime ve hata tekrarları'),
      actionRow(t('Kelime tekrarı'),t('{n} kelime bekliyor',{n:wordQueue('all').queue.length}),'book','word-review','all')+
      actionRow(t('Yalnızca içe aktarılan kelimeler'),t('Kendi kelime koleksiyonundan'),'book','word-review','imported')+
      actionRow(t('Hata tekrarı'),t('{n} soru bekliyor',{n:pendingSkills().length}),'target','practice','skills')+
      actionRow(t('Ders kanjileri'),t('{n} kart bekliyor',{n:classic}),'repeat','lesson-review')+
      actionRow(t('Kaynak tekrarları'),t('{n} kart bekliyor',{n:sourceDue().length}),'repeat','source-review'),'repeat')+
    fold('exam-practice',t('Ek sınav alıştırmaları'), ['cloze','context','usage','synonym','listen'].map(row).join(''),'book')+
    fold('games-practice',t('Oyunlar'), ['speed','match','duel'].map(row).join(''),'game')+
    fold('kanji-practice',t('Kanji becerileri'),
      ['radical','component','compose','similar','errors','write'].map(row).join('')+
      actionRow(t('Radikal keşfi'),t('Klasik radikallere göz at'),'grid','open-radicals'),'shield')+
    fold('review-forecast',t('7 günlük tekrar tahmini'),'<div class="forecast">'+forecast.map(({date,amount})=>
      '<div><b style="height:'+Math.min(78,19+amount*4)+'px">'+amount+'</b><small>'+new Intl.DateTimeFormat(loc(),{weekday:'short'}).format(date)+'</small></div>').join('')+'</div><div class="chips">'+
      ['Yeni','Öğreniliyor','Ezberleniyor','Ustalaştı'].map((name,i)=>'<span class="tag">'+t(name)+' · '+stages[i]+'</span>').join('')+'</div>','calendar')+
    '</div>';
}
function profile() {
  const stats = [[state.xp,'XP'],[learned().length,'Öğrenilen kanji'],[Object.keys(state.lessons).length,'Tamamlanan ders'],
    [state.attempts?Math.round(state.correct/state.attempts*100)+'%':'—','Doğruluk'],[streak(),'Günlük seri'],[state.passed,'Geçilen deneme']]
    .map(([value,label])=>[value,t(label)]);
  const skillStats=Object.entries(skillLabels).map(([skill,label])=>{
    const rows=Object.entries(state.skills).filter(([id])=>JSON.parse(id)[0]===skill).map(([,v])=>v);
    return [t(label),rows.reduce((n,x)=>n+x.correct,0),rows.reduce((n,x)=>n+x.attempts,0)];
  });
  const end = (7-new Date().getDay())%7;
  const heat = Array.from({length:84},(_,i)=>{
    const date = dayKey(dayOffset(end-83+i)), value=state.days[date]?.xp??0;
    return '<span class="'+(value?'done':'')+'" title="'+date+' · '+value+' XP" aria-label="'+date+' · '+value+' XP"></span>';
  }).join('');
  const select = (setting,values) => '<select data-setting="'+setting+'">'+values.map(([id,label])=>'<option value="'+id+'" '+(String(state[setting])===String(id)?'selected':'')+'>'+label+'</option>').join('')+'</select>';
  const toggle = (setting,label) => '<label>'+label+'<input type="checkbox" data-setting="'+setting+'" '+(state[setting]?'checked':'')+'></label>';
  return '<div class="page">'+'<h1>'+t('Profil')+'</h1>'+
  '<section class="card stack"><div class="between"><h2>'+esc(state.name||t('Öğrenci'))+'</h2><span class="tag">'+t('Seviye')+' '+rank()+'</span></div>'+
  progress((state.xp%150)/150*100)+'<small class="muted">'+state.xp%150+' / 150 XP</small></section>'+
  '<section class="card simple-collection">'+section(t('Kelimelerim'),'book')+'<div class="chips">'+btn(t('Koleksiyonu aç'),'open-collection','','soft')+btn(t('İçe aktar'),'open-import','','soft','arrow')+'</div></section>'+
  fold('profile-progress',t('İlerleme ve rozetler'),'<div class="stat-grid">'+
  stats.map(([value,label])=>'<div class="card"><strong>'+value+'</strong><small>'+label+'</small></div>').join('')+'</div>'+
  '<section class="card stack">'+section(t('Beceriler'),'target')+skillStats.map(([label,right,attempts])=>'<div class="stack skill-row"><div class="between"><strong>'+label+'</strong><small class="muted">'+right+' / '+attempts+'</small></div>'+progress(attempts?right/attempts*100:0)+'</div>').join('')+'</section>'+
  '<section class="card stack">'+section(t('Son 12 hafta'),'calendar')+'<div class="heat">'+heat+'</div><small>'+countDays()+' '+t('aktif gün')+'</small></section>'+
  '<section class="card stack"><div class="between">'+section(t('Rozetler'),'award')+'<span class="tag">'+badges().filter(b=>b[1]).length+'/17</span></div><div class="badges">'+
  badges().map(([label,earnedBadge])=>'<div class="badge '+(earnedBadge?'earned':'')+'" aria-label="'+esc(t(label)+' · '+t(earnedBadge?'Kazanıldı':'Kilitli'))+'">'+icon(earnedBadge?'award':'lock')+t(label)+'</div>').join('')+'</div></section>','award')+
  fold('profile-settings',t('Ayarlar'),'<div class="settings"><label>'+t('İsim')+'<input data-setting="name" maxlength="32" value="'+esc(state.name)+'"></label>'+
  '<label>'+t('Dil')+select('lang',[['tr','Türkçe'],['en','English']])+
  '</label><label>'+t('Günlük hedef')+select('goal',[[30,'30 XP'],[50,'50 XP'],[100,'100 XP']])+
  '</label><label>'+t('Günlük yeni kelime sınırı')+select('newLimit',newLimits.map(n=>[n,n?t('{n} kart',{n}):t('Yeni kart yok')]))+
  '</label><label>'+t('Tema')+select('theme',[['auto',t('Cihaz')],['light',t('Açık')],['dark',t('Koyu')]])+'</label>'+
  toggle('voice',t('Japonca ses'))+toggle('sound',t('Ses efektleri'))+toggle('confetti',t('Konfeti'))+toggle('furigana','Furigana')+'</div>','person')+
  fold('profile-backup',t('Yedekleme'),
  '<p class="muted">'+t('Kodu kopyala. Başka bir cihazda yapıştırıp yükle.')+'</p>'+
  '<textarea id="backup" rows="3" wrap="off" spellcheck="false" aria-label="'+t('Yedek kodu')+'"></textarea><div class="chips">'+
  btn(t('Kodu oluştur'),'export','','soft')+btn(t('Kodu kopyala'),'copy','','soft')+
  btn(t('Yedeği yükle'),'import','','soft')+'</div>','shield')+
  fold('profile-help',t('Çalışma rehberi'),'<section class="card stack">'+section(t('Kanji nasıl çalışılır?'),'book')+'<ol style="margin:0;padding-inline-start:22px"><li>'+
  t('Kartı çevirmeden okunuşu ve anlamı hatırlamaya çalış.')+'</li><li>'+
  t('Parçaları bul; ipucundaki hikâyeyi gözünde canlandır.')+'</li><li>'+
  t('Örnek cümleyi sesli oku ve kelimeyi boşluğa yerleştir.')+'</li><li>'+
  t('Her gün tekrar kuyruğuna dön ve zorluk dereceni dürüstçe seç.')+
  '</li></ol><p class="small muted"><a href="https://www.learningscientists.org/spaced-practice" target="_blank" rel="noopener">'+t('Aralıklı çalışma')+'</a> · <a href="https://www.wanikani.com/radicals" target="_blank" rel="noopener">'+t('Kanji parçaları')+'</a> · <a href="https://jlptsensei.com/jlpt-n3-kanji-list/" target="_blank" rel="noopener">N3</a> / <a href="https://jlptsensei.com/jlpt-n2-kanji-list/" target="_blank" rel="noopener">N2</a> / <a href="https://jlptsensei.com/jlpt-n1-kanji-list/" target="_blank" rel="noopener">N1</a></p><p><a href="sources.html">'+t('Veri kaynakları ve lisanslar')+'</a></p></section>','book')+'</div>';
}
const shuffled = list => {
  const copy = [...list];
  for (let i=copy.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
};
const related = e => {
  const own = new Set(pieces(e.k).map(([part])=>part));
  return entries.filter(other=>other!==e&&pieces(other.k).some(([part])=>own.has(part)));
};
function audioReady() { return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window; }
function speak(text,localOnly=false) {
  if (!state.voice || !audioReady()) { toast(t('Japonca sesi ayarlardan aç veya desteklenen bir tarayıcı kullan.')); return; }
  const voices=speechSynthesis.getVoices().filter(v=>/^ja(?:-|_|$)/i.test(v.lang));
  const voice=voices.find(v=>v.localService)||(!localOnly&&voices[0]);
  if(localOnly&&!voice){toast(t('İçe aktarılan metni okumak için cihazda yerel Japonca ses gerekiyor.'));return;}
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  if (voice) utterance.voice = voice;
  utterance.rate = .87;
  utterance.onerror = e => { if (!['interrupted','canceled'].includes(e.error)) toast(t('Japonca ses kullanılamıyor.')); };
  speechSynthesis.speak(utterance);
}
let audioContext;
function tone(correct) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!state.sound || !Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(()=>{});
    const start = audioContext.currentTime;
    (correct ? [523,659,784] : [248,193]).forEach((frequency,i)=>{
      const osc=audioContext.createOscillator(), volume=audioContext.createGain(), at=start+i*.06;
      osc.frequency.value=frequency;
      volume.gain.setValueAtTime(.045,at);
      volume.gain.exponentialRampToValueAtTime(.001,at+.17);
      osc.connect(volume).connect(audioContext.destination);
      osc.start(at);
      osc.stop(at+.19);
    });
  } catch {}
}
function celebrate(amount) {
  if (motion.matches) return;
  const xp=document.createElement('span');
  xp.className='float-xp';
  xp.textContent='+'+amount+' XP';
  effects.append(xp);
  setTimeout(()=>xp.remove(),1050);
  if (!state.confetti) return;
  for (let i=0;i<18;i++) {
    const confetti=document.createElement('span');
    const angle=i/18*Math.PI*2;
    const radius=80+Math.random()*110;
    confetti.className='confetti';
    confetti.style.cssText='--x:'+Math.cos(angle)*radius+'px;--y:'+Math.sin(angle)*radius+'px;--color:'+['#e2412e','#e1a951','#82ab8b','#df8b9e'][i%4];
    effects.append(confetti);
    setTimeout(()=>confetti.remove(),800);
  }
}
function wordDetail(e, sentence = true) {
  const word=KM.words.get(e.wordId);
  return '<div class="card detail"><div class="between"><div><button class="text-link jp" lang="ja" '+act('open-word','builtin|'+e.wordId)+'>'+
    rubyText(e.word,e.kana)+'</button> <span class="jp muted" lang="ja">'+esc(e.kana)+'</span><p>'+esc(shownWordMeaning(e))+'</p></div>'+
    (state.voice?iconBtn(t('Kelimeyi dinle'),'say','sound',e.word):'')+'</div>'+
    (sentence?'<div class="between"><div class="sentence-content"><div class="jp interactive-text" lang="ja">'+showSentence(e.sentence,e.sentenceKana,word.id,'builtin',true,reference.tokens[e.k])+
    '</div><p>'+esc(sentenceMeaning(e)||t('İngilizce çeviri yok'))+'</p></div>'+(state.voice?iconBtn(t('Cümleyi dinle'),'say','sound',e.sentence):'')+'</div>':'')+
    '<p class="note"><strong>'+t('Hafıza hikâyesi')+'</strong><br>'+esc(shownHint(e))+'</p></div>';
}
function scheduleMiss(e) {
  const card=state.cards[e.k]??={};
  card.errors=(card.errors??0)+1;
  if (card.learned && !card.missed) card.interval=Math.floor((card.interval??0)*.25);
  card.missed=true;
  card.due=Date.now();
}
function markLearned(e) {
  const card=state.cards[e.k]??={};
  if (card.learned) return;
  card.learned=true;
  card.due=Date.now();
  card.interval=0;
}
const timedModes = {speed:60,match:45};
const titles = s => s.mode==='lesson' ? t(s.lesson.tr) : s.mode==='review' ? t('Aralıklı tekrar') : modes()[s.mode][0];
function focusOverlay() {
  requestAnimationFrame(()=>{ if ($('.overlay',overlay)) $('.overlay-head button',overlay)?.focus(); });
}
function showSession(config) {
  previousFocus = document.activeElement;
  session={index:0, points:0, score:[0,0], xp:0, history:[], ...config};
  renderOverlay();
  focusOverlay();
}
function closeOverlay() {
  const wasIntro = !state.intro;
  if (wasIntro) return;
  if (popPanel()) return;
  if (dict?.entry && !dict.direct) {dict.entry=null;renderOverlay();focusOverlay();return;}
  if (dict) dict=null;
  else {
    if (session?.deadline && session.phase!=='result') finishSession();
    session=null;
    stopTimer();
  }
  render();
  if (previousFocus?.isConnected) previousFocus.focus();
  else $('.top button',app)?.focus();
}
function startLesson(lesson) {
  if (!lesson) { toast(t('Bu seviyedeki tüm dersleri tamamladın!')); return; }
  if (!lessonComplete(lesson) && lesson!==nextLesson()) return;
  const cards=lesson.cards.filter(e=>!state.cards[e.k]?.known);
  if(!cards.length){toast(t('Bu dersteki tüm kanjileri biliyorum olarak işaretledin.'));return;}
  showSession({mode:'lesson',phase:'intro',lesson,cards,wrong:[]});
}
const reviewBatch = 20;
function startReview() {
  const cards=due().slice(0,reviewBatch);
  showSession({mode:'review',phase:cards.length?'flash':'empty',cards});
}
// Önce öğrenilmiş kartlar; yetmezse seviyenin kalanıyla tamamlanır.
const learnedFirst = pool => [...shuffled(pool.filter(e=>state.cards[e.k]?.learned)),...shuffled(pool.filter(e=>!state.cards[e.k]?.learned))];
// Anlama dayanan modlara anlamı olmayan kart girmez (İngilizce eksikleri).
const usableIn = mode => e => ['speed','match','similar'].includes(mode) ? Boolean(meaning(e)) : mode==='cloze' ? Boolean(wordMeaning(e)) : true;
function startPractice(mode) {
  const pool=entries.filter(e=>e.level===state.level&&usableIn(mode)(e));
  if(mode==='skills'){
    const queue=pendingSkills().slice(0,12);
    showSession({mode,cards:queue.map(c=>byKanji[c.k]),queue,phase:queue.length?'intro':'empty'});
    return;
  }
  if(mode==='typed'){
    const queue=typedQueue(learnedFirst(pool).slice(0,8));
    showSession({mode,cards:queue.map(q=>q.e),queue,phase:queue.length?'intro':'empty'});
    return;
  }
  const contextual=candidatesForMode(state.level,mode);
  if(contextual.length){
    const queue=shuffled(contextual);
    showSession({mode,cards:queue.map(q=>byKanji[q.k]),queue,phase:'intro'});
    return;
  }
  // Hazır sorusu olmayan seviyede genel quiz'e düşme; açıklama göster.
  if(contextualKinds.includes(mode)){showSession({mode,cards:[],phase:'empty'});return;}
  const qualifies=e=>mode==='radical'?Boolean(radicalInfo(e.k)?.[0]):mode==='compose'?pieces(e.k).length>=2:pieces(e.k).length>0;
  const list=mode==='errors' ? entries.filter(e=>errorCount(e.k)>0).sort((a,b)=>errorCount(b.k)-errorCount(a.k)) :
    mode==='similar' ? shuffled(pool.filter(e=>related(e).length)) : radicalKinds.includes(mode) ? shuffled(pool.filter(qualifies)) :
    mode==='mixed' ? learnedFirst(pool) : shuffled(pool);
  showSession({mode,cards:list.slice(0,({exam:20,speed:80,match:6,write:8,duel:10,errors:list.length}[mode]??8)),
    phase:mode==='errors'?'error-list':!list.length||mode==='listen'&&(!state.voice||!audioReady())?'empty':'intro'});
}
function timerText() { return String(Math.max(0,Math.ceil((session.deadline-Date.now())/1000)))+' s'; }
function stopTimer() { clearInterval(timer); timer=null; }
function startTimer(mode) {
  if (!timedModes[mode]) return;
  session.deadline=Date.now()+timedModes[mode]*1000;
  stopTimer();
  timer=setInterval(()=>{
    const clock=$('#clock',overlay);
    if (!session) {stopTimer();return;}
    if (clock) clock.textContent=timerText();
    if (Date.now()>=session.deadline) finishSession();
  },150);
}
const readingSwap = {'が':'か','ぎ':'き','ぐ':'く','げ':'け','ご':'こ','ざ':'さ','じ':'し','ず':'す','ぜ':'せ','ぞ':'そ','だ':'た','ぢ':'ち','づ':'つ','で':'て','ど':'と','ば':'は','び':'ひ','ぶ':'ふ','べ':'へ','ぼ':'ほ','ぱ':'ば','ぴ':'び','ぷ':'ぶ','ぺ':'べ','ぽ':'ぼ'};
for (const [voiced,unvoiced] of Object.entries(readingSwap)) readingSwap[unvoiced]??=voiced;
function readingTraps(kana) {
  const i=[...kana].findIndex(c=>readingSwap[c]);
  const consonant=[...kana].findLastIndex((c,pos)=>pos>0&&/[かきくけこさしすせそたちつてとはひふへほ]/.test(c)&&kana[pos-1]!=='ん');
  const doubled=kana.includes('っ')?kana.replace('っ',''):consonant>0?kana.slice(0,consonant)+'っ'+kana.slice(consonant):'';
  const vowel=kana.replace(/(う|お|い|え|よ|ゆ|や)/,m=>({'う':'お','お':'う','い':'え','え':'い','よ':'ょ','ゆ':'ゅ','や':'ゃ'}[m]));
  return [i<0?'':kana.slice(0,i)+readingSwap[kana[i]]+kana.slice(i+1),doubled,vowel];
}
function contextualQuestion(row) {
  const e=byKanji[row.k];
  return {e,wordId:row.wordId,focus:row.focus,type:row.kind,correct:row.answer,title:modes()[row.kind][0],prompt:row.prompt||e.word,subtitle:'',hasAudio:false,jp:true,
    options:shuffled(row.choices),why:english()?t('İngilizce açıklama yok'):row.why,wrong:english()?'':row.wrong};
}
// Önce tüm okunuşlar, sonra tüm anlamlar: bir sorunun çözümü hemen ardındakini ele vermesin.
function typedQueue(cards) {
  return [
    ...cards.filter(e=>KM.han(e.word).length).map(e=>({e,type:'reading'})),
    ...shuffled(cards.filter(e=>typedMeanings(wordMeaning(e)).length)).map(e=>({e,type:'word'}))
  ];
}
// Türler çoktan seçmeli quizle aynıdır; beceri ve tekrar kaydı aynı anahtarlara yazılır.
function typedQuestion({e,type}) {
  const reading=type==='reading';
  return {e,type,typed:true,jp:true,hasAudio:false,subtitle:'',prompt:e.word,
    title:t(reading?'Kelimenin okunuşunu kana ile yaz':'Kelimenin Türkçe anlamını yaz'),
    correct:reading?e.kana:wordMeaning(e),
    why:reading?t('{word} sözcüğü {kana} diye okunur.',{word:e.word,kana:e.kana}):
      t('{word} ({kana}) “{meaning}” anlamına gelir.',{word:e.word,kana:e.kana,meaning:wordMeaning(e)})};
}
// NFKC tam/yarım genişliği, KM.kana ayrıca katakanayı hiraganaya çevirir.
const typedKana = text => KM.kana(text).replace(/[\s。、.]/g,'');
// Bağlamsız sorulan kelimelerin diğer geçerli okunuşları.
const otherReadings = {'辛い':['つらい'],'怒る':['いかる'],'柄':['え']};
// Şapkasız yazım (dukkan) da kabul edilir.
// İngilizcede parantez içindeki virgül anlamı bölmez.
const meaningParts = text => String(text??'').normalize('NFKC').split(english()?/[,;、](?![^()]*\))/:/[,;、]/);
const plainMeaning = part => part.toLocaleLowerCase(loc()).replace(/â/g,'a').replace(/î/g,'i').replace(/û/g,'u').replace(/[.!?。]/g,' ').replace(/\s+/g,' ').trim();
// İngilizcede baştaki "to " isteğe bağlıdır.
const typedMeanings = text => meaningParts(text).map(plainMeaning).map(part=>english()?part.replace(/^to /,''):part).filter(Boolean);
// İngilizcede parantez içi de isteğe bağlıdır: hem parantezsiz hem açılmış hâl kabul edilir.
const acceptedMeanings = text => new Set(english() ?
  meaningParts(text).flatMap(part=>typedMeanings(part.replace(/\([^)]*\)/g,' ')).concat(typedMeanings(part.replace(/[()]/g,'')))) :
  typedMeanings(text));
// Boş girişte null döner: cevap sayılmaz.
function typedResult(q,value) {
  if (q.type==='reading') {
    const given=typedKana(value);
    return given ? [q.correct,...(otherReadings[q.prompt]??[])].some(kana=>given===typedKana(kana)) : null;
  }
  const given=typedMeanings(english()?String(value??'').replace(/[()]/g,''):value), accepted=acceptedMeanings(q.correct);
  return given.length ? given.every(part=>accepted.has(part)) : null;
}
function nextQuestion(s) {
  if(s.mode==='typed') return typedQuestion(s.queue[s.index]);
  const guide=s.queue?.[s.index];
  if(guide?.choices) return contextualQuestion(guide);
  if(guide&&contextualKinds.includes(guide.type)){
    const context=contextQuestions.find(q=>q.k===guide.k&&q.kind===guide.type);
    if(context) return contextualQuestion(context);
  }
  return buildQuestion(s.cards[s.index],s.index,s.mode,guide?.type);
}
function buildQuestion(e,index,mode,forced) {
  const others=shuffled(entries.filter(x=>x!==e&&x.level===e.level)).sort((a,b)=>familyScore(e,b)-familyScore(e,a));
  const group=shuffled(related(e)).sort((a,b)=>familyScore(e,b)-familyScore(e,a));
  let type=forced??(mode==='exam'?(index<8?'reading-test':index<14?'writing-test':index<17?'cloze':'word'):
    ({cloze:'cloze',listen:'listen',speed:'meaning',similar:'similar',radical:'radical',component:'component',compose:'compose'}[mode] ??
      ['meaning','reading','kanji','cloze','word'][index%5]));
  if(radicalKinds.includes(type)) return radicalQuestion(e,type,others);
  const needsKanji=['meaning','kanji','similar'].includes(type), needsWord=['word','cloze'].includes(type);
  // Anlamı olmayan kartta anlam sorusu okunuş sorusuna döner.
  if((needsKanji&&!meaning(e))||(needsWord&&!wordMeaning(e))) type='reading';
  let correct, prompt, options, title, hasAudio=false, jp=true, subtitle='';
  const gap=e.sentence.replace(e.target,'＿＿');
  const highlight=(sentence, word)=>sentence.replace(word,'<u>'+word+'</u>');
  switch(type) {
    case 'reading-test':
      title=t('問題1 · Altı çizili kelimenin okunuşu');
      prompt=highlight(e.sentence,e.target);
      correct=e.targetKana;
      options=[...readingTraps(correct),...others.map(x=>x.targetKana)];
      break;
    case 'writing-test':
      title=t('問題2 · Altı çizili kelimenin yazılışı');
      prompt=highlight(e.sentence.replace(e.target,e.targetKana),e.targetKana);
      correct=e.target;
      options=[...group.map(x=>e.target.replace(e.k,x.k)),...others.map(x=>x.target)];
      break;
    case 'reading':
      title=t('Kelimenin okunuşu hangisi?');
      prompt=e.word;
      correct=e.kana;
      options=[...readingTraps(correct),...others.map(x=>x.kana)];
      break;
    case 'kanji':
    case 'similar':
      title=t(type==='similar'?'Bu anlama uyan kanjiyi seç':'Doğru kanjiyi seç');
      prompt=meaning(e);
      correct=e.k;
      options=[...(type==='similar'?group:[]),...others].filter(x=>meaning(x)&&!sharesMeaning(meaning(x),meaning(e))).map(x=>x.k);
      jp=false;
      break;
    case 'cloze':
      title=t('Boşluğu doğru kelimeyle doldur');
      prompt=gap;
      correct=e.target;
      // İngilizcede cümle çevirisi yok; kelimenin anlamı olmadan şıklar belirsiz kalır.
      subtitle=english()?wordMeaning(e):e.sentenceTr;
      options=others.filter(x=>wordMeaning(x)&&!sharesMeaning(wordMeaning(x),wordMeaning(e)))
        .sort((a,b)=>Number(lexicalShape(b.target)===lexicalShape(e.target))-Number(lexicalShape(a.target)===lexicalShape(e.target)))
        .map(x=>x.target);
      break;
    case 'word':
      title=t('Altı çizili kelimenin bu cümledeki anlamı ne?');
      prompt=highlight(e.sentence,e.target);
      correct=wordMeaning(e);
      options=others.map(wordMeaning).filter(x=>!sharesMeaning(x,correct));
      break;
    case 'listen':
      title=t('Duyduğun kelimeyi seç');
      prompt='';
      correct=e.word;
      options=others.filter(x=>x.kana!==e.kana).map(x=>x.word);
      hasAudio=true;
      break;
    default:
      title=t('Bu kanjinin anlamı ne?');
      prompt=e.k;
      correct=meaning(e);
      options=others.map(meaning).filter(x=>x&&!sharesMeaning(x,correct));
      break;
  }
  const distractors=[...new Set(options)].filter(x=>x&&x!==correct).slice(0,3);
  if(!distractors.length&&(needsKanji||needsWord)&&type!=='reading') return buildQuestion(e,index,mode,'reading');
  const why=type==='word'||type==='cloze'?t('{word} bu cümlede “{meaning}” anlamında kullanılır. {sentence}',{word:e.word,meaning:wordMeaning(e),sentence:sentenceMeaning(e)}).trim():
    type==='meaning'||type==='kanji'||type==='similar'?t('{kanji} bu örnekte “{meaning}” anlamındadır.',{kanji:e.k,meaning:meaning(e)}):
    t(wordMeaning(e)?'{word} sözcüğü {kana} diye okunur ve “{meaning}” anlamına gelir.':'{word} sözcüğü {kana} diye okunur.',{word:e.word,kana:e.kana,meaning:wordMeaning(e)});
  return {e,type,correct,title,prompt,subtitle,hasAudio,jp,why,options:shuffled([correct,...distractors])};
}
function prepare() {
  const s=session;
  s.index=0;
  s.answer=undefined;
  s.draft='';
  if (s.mode==='lesson') s.phase='flash';
  else if (s.mode==='write') s.phase='write';
  else if (s.mode==='match') {
    const unique = new Set();
    const remaining=shuffled(entries.filter(e=>e.level===state.level));
    s.cards=[...s.cards,...remaining].filter(e=>{const text=meaning(e);if(!text||unique.has(text))return false;unique.add(text);return true;}).slice(0,6);
    s.phase=s.cards.length?'match':'empty';
    s.right=shuffled(s.cards);
    s.matched=new Set();
  } else if (s.mode==='duel') s.phase='turn';
  else {s.phase='quiz';s.question=nextQuestion(s);}
  startTimer(s.mode);
  renderOverlay();
}
function answer(index) {
  const s=session;
  if (s.phase!=='quiz' || s.answer!==undefined) return;
  if (s.deadline&&Date.now()>=s.deadline) { finishSession(); return; }
  const q=s.question, choice=q.options[index];
  if (choice===undefined) return;
  resolveAnswer(s,q,choice,choice===q.correct);
}
function submitTyped() {
  const s=session, q=s?.question;
  if (s?.phase!=='quiz' || !q?.typed || s.answer!==undefined) return;
  const value=$('#typed-answer',overlay)?.value??'';
  const right=typedResult(q,value);
  if (right===null) return;
  resolveAnswer(s,q,value.trim(),right);
}
function resolveAnswer(s,q,choice,right) {
  s.answer=choice;
  s.wasRight=right;
  if(s.mode==='exam') s.history.push({q,choice,right});
  if(s.mode==='lesson'&&!right&&!s.wrong?.includes(q.e.k)) (s.wrong??=[]).push(q.e.k);
  if (right && s.mode==='duel') s.score[s.index%2]++;
  // Düelloda 2. oyuncu misafirdir; cevapları kullanıcının kaydına ve XP'sine yazılmaz.
  const guest=s.mode==='duel' && s.index%2===1;
  if (!guest) {
    state.attempts++;
    trackQuestion(q,right);
    if (right) {
      state.correct++;
      s.points++;
      s.xp+=5;
      if (s.mode==='errors') (state.cards[q.e.k]??={}).errors=0;
      gain(5,'correct');
    } else save();
  }
  playFeedback(right,right&&!guest?5:0);
  renderOverlay();
  if (!right && !motion.matches) $('.session-inner',overlay)?.classList.add('shake');
  $('.action-bar button',overlay)?.focus();
}
function playFeedback(right,xp=0) {
  tone(right);
  if (right && xp) celebrate(xp);
  if (!right && !motion.matches) navigator.vibrate?.(80);
}
function advanceQuestion() {
  const s=session;
  s.index++;
  s.answer=undefined;
  s.draft='';
  if (s.index>=s.cards.length) {finishSession();return;}
  if (s.mode==='duel') s.phase='turn';
  else s.question=nextQuestion(s);
  renderOverlay();
}
function rate(rating) {
  const s=session;
  if (s.phase!=='flash'||!s.flipped) return;
  const e=s.cards[s.index];
  const card=state.cards[e.k]??={};
  Object.assign(card,interval(card,rating),{learned:true,missed:false});
  s.xp+=3;
  gain(3,'review');
  s.index++;
  s.flipped=false;
  if (s.index>=s.cards.length) finishSession();
  else renderOverlay();
}
function finishSession() {
  const s=session;
  if (s.phase==='result') return;
  stopTimer();
  if (s.mode==='lesson') {
    if (!state.lessons[s.lesson.id]) {
      state.lessons[s.lesson.id]=true;
      s.cards.forEach(markLearned);
      s.xp+=20;
      gain(20,'lessons');
      celebrate(20);
    }
  } else if (s.mode==='exam') {
    state.exams++;
    if (s.points>=12) state.passed++;
  } else if (s.mode==='duel') {
    state.duels++;
    state.games++;
  } else if (s.mode==='speed') {
    state.games++;
    s.newRecord=s.points>state.record;
    state.record=Math.max(state.record,s.points);
  } else if (s.mode==='match') {
    state.games++;
    if (s.matched.size===s.cards.length) state.matched++;
    s.points=s.matched.size;
  }
  s.phase='result';
  updateBadges();
  save();
  renderOverlay();
}
function pair(side,k) {
  const s=session;
  if (s.phase!=='match'||s.matched.has(k)) return;
  if (Date.now()>=s.deadline) {finishSession();return;}
  s[side]=k;
  if (s.leftChoice && s.rightChoice) {
    const correct=s.leftChoice===s.rightChoice;
    if (correct) {s.matched.add(k);s.xp+=5;state.correct++;gain(5,'correct');}
    else scheduleMiss(byKanji[s.leftChoice]);
    state.attempts++;
    save();
    playFeedback(correct,correct?5:0);
    s.pairFeedback={correct,k:s.leftChoice};
    s.leftChoice=s.rightChoice=null;
    if(s.matched.size===s.cards.length) stopTimer();
  }
  renderOverlay();
}
function wizardScreen() {
  const titles=['Sana nasıl hitap edelim?','Hangi seviyeden başlayalım?','Günlük hedefini seç'].map(text=>t(text));
  const descriptions=['Maru seni bu isimle karşılayacak.',
    'Seviyeyi Dersler sekmesinden değiştirebilirsin.',
    'Bir doğru cevap 5 XP kazandırır.'].map(text=>t(text));
  const choices=(values,setting) => '<div class="options">'+values.map(([id,label])=>'<button class="option '+(String(state[setting])===id?'selected':'')+'" aria-pressed="'+(String(state[setting])===id)+'" '+act('wizard-setting',setting+'|'+id)+'>'+label+'</button>').join('')+'</div>';
  const content=[()=>choices([['tr','Türkçe'],['en','English']],'lang')+'<input id="wizard-name" autocomplete="given-name" maxlength="32" aria-label="'+t('İsim')+'" placeholder="'+t('İsmin')+'" value="'+esc(state.name)+'">',
    ()=>choices(courseLevels.map(level=>[level,'JLPT '+level]),'level'),
    ()=>choices([['30','30 XP'],['50','50 XP'],['100','100 XP']],'goal')][wizard]();
  return {label:t('Karşılama'), pct:(wizard+1)/3*100,
    close:wizard>0?iconBtn(t('Geri'),'wizard-back','chevron'):'',
    body:'<div class="session-inner center wizard">'+maru()+'<h1>'+titles[wizard]+'</h1><p class="muted">'+descriptions[wizard]+'</p>'+content+'</div>',
    footer:btn(t(wizard===2?'Başla':'Devam et'),'wizard-next')};
}
function dictList() {
  const q=dict.query.trim().toLocaleLowerCase(loc());
  const browsing=!q&&!dict.part&&dict.level==='all'&&!dict.browse;
  const matches=level=>dict.level==='all'||dict.level===level;
  const filter=(k,level)=>(matches(level)||dict.level==='learned'&&state.cards[k]?.learned)&&(!dict.part||refsByPart.get(dict.part)?.has(k));
  const list=browsing?(nextLesson()?.cards??chapter().at(-1).cards):entries.filter(e=>filter(e.k,e.level)&&
    (!q||[e.k,e.word,e.kana,e.reading,meaning(e),wordMeaning(e)].some(x=>x.toLocaleLowerCase(loc()).includes(q))));
  const extra=browsing?[]:sourceOnly.filter(e=>filter(e.k,e.level)&&sourceReadingMatch(e,q));
  const extraSet=new Set(extra.map(e=>e.k));
  const supplements=q&&dict.level==='all'?Object.keys(supplemental).filter(k=>!extraSet.has(k)&&[k,sourceMeaning(k)].some(v=>v.toLocaleLowerCase(loc()).includes(q))):[];
  const kanji=[...list.map(e=>({k:e.k,entry:e})),...extra,...supplements.map(k=>({k}))];
  const words=q&&!dict.part&&dict.level==='all'?[...new Map([...KM.words,...KMLibrary.words]).values()].filter(w=>
    [w.text,w.reading,wordGloss(w)].some(v=>v.toLocaleLowerCase(loc()).includes(q))).slice(0,24):[];
  return '<p class="muted">'+(browsing?t('Dersinden kanjiler'):kanji.length+' kanji')+'</p><div class="dictionary-list">'+
    kanji.slice(0,dict.limit).map(({k,entry:e})=>e?
      '<button class="entry card" '+act('kanji',k)+'><span class="jp" lang="ja">'+rubyText(k,e.reading)+'</span><span><strong>'+esc(shownMeaning(e))+
      '</strong><br><small class="jp">'+esc(displayReading(e))+'</small></span></button>':
      kanjiTile(k,true)).join('')+'</div>'+
    (browsing?btn(t('Tüm kanjileri gör'),'dict-browse','','soft'):kanji.length>dict.limit?btn(t('Daha fazla göster'),'dict-more','','soft'):'')+
    (words.length?'<h2>'+t('Kelime sonuçları')+'</h2><div class="dictionary-list">'+words.map(w=>wordButton(w,w.schedule?'imported':'builtin')).join('')+'</div>':'');
}
function dictionaryScreen() {
  const label=t('Kanji sözlüğü');
  if(dict.entry) return inspectKanjiScreen({k:dict.entry.k});
  const filterLabel=t(dict.part||dict.level!=='all'?'Filtreler · Etkin':'Filtreler');
  return {label,body:inner('<h1>'+t('Sözlük')+'</h1><input id="dict-search" type="search" value="'+esc(dict.query)+
    '" placeholder="'+t('Kanji, okunuş veya anlam')+'" aria-label="'+t('Sözlükte ara')+'">'+
    '<div class="dictionary-tools">'+fold('dict-filters',filterLabel,'<div class="stack"><select id="dict-level" aria-label="'+t('Seviye filtresi')+'">'+
      [['all',t('Tüm seviyeler')],...courseLevels.map(level=>[level,level]),['learned',t('Öğrenilenler')]].map(([id,name])=>
        '<option '+(dict.level===id?'selected':'')+' value="'+id+'">'+name+'</option>').join('')+'</select>'+
      '<select id="dict-part" aria-label="'+t('Parça filtresi')+'"><option value="">'+t('Tüm parçalar')+'</option>'+
      parts.map(part=>'<option '+(dict.part===part?'selected':'')+' value="'+esc(part)+'">'+esc(part+(glyphPart(part)?' · '+glyphPart(part):''))+'</option>').join('')+
      '</select></div>','target')+
    btn(t('Kaynak kanjileri'),'open-source','all','soft','book')+'</div>'+
    '<div id="dict-list" class="stack">'+dictList()+'</div>'+
    fold('dict-tools',t('Sözlük araçları'),actionRow(t('Kelime koleksiyonum'),t('Kaydettiğin kelimeler'),'book','open-collection')+
      actionRow(t('İçe aktar'),t('Anki veya metin dosyası'),'arrow','open-import')+
      actionRow(t('Radikal keşfi'),t('Kanjileri parçalarına göre incele'),'grid','open-radicals'),'grid'))};
}
const center = content => '<div class="session-inner center">'+content+'</div>';
const inner = content => '<div class="session-inner">'+content+'</div>';
function feedback(right,e,answerText = '') {
  return '<div role="status"><strong>'+ (right?t('Doğru!'):t('Doğru cevap')+' · '+answerText)+'</strong>'+
    (right||!e?'':'<p class="small">'+shownHint(e)+'</p>')+'</div>';
}
function typedField(q,s,chosen) {
  const reading=q.type==='reading';
  return '<div class="typed-field"><input id="typed-answer" class="typed-input'+(reading?' jp':'')+'" type="text" lang="'+(reading?'ja':state.lang)+
    '" aria-label="'+t(reading?'Okunuş (kana)':'Türkçe anlam')+'" placeholder="'+t(reading?'Hiragana veya katakana':'Türkçe anlam')+
    '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="'+esc(chosen?s.answer:s.draft)+'" '+
    (chosen?'readonly':'')+'>'+(chosen?'':btn(t('Cevabı gönder'),'submit-typed'))+'</div>';
}
function sessionScreen() {
  const s=session, label=titles(s), total=s.cards.length;
  const close=btn(t('Bitir'),'close');
  const at=s.phase==='result'?100:s.mode==='lesson'?((s.phase==='quiz'?total+s.index:s.index)/(total*2))*100:
    s.mode==='match'&&s.matched?s.matched.size/total*100:s.index/Math.max(total,1)*100;
  const screen={label,pct:at};
  const set=(body,footer='',status='')=>({...screen,body,footer,status});
  if (s.phase==='empty') {
    return set(center(maru()+'<h1>'+label+'</h1><p>'+ (s.mode==='review'?t('Şu anda bekleyen tekrar yok. Bir dersle yeni kanjiler öğrenebilirsin.'):s.mode==='skills'?t('Şu anda bekleyen beceri hatası yok.'):s.mode==='listen'?
      t('Dinleme için ayarlarda Japonca sesi aç ve ses sentezi destekleyen bir tarayıcı kullan.'):contextualKinds.includes(s.mode)?
      t('{level} için bu alıştırmada henüz soru yok. Dersler sekmesinden başka bir seviye seçebilirsin.',{level:state.level}):t('Bu seviyede bu alıştırma için yeterli kayıt yok.'))+'</p>'),close);
  }
  if (s.phase==='error-list') {
    return set(inner('<h1>'+label+'</h1>'+(total?'<div class="dictionary-list">'+s.cards.map(e=>'<button class="entry card" '+act('kanji',e.k)+'><span class="jp">'+e.k+'</span><span>'+esc(shownMeaning(e))+'<br><small>'+t('{n} hata',{n:errorCount(e.k)})+'</small></span></button>').join('')+'</div>':
      '<p class="muted">'+t('Henüz hata kaydı yok.')+'</p>')),total?btn(t('Hataları çalış'),'begin'):close);
  }
  if (s.phase==='intro') {
    const intro=s.mode==='lesson'?t('{n} kartla tanış, sonra {n} soruyla kendini sına.',{n:total}) : modes()[s.mode][1];
    return set(center(maru()+'<h1>'+label+'</h1><p class="muted">'+intro+'</p>'+
      (s.mode==='lesson'?'<div class="chips" style="justify-content:center">'+s.cards.map(e=>'<span class="chip jp" lang="ja">'+e.k+'</span>').join('')+'</div>':'')+
      (s.mode==='exam'?'<p class="note">'+t('Uygulama içi başarı eşiği %60 · 12/20. Resmî JLPT puanı ölçeklenir ve bölüm alt sınırları içerir.')+'</p>':'')),btn(t('Başla'),'begin'));
  }
  if (s.phase==='flash') {
    const e=s.cards[s.index];
    const c=state.cards[e.k]??{};
    const ratings=['Tekrar','Zor','İyi','Kolay'].map(name=>t(name));
    const scale = '<div class="rating">'+ratings.map((r,i)=>btn('<span>'+r+'</span><small>'+ (i?t('{n} gün',{n:interval(c,i).interval}):t('10 dk'))+'</small>','rate',i,'soft')).join('')+'</div>';
    return set(inner('<div class="between"><span class="tag">'+(s.index+1)+' / '+total+'</span><span class="muted">'+e.level+'</span></div>'+
      '<div class="card flash"><div class="glyph jp" lang="ja">'+e.k+'</div>'+
      (s.flipped?'<p class="jp muted" lang="ja">' +displayReading(e)+'</p><h2>'+esc(shownMeaning(e))+'</h2>':'<p class="muted">'+t('Okunuşu ve anlamı aklından söyle.')+'</p>')+'</div>'+
      (s.flipped?wordDetail(e):'')),s.flipped?(s.mode==='review'?scale:btn(t(s.index===total-1?'Quize geç':'Sıradaki kart'),'next-card')):btn(t('Kartı çevir'),'flip'));
  }
  if (s.phase==='turn') {
    return set(center(maru()+'<div class="tag">'+s.score[0]+' – '+s.score[1]+'</div><h1>'+t('Sıra oyuncu {n}',{n:s.index%2+1})+'</h1>'),btn(t('Hazırım'),'turn'));
  }
  if (s.phase==='quiz') {
    const q=s.question, chosen=s.answer!==undefined, right=chosen&&s.wasRight;
    const post=chosen?'<div class="card detail quiz-explanation'+(q.typed?' typed-explanation':'')+'"><h2>'+t('Çözüm')+'</h2><p>'+esc(q.why||'')+'</p>'+
      (q.wrong?'<p class="muted">'+esc(q.wrong)+'</p>':'')+
      (!radicalKinds.includes(q.type)&&!q.wordId?'<div class="jp interactive-text" lang="ja">'+showSentence(q.e.sentence,q.e.sentenceKana,q.e.wordId,'builtin',true,reference.tokens[q.e.k])+'</div>':'')+
      '<div class="chips">'+btn(t('Kanji ayrıntısı'),'inspect-kanji',q.focus??q.e.k,'soft','search')+
      (!radicalKinds.includes(q.type)?btn(t('Kelime ayrıntısı'),'open-word','builtin|'+(q.wordId??q.e.wordId),'soft','book'):'')+'</div></div>':'';
    // Yazılı okunuşta hafıza hikâyesi gösterilmez; sonraki anlam sorusunu ele verir.
    const display=chosen?feedback(right,q.focus||q.typed&&q.type==='reading'?null:q.e,esc(q.correct))+btn(t('Devam et'),'next-question'):
      (s.mode==='speed'?btn(t('Oyunu bitir'),'finish','','soft'):'');
    return set(inner('<div class="between"><span class="tag">'+(s.index+1)+' / '+total+'</span>'+
      (s.deadline?'<span class="tag" id="clock">'+timerText()+'</span>':s.mode==='duel'?'<span class="tag">'+s.score[0]+' – '+s.score[1]+'</span>':'')+
      '</div><h1>'+q.title+'</h1>'+(q.prompt?'<div class="card prompt '+(q.jp?'jp':'')+'" '+(q.jp?'lang="ja"':'')+'>'+q.prompt+'</div>':'')+
      (q.subtitle?'<p class="muted">'+q.subtitle+'</p>':'')+
      (q.hasAudio?btn(t('Japonca kelimeyi dinle'),'say',q.e.word,'soft','sound'):'')+
      (q.typed?typedField(q,s,chosen):
      '<div class="options">'+q.options.map((x,i)=>'<button '+act('answer',i)+' class="option '+(!['meaning','word'].includes(q.type)?'jp ':'')+
        (chosen?(x===q.correct?'correct':x===s.answer?'selected':''):'')+'" '+(chosen?'disabled':'')+'>'+(chosen&&x===q.correct&&x===q.e.word?rubyText(x,q.e.kana):esc(x))+'</button>').join('')+'</div>')+
      (chosen?maru(right?'bounce':'sad'):'')+post),display,chosen?(right?'good':'bad'):'');
  }
  if (s.phase==='match') {
    const pairButtons=(side,list,format)=>list.map(e=>'<button class="option '+(side==='left'?'jp ':'')+(s[side+'Choice']===e.k?'selected':'')+'" '+
      act('pair',side+'|'+e.k)+' '+(s.matched.has(e.k)?'disabled':'')+'>'+format(e)+'</button>').join('');
    const f=s.pairFeedback;
    const e=f&&byKanji[f.k];
    return set(inner('<div class="between"><span class="tag">'+s.matched.size+' / '+total+'</span><span class="tag" id="clock">'+timerText()+'</span></div><h1>'+label+'</h1>'+
      '<div class="match"><div>'+pairButtons('left',s.cards,e=>e.k)+'</div><div>'+pairButtons('right',s.right,meaning)+'</div></div>'),
      f?feedback(f.correct,e,meaning(e))+(s.matched.size===total?btn(t('Sonucu gör'),'finish'):''):'',f?(f.correct?'good':'bad'):'');
  }
  if (s.phase==='write') {
    const e=s.cards[s.index];
    return set(inner('<div class="between"><span class="tag">'+(s.index+1)+' / '+total+'</span><span class="muted">'+esc(shownMeaning(e))+'</span></div><h1>'+label+'</h1>'+
      '<p class="muted">'+t('Silik çizginin üzerinden parmağınla geç.')+'</p><div class="draw-wrap"><span class="guide" lang="ja">'+e.k+'</span>'+
      '<canvas id="draw" width="700" height="700" aria-label="'+t('Kanji çizim alanı')+'"></canvas></div>'),
      '<div class="options">'+btn(t('Temizle'),'clear-draw','','soft')+btn(t('Sonraki kanji'),'next-draw')+'</div>');
  }
  const exam=s.mode==='exam', passed=s.points>=12;
  const count=s.mode==='review'?total:s.points;
  const outcome=exam?(passed?'合格':'不合格'):s.mode==='lesson'?'合格':'';
  const result=s.mode==='duel'?(s.score[0]===s.score[1]?t('Berabere!'):t('Kazanan oyuncu {n}',{n:s.score[0]>s.score[1]?1:2})) :
    t(s.mode==='review'?'Tekrar tamamlandı!':'Oturum tamamlandı!');
  const remaining=s.mode==='review'?due().length:0;
  return set(center(maru('wave')+(outcome?'<div class="stamp" lang="ja">'+outcome+'</div>':'')+'<h1>'+result+'</h1>'+
    '<strong>'+ (s.mode==='duel'?s.score.join(' – '):s.mode==='speed'?s.points+' '+t('doğru'):count+' / '+total+(exam?' · '+Math.round(count/total*100)+'%':''))+'</strong>'+
    (exam?'<p class="muted">'+t('Bu sonuç uygulama içi %60 eşiğine göre hesaplanır.')+'</p>'+examBreakdown(s.history)+btn(t('Çözümleri incele'),'exam-solutions','','soft','book'):'')+
    (s.wrong?.length?'<p class="muted">'+t('Yanlış yaptığın kanjiler')+'</p><div class="chips" style="justify-content:center">'+
      s.wrong.map(k=>'<button class="chip jp" lang="ja" '+act('inspect-kanji',k)+'>'+esc(k)+'</button>').join('')+'</div>':'')+
    (s.xp?'<p class="tag">+'+s.xp+' XP</p>':'')+(s.newRecord?'<p class="note">'+t('Yeni rekor!')+'</p>':'')),
    (remaining?btn(t('Kalan {n} kartı sürdür',{n:remaining}),'lesson-review','','soft','repeat'):'')+btn(t('Kapat'),'close'));
}
function examBreakdown(history) {
  const groups={'reading-test':'Okunuş',reading:'Okunuş','writing-test':'Yazılış',cloze:'Bağlam',word:'Kelime'};
  return '<div class="chips" style="justify-content:center">'+['Okunuş','Yazılış','Bağlam','Kelime'].map(name=>{
    const rows=history.filter(item=>groups[item.q.type]===name);
    return rows.length?'<span class="tag">'+t(name)+' · '+rows.filter(item=>item.right).length+' / '+rows.length+'</span>':'';
  }).join('')+'</div>';
}
function attachCanvas() {
  const canvas=$('#draw',overlay);
  if (!canvas) return;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--red').trim();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.lineWidth=11;
  let pointer=null;
  let last=null;
  const point = event => {
    const rect=canvas.getBoundingClientRect();
    return [(event.clientX-rect.left)*canvas.width/rect.width,(event.clientY-rect.top)*canvas.height/rect.height];
  };
  canvas.addEventListener('pointerdown',event=>{
    if (pointer!==null || event.button!==0) return;
    pointer=event.pointerId;
    canvas.setPointerCapture(pointer);
    last=point(event);
    ctx.beginPath();
    ctx.moveTo(...last);
    ctx.lineTo(last[0]+.03,last[1]);
    ctx.stroke();
    session.ink=true;
  });
  canvas.addEventListener('pointermove',event=>{
    if (event.pointerId!==pointer) return;
    const next=point(event);
    ctx.beginPath();
    ctx.moveTo(...last);
    ctx.lineTo(...next);
    ctx.stroke();
    last=next;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,event=>{if(event.pointerId===pointer) pointer=null;});
}
function renderOverlay() {
  rememberOpen(overlay);
  const info=!state.intro?wizardScreen():extraScreen()||(dict?dictionaryScreen():session?sessionScreen():null);
  app.inert=Boolean(info);
  document.body.style.overflow=info?'hidden':'';
  if (!info) {overlay.replaceChildren();return;}
  const close=info.close??iconBtn(t('Kapat'),'close','close');
  overlay.innerHTML='<div class="overlay" role="dialog" aria-modal="true" aria-label="'+esc(info.label)+'"><header class="overlay-head">'+close+
    (info.pct===undefined?'<strong>'+info.label+'</strong>':progress(info.pct))+'</header><div class="overlay-body">'+info.body+'</div>'+
    '<footer class="action-bar '+(info.status??'')+'">'+(info.footer??'')+'</footer></div>';
  attachCanvas();
  composing=false;
  $('#typed-answer:not([readonly])',overlay)?.focus();
}
function openDictionary(entry) {
  if (!dict) {previousFocus=document.activeElement;dict={query:'',level:'all',part:'',limit:24,browse:false,entry:null,direct:Boolean(entry)&&!session};}
  dict.entry=entry??null;
  renderOverlay();
  if (!entry) $('#dict-search',overlay)?.focus();
  else focusOverlay();
}
function updateDictionary() {
  const list=$('#dict-list',overlay);
  if (list) list.innerHTML=dictList();
}
async function backupText() {
  await KMLibrary.ready;
  const bytes=new TextEncoder().encode(JSON.stringify({...state,collection:[...KMLibrary.words.values()]}));
  const payload='CompressionStream' in window&&bytes.length>=65536 ?
    new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()):bytes;
  const chunks=[];
  for(let i=0;i<payload.length;i+=16000) chunks.push(String.fromCharCode(...payload.subarray(i,i+16000)));
  return 'KM2.'+btoa(chunks.join(''));
}
// Yalnız çözer ve doğrular; hiçbir veriye yazmaz.
async function decodeBackup(code) {
  if(!/^KM[12]\./.test(code)||code.length>60000000) throw Error(t('Geçersiz yedek'));
  const bytes=Uint8Array.from(atob(code.slice(4)),ch=>ch.charCodeAt(0));
  let text;
  if(bytes[0]===31&&bytes[1]===139) {
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const decoder=new TextDecoder();
    const chunks=[];
    let size=0;
    for(;;) {
      const {value,done}=await reader.read();
      if(done) break;
      size+=value.length;
      if(size>45000000){await reader.cancel();throw Error('Yedek çok büyük');}
      chunks.push(decoder.decode(value,{stream:true}));
    }
    text=chunks.join('')+decoder.decode();
  } else text=new TextDecoder().decode(bytes);
  const decoded=JSON.parse(text);
  const next=normalize(decoded);
  // Dil alanı olmayan eski yedek, seçili arayüz dilini değiştirmez.
  if(decoded.lang===undefined) next.lang=state.lang;
  next.intro=true;
  return {decoded,next};
}
async function previewRestore(code) {
  const {decoded,next}=await decodeBackup(code);
  const records=decoded.collection;
  if(records!==undefined&&!Array.isArray(records)) throw Error('Geçersiz yedek');
  await KMLibrary.ready;
  pushPanel('restore',{code,next,words:records?.length});
}
async function restoreBackup(code) {
  const {decoded,next}=await decodeBackup(code);
  if(saveBlocked&&!keepCorrupt(lastRaw)) throw Error('Bozuk kayıt yedeklenemedi');
  const oldRaw=localStorage.getItem(key);
  restoring=true;
  try {
    localStorage.setItem(key,JSON.stringify(next));
    if(decoded.collection!==undefined) {
      try { await KMLibrary.restore(decoded.collection); }
      catch(error) {
        try {
          if(oldRaw===null) localStorage.removeItem(key);
          else localStorage.setItem(key,oldRaw);
          lastRaw=oldRaw;
        } catch { warnStorage(); }
        throw error;
      }
    }
    state=next;
    saveBlocked=false;
    storageFailed=false;
    save();
  } finally { restoring=false; }
  render();
  toast(t('İlerleme ve yedekteki kelimeler yüklendi.'));
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]');
  if (!button) return;
  const {act:action,value}=button.dataset;
  if (handleExtraClick(action,value)) return;
  switch(action) {
    case 'nav':tab=value;render();window.scrollTo(0,0);break;
    case 'theme':state.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';save();render();$('.top [data-act=theme]',app)?.focus();break;
    case 'level':state.level=value;save();render();break;
    case 'dictionary':openDictionary();break;
    case 'kanji':openDictionary(byKanji[value]);break;
    case 'dict-browse':dict.browse=true;updateDictionary();break;
    case 'dict-more':dict.limit+=24;updateDictionary();break;
    case 'dict-part':dict.part=value;dict.query='';dict.entry=null;dict.direct=false;renderOverlay();break;
    case 'next-lesson':startLesson(nextLesson());break;
    case 'lesson':startLesson(lessons[Number(value)]);break;
    case 'review':if(due().length||!sourceDue().length) startReview(); else handleSourceClick('source-review','');break;
    case 'lesson-review':startReview();break;
    case 'practice':startPractice(value);break;
    case 'close':closeOverlay();break;
    case 'begin':prepare();break;
    case 'flip':session.flipped=true;renderOverlay();$('.action-bar button',overlay)?.focus();break;
    case 'rate':rate(Number(value));break;
    case 'say':speak(value);break;
    case 'say-local':speak(value,true);break;
    case 'answer':answer(Number(value));break;
    case 'submit-typed':submitTyped();break;
    case 'next-question':advanceQuestion();break;
    case 'turn':session.question=buildQuestion(session.cards[session.index],session.index,'duel');session.phase='quiz';renderOverlay();break;
    case 'finish':finishSession();break;
    case 'pair':{const [side,k]=value.split('|');pair(side+'Choice',k);break;}
    case 'next-card':
      markLearned(session.cards[session.index]);
      save();
      session.index++;
      session.flipped=false;
      if (session.index===session.cards.length) {session.index=0;session.phase='quiz';session.question=buildQuestion(session.cards[0],0,'lesson');}
      renderOverlay();
      break;
    case 'clear-draw':{const canvas=$('#draw',overlay);canvas?.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);session.ink=false;break;}
    case 'next-draw':
      if (session.ink) {session.ink=false;state.writes++;session.xp+=2;session.points++;gain(2);}
      session.index++;
      if (session.index>=session.cards.length) finishSession(); else renderOverlay();
      break;
    case 'wizard-setting':{
      const [setting,id]=value.split('|');
      // Dil değişip ekran yenilenirken yazılmış isim kaybolmasın.
      const typedName=$('#wizard-name',overlay);
      if(typedName) state.name=typedName.value.trim().slice(0,32);
      state[setting]=setting==='goal'?Number(id):id;
      save();render();break;
    }
    case 'wizard-back':wizard--;renderOverlay();focusOverlay();break;
    case 'wizard-next':
      if (wizard===0) state.name=$('#wizard-name',overlay).value.trim().slice(0,32);
      if (wizard<2) wizard++;else state.intro=true;
      save();render();
      if(!state.intro) focusOverlay();
      break;
    case 'export':{
      const area=$('#backup',app);
      void backupText().then(code=>{area.value=code;}).catch(()=>toast(t('Yedek oluşturulamadı.')));
      break;
    }
    case 'copy':{
      const area=$('#backup',app);
      void (async()=>{
        if(!/^KM[12]\./.test(area.value)) area.value=await backupText();
        try {await navigator.clipboard.writeText(area.value);toast(t('Kod kopyalandı.'));}
        catch {area.focus();area.select();toast(t('Kodu seçili alandan kopyalayabilirsin.'));}
      })().catch(()=>toast(t('Yedek oluşturulamadı.')));
      break;
    }
    case 'import':{
      const area=$('#backup',app);
      const code=area.value.trim();
      button.disabled=true;
      void previewRestore(code).catch(()=>toast(t('Yedek kodu geçersiz veya kaydedilemedi.'))).finally(()=>{button.disabled=false;});
      break;
    }
  }
});
document.addEventListener('input',event=>{
  handleExtraInput(event.target);
  if(event.target.id==='typed-answer'&&session) session.draft=event.target.value;
  if(event.target.id==='dict-search'&&dict){dict.query=event.target.value;dict.limit=24;updateDictionary();}
});
document.addEventListener('toggle',event=>{
  const el=event.target;
  if(!el.isConnected||!el.dataset.fold) return;
  if(el.open) expanded.add(el.dataset.fold); else expanded.delete(el.dataset.fold);
},true);
document.addEventListener('change',event=>{
  const el=event.target, setting=el.dataset.setting;
  handleExtraChange(el);
  if (dict && ['dict-part','dict-level'].includes(el.id)) {
    dict[el.id==='dict-part'?'part':'level']=el.value;dict.limit=24;renderOverlay();$('#'+el.id,overlay)?.focus();
  }
  if (!setting) return;
  state[setting]=el.type==='checkbox'?el.checked:['goal','newLimit'].includes(setting)?Number(el.value):el.value.trim().slice(0,32);
  save();render();
  $('[data-setting="'+setting+'"]',app)?.focus();
});
document.addEventListener('compositionstart',()=>{composing=true;});
document.addEventListener('compositionend',()=>{composing=false;});
document.addEventListener('keydown',event=>{
  if (!app.inert) return;
  // IME açıkken Enter ve Escape birleştirmeye aittir. Safari bitiş tuşunu yalnız keyCode 229 ile bildirir.
  if (composing||event.isComposing||event.keyCode===229) return;
  // Basılı tutulan Enter, gönderimden sonra "Devam et" düğmesini de tetiklemesin.
  if (event.key==='Enter' && session?.mode==='typed' && event.repeat) {event.preventDefault();return;}
  if (event.key==='Enter' && event.target.id==='typed-answer') {event.preventDefault();submitTyped();if(session?.answer!==undefined)$('.action-bar button',overlay)?.focus();return;}
  if (event.key==='Escape') {event.preventDefault(); closeOverlay();return;}
  if (event.key==='Enter' && event.target.id==='wizard-name') {event.preventDefault();$('[data-act="wizard-next"]',overlay)?.click();return;}
  if(event.key!=='Tab') return;
  const focusable=[...overlay.querySelectorAll('button:not(:disabled),input,select,textarea')];
  const edge=event.shiftKey?focusable[0]:focusable.at(-1);
  if(document.activeElement===edge||!overlay.contains(document.activeElement)){
    event.preventDefault();
    (event.shiftKey?focusable.at(-1):focusable[0])?.focus();
  }
});
systemTheme.addEventListener('change',()=>{if(state.theme==='auto')render();});
window.addEventListener('storage',event=>{if(event.key===key) syncFromStorage();});
window.addEventListener('pageshow',()=>{syncFromStorage(); if(!session&&!dict) render();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible') syncFromStorage();});
render();

void KMLibrary.ready.then(()=>{if(!session&&!panel()&&!dict) render();});

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
