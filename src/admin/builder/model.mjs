export const limits=Object.freeze({rows:24,columns:4,blocksPerColumn:12,blocks:80,text:10000,html:16000,css:16000,bytes:204800});
export const layouts=Object.freeze([
 ['Full width',[12]],['Two equal',[6,6]],['Wide left',[8,4]],['Wide right',[4,8]],['Three equal',[4,4,4]],['Four equal',[3,3,3,3]],
]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const exact=(o,...names)=>o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===names.length&&names.every(x=>Object.hasOwn(o,x));
const bounded=(s,n)=>typeof s==='string'&&s.length<=n;
export const emptyBuilderDocument=()=>({version:1,rows:[]});
export function validateBuilderDocument(value){
 if(!exact(value,'version','rows')||value.version!==1||!Array.isArray(value.rows)||value.rows.length>limits.rows)return false;
 const seen=new Set();let total=0;
 const id=s=>{if(typeof s!=='string'||!uuid.test(s)||seen.has(s.toLowerCase()))return false;seen.add(s.toLowerCase());return true;};
 try{
  for(const r of value.rows){
   if(!exact(r,'id','columns')||!id(r.id)||!Array.isArray(r.columns)||r.columns.length<1||r.columns.length>limits.columns)return false;
   let span=0;
   for(const c of r.columns){
    if(!exact(c,'id','span','blocks')||!id(c.id)||!Number.isInteger(c.span)||c.span<1||c.span>12||!Array.isArray(c.blocks)||c.blocks.length>limits.blocksPerColumn)return false;
    span+=c.span;total+=c.blocks.length;
    if(total>limits.blocks)return false;
    for(const b of c.blocks){
     if(!id(b?.id))return false;
     if(b.type==='code'){
      if(!exact(b,'id','type','html','css')||!bounded(b.html,limits.html)||!bounded(b.css,limits.css))return false;
     } else if(!['heading','text'].includes(b.type)||!exact(b,'id','type','text')||!bounded(b.text,limits.text))return false;
    }
   }
   if(span!==12)return false;
  }
  return new TextEncoder().encode(JSON.stringify(value)).length<=limits.bytes;
 }catch{return false;}
}
const makeId=()=>crypto.randomUUID();
export const createRow=(spans=[12])=>({id:makeId(),columns:spans.map(span=>({id:makeId(),span,blocks:[]}))});
export function createBlock(type){
 if(!['code','heading','text'].includes(type))throw new TypeError('Unknown builder block');
 return type==='code'?{id:makeId(),type,html:'',css:''}:{id:makeId(),type,text:''};
}
export function withRowLayout(row,spans){
 const columns=spans.map((span,i)=>row.columns[i]?{...row.columns[i],span}:{id:makeId(),span,blocks:[]});
 const trailing=row.columns.slice(columns.length).flatMap(c=>c.blocks);
 if(columns.at(-1).blocks.length+trailing.length>limits.blocksPerColumn)return null;
 columns.at(-1).blocks=[...columns.at(-1).blocks,...trailing];
 return {...row,columns};
}
export function relocate(list,from,to){
 if(from<0||from>=list.length||to<0||to>=list.length||from===to)return list;
 const next=[...list];
 const [item]=next.splice(from,1);next.splice(to,0,item);
 return next;
}
export function relocateBlock(doc,id,toId,at){
 const from=doc.rows.flatMap(r=>r.columns).find(c=>c.blocks.some(b=>b.id===id));
 const target=doc.rows.flatMap(r=>r.columns).find(c=>c.id===toId);
 if(!from||!target||!Number.isInteger(at)||at<0||at>target.blocks.length)return doc;
 const idx=from.blocks.findIndex(b=>b.id===id), item=from.blocks[idx];
 if(from.id!==toId&&target.blocks.length>=limits.blocksPerColumn)return null;
 const nextAt=from.id===toId&&idx<at?at-1:at;
 return {...doc,rows:doc.rows.map(r=>({...r,columns:r.columns.map(c=>{
  if(c.id!==from.id&&c.id!==toId)return c;
  const bs=c.blocks.filter(b=>b.id!==id);
  if(c.id===toId)bs.splice(nextAt,0,item);
  return {...c,blocks:bs};
 })}))};
}
