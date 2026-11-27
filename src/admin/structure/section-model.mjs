export const structureLimits=Object.freeze({rows:32,heading:140,body:1400,detail:1400});
export const presets=Object.freeze({
 text:{name:'Text section',tip:'A heading and a full-width paragraph',bodyLabel:'Text',detailLabel:'Additional text'},
 columns:{name:'Two columns',tip:'Side-by-side text and detail',bodyLabel:'Left column',detailLabel:'Right column'},
 callout:{name:'Callout',tip:'A highlighted message or next step',bodyLabel:'Callout text',detailLabel:'Supporting text'},
 checklist:{name:'Checklist',tip:'An introduction and one item per line',bodyLabel:'Introduction',detailLabel:'Checklist items (one per line)'},
});
const id=v=>typeof v==='string'&&v.length>0&&v.length<=120&&v.trim()===v;
export function validateRows(rows){
 if(!Array.isArray(rows)||rows.length>structureLimits.rows)return false;
 const keys=new Set(),fixed=new Set();
 for(const r of rows){
  if(!r||typeof r!=='object'||!id(r.id)||keys.has(r.id))return false;
  keys.add(r.id);
  if(r.kind==='existing'){
   if(!id(r.section)||fixed.has(r.section))return false;
   fixed.add(r.section);
  }else if(r.kind==='preset'){
   if(!Object.hasOwn(presets,r.preset)||!['heading','body','detail'].every(k=>typeof r[k]==='string'&&r[k].length<=structureLimits[k]))return false;
  }else return false;
 }
 return true;
}
export const createPreset=(preset,id)=>{
 if(!Object.hasOwn(presets,preset))return null;
 return {id,kind:'preset',preset,heading:presets[preset].name,body:'',detail:''};
};
export function moveRow(rows,id,index){
 const from=rows.findIndex(x=>x.id===id);
 if(from<0||!Number.isInteger(index)||index<0||index>rows.length)return rows;
 const to=from<index?index-1:index;
 if(from===to)return rows;
 const next=[...rows], [item]=next.splice(from,1);
 next.splice(to,0,item);
 return next;
}
export function sameExisting(before,after){
 const collect=rows=>rows.filter(r=>r.kind==='existing').map(r=>JSON.stringify([r.id,r.section])).sort();
 return JSON.stringify(collect(before))===JSON.stringify(collect(after));
}
