'use strict';
importScripts('vendor/fflate.js','vendor/fzstd.js','vendor/sql-wasm.js');
const MAX_DB = 80 * 1024 * 1024;
const MAX_NOTES = 30000;
const collections = ['collection.anki21b','collection.anki21','collection.anki2'];
const sqlite = () => initSqlJs({locateFile:name=>'vendor/'+name});
function unzstd(bytes) {
  const descriptor=bytes[4];
  const singleSegment=Boolean(descriptor&32);
  const dictionarySize=[0,1,2,4][descriptor&3];
  const flag=descriptor>>6;
  const fieldBytes=[singleSegment?1:0,2,4,8][flag];
  let offset=5;
  if(!singleSegment){
    const windowByte=bytes[offset++];
    const base=2**(10+(windowByte>>3));
    if(base+base/8*(windowByte&7)>MAX_DB) throw Error('Anki sıkıştırma penceresi çok büyük.');
  }
  offset+=dictionarySize;
  if(bytes.length<offset+fieldBytes) throw Error('Anki sıkıştırma başlığı eksik.');
  let declared=fieldBytes===2?256:0;
  for(let i=0;i<fieldBytes;i++) declared+=bytes[offset+i]*256**i;
  if(declared>MAX_DB) throw Error('Anki veritabanı 80 MB sınırını aşıyor.');
  let size = 0;
  const chunks = [];
  const stream = new fzstd.Decompress(chunk=>{
    size += chunk.length;
    if (size > MAX_DB) throw Error('Anki veritabanı 80 MB sınırını aşıyor.');
    chunks.push(chunk.slice());
  });
  stream.push(bytes,true);
  const output = new Uint8Array(size);
  offset=0;
  for (const data of chunks) { output.set(data,offset); offset+=data.length; }
  return output;
}
self.onmessage = async ({data})=>{
  let db;
  try {
    const entries = fflate.unzipSync(new Uint8Array(data),{filter:file=>{
      if(!collections.includes(file.name)) return false;
      if(file.originalSize>MAX_DB) throw Error('Anki veritabanı 80 MB sınırını aşıyor.');
      return true;
    }});
    const found=collections.find(name=>entries[name]?.length);
    if(!found) throw Error('Pakette bir Anki koleksiyonu bulunamadı.');
    const bytes=entries[found];
    const SQL=await sqlite();
    db=new SQL.Database(bytes[0]===0x28 && bytes[1]===0xb5 ? unzstd(bytes):bytes);
    const rows=(sql,...args)=>db.exec(sql,args)[0]?.values??[];
    const table=new Set(rows("SELECT name FROM sqlite_master WHERE type='table'").map(row=>row[0]));
    const models=new Map();
    if(table.has('notetypes')&&table.has('fields')){
      for(const [id,name] of rows('SELECT id,name FROM notetypes')) models.set(String(id),{name,headers:[],rows:[]});
      for(const [id,,label] of rows('SELECT ntid,ord,name FROM fields ORDER BY ntid,ord')) models.get(String(id))?.headers.push(label);
    }else{
      const col=rows('SELECT models FROM col LIMIT 1')[0]?.[0];
      for(const [id,model] of Object.entries(JSON.parse(col||'{}'))) models.set(id,{name:model.name,headers:model.flds.map(f=>f.name),rows:[]});
    }
    let notes=0;
    for(const [mid,fields,tags] of rows('SELECT CAST(mid AS TEXT),flds,tags FROM notes ORDER BY id LIMIT '+(MAX_NOTES+1))){
      if(++notes>MAX_NOTES) throw Error('Tek aktarımda en çok 30.000 not işlenebilir.');
      const id=String(mid);
      if(!models.has(id)) models.set(id,{name:'Anki',headers:[],rows:[]});
      models.get(id).rows.push({cells:String(fields).split('\x1f'),tags:String(tags||'').trim().split(/\s+/).filter(Boolean)});
    }
    const groups=[...models.values()].filter(group=>group.rows.length);
    if(!groups.length) throw Error('Koleksiyonda aktarılacak not yok.');
    self.postMessage({groups});
  } catch (error) {
    self.postMessage({error:error.message||'Anki paketi okunamadı.'});
  } finally {db?.close();}
};
