export const sectionOrder={
 home:['hero','programmes','audience','ecosystem','partnerships'],
 camps:['hero','tracks'],
 summit:['hero','agenda','passes'],
 corporate:['hero','services'],
};
export const sectionLabels={hero:'Hero banner',programmes:'Flagship programmes',audience:'Who we serve',ecosystem:'Growth ecosystem',partnerships:'Partnerships',tracks:'Camp tracks and curriculum',agenda:'Summit agenda',passes:'Summit passes',services:'Corporate and ESD services'};
export const presetTypes=['text','columns','callout','checklist'];
export const defaultRows=page=>(sectionOrder[page]||[]).map(section=>({id:'native-'+section,kind:'existing',section}));
const isRecord=x=>x&&typeof x==='object'&&!Array.isArray(x);
const keys=(v,...fields)=>Object.keys(v).length===fields.length&&fields.every(f=>Object.hasOwn(v,f));
const textMax=(v,n)=>typeof v==='string'&&Array.from(v).length<=n;
export function normalizeAssembly(page,rows){
 const expected=sectionOrder[page];
 if(!Object.hasOwn(sectionOrder,page)||!Array.isArray(rows)||rows.length>32)return null;
 const ids=new Set(),native=new Set();
 for(const r of rows){
  if(!isRecord(r)||typeof r.id!=='string'||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(r.id)||ids.has(r.id))return null;
  ids.add(r.id);
  if(r.kind==='existing'){
   if(!keys(r,'id','kind','section')||!expected.includes(r.section)||native.has(r.section))return null;
   native.add(r.section);
  }else if(r.kind==='preset'){
   if(!keys(r,'id','kind','preset','heading','body','detail')||!presetTypes.includes(r.preset)||
      !textMax(r.heading,140)||!textMax(r.body,1400)||!textMax(r.detail,1400))return null;
  }else return null;
 }
 return native.size===expected.length?rows:null;
}
