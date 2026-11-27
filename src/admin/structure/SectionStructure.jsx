import React,{useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,CheckSquare,Columns2,FileText,GripVertical,Layers3,LayoutList,Megaphone,Plus,Trash2} from 'lucide-react';
import {createPreset,moveRow,presets,sameExisting,structureLimits,validateRows} from './section-model.mjs';
import './section-structure.css';

const icons={text:FileText,columns:Columns2,callout:Megaphone,checklist:CheckSquare};
const noRows=[];
function prettyKey(value){
 const text=value.replaceAll(/[-_]+/g,' ').trim();
 return text?text[0].toUpperCase()+text.slice(1):value;
}
function Mini({label,children,className='',...props}){
 return <button type="button" className={'as-mini '+className} aria-label={label} title={label} {...props}>{children}</button>;
}
export default function SectionStructure({rows=noRows,onChange,disabled=false,preview,sectionLabels={},selectedId,onSelect,renderExistingInspector}){
 const heading=useId(),listId=useId(), inspector=useId();
 const [local,setLocal]=useState(null),[dragging,setDragging]=useState(null),[status,setStatus]=useState('');
 const active=selectedId===undefined?local:selectedId;
 const drag=useRef(null), focus=useRef(new Map()), inspectorTitle=useRef(null), localSelection=useRef(undefined);
 const setActive=id=>{localSelection.current=id;setLocal(id);onSelect?.(id);};
 const valid=useMemo(()=>validateRows(rows),[rows]);
 const locked=disabled||!valid||typeof onChange!=='function';
 const values=valid?rows:noRows;
 const activeRow=values.find(r=>r.id===active)??null;
 const label=r=>r.kind==='existing'?(sectionLabels?.[r.section]??prettyKey(r.section)):(r.heading.trim()||presets[r.preset].name);
 useEffect(()=>{if(active&&!values.some(r=>r.id===active))setActive(null);},[values,active]);
 useEffect(()=>{
  if(active&&selectedId!==undefined&&localSelection.current!==active){
   inspectorTitle.current?.focus({preventScroll:true});
  }
  localSelection.current=active;
 },[active,selectedId]);
 const announce=message=>setStatus(message);
 const change=(next,message)=>{
  if(locked||next===values)return false;
  if(!validateRows(next)||!sameExisting(values,next)){announce('This edit was not applied. Existing sections were kept.');return false;}
  onChange(next);
  if(message)announce(message);
  return true;
 };
 const move=(id,to)=>{
  const target=values.find(r=>r.id===id);
  if(target&&change(moveRow(values,id,to),`${label(target)} moved.`)){
   setActive(id);
  }
 };
 const add=(kind,to=values.length)=>{
  if(locked||values.length>=structureLimits.rows)return;
  if(!globalThis.crypto?.randomUUID){announce('Open this editor on its secure site to add a section.');return;}
  const item=createPreset(kind,crypto.randomUUID());
  if(!item)return;
  const next=[...values];next.splice(to,0,item);
  if(change(next,`${presets[kind].name} added.`)){setActive(item.id);requestAnimationFrame(()=>focus.current.get(item.id)?.focus());}
 };
 const patch=(key,val)=>{
  if(!activeRow||activeRow.kind!=='preset')return;
  const max=structureLimits[key];
  if(!Number.isInteger(max)||val.length>max)return;
  change(values.map(r=>r.id===active?{...r,[key]:val}:r));
 };
 const remove=()=>{
  if(!activeRow||activeRow.kind!=='preset'||locked)return;
  if(!window.confirm('Remove this preset from the draft structure?'))return;
  const next=values.filter(r=>r.id!==active);
  if(change(next,'Preset removed. Existing page sections were kept.'))setActive(null);
 };
 const start=(event,src)=>{
  if(locked||(src.type==='preset'&&values.length>=structureLimits.rows)){event.preventDefault();return;}
  drag.current=src;setDragging(src);
  event.dataTransfer.effectAllowed=src.type==='preset'?'copy':'move';
  event.dataTransfer.setData('text/plain',src.type==='preset'?'agry-section-preset':'agry-section-row');
 };
 const end=()=>{drag.current=null;setDragging(null);};
 const zone=(index)=><div className={`as-drop${dragging?' as-drop-ready':''}`} aria-hidden="true"
  onDragOver={e=>{if(drag.current&&!locked){e.preventDefault();e.dataTransfer.dropEffect=drag.current.type==='preset'?'copy':'move';}}}
  onDrop={e=>{
   if(!drag.current||locked)return;
   e.preventDefault();const item=drag.current;end();
   if(item.type==='preset')add(item.preset,index);else move(item.id,index);
  }}>{dragging?'Drop here':''}</div>;
 return <section className="as-structure" aria-labelledby={heading}>
  <header className="as-title"><div><p>VISUAL PAGE STRUCTURE</p><h2 id={heading}>Arrange sections</h2><span>Move existing sections and add reusable presets. Preview your changes before saving or publishing.</span></div><span className="as-count">{values.length}/{structureLimits.rows} sections</span></header>
  {!valid&&<p role="alert" className="as-error">This draft structure could not be read. Nothing has been changed.</p>}
  <div className="as-layout">
   <aside className="as-side" aria-label="Structure, presets and inspector">
    <section className="as-panel" aria-labelledby={listId}>
     <header><LayoutList size={17} aria-hidden="true"/><h3 id={listId}>Page order</h3></header>
     <p>Drag the dotted handles, or use the up and down buttons.</p>
     {!values.length&&<p className="as-empty">No sections in this draft structure yet.</p>}
     <ol className="as-list">
      {values.map((row,index)=><li key={row.id}>
       {zone(index)}
       <div className={'as-row'+(row.id===active?' as-row-active':'')}>
        <Mini label={`Drag section ${index+1}: ${label(row)}`} className="as-grip" draggable={!locked} disabled={locked} onDragStart={e=>start(e,{type:'row',id:row.id})} onDragEnd={end}><GripVertical size={17}/></Mini>
        <button type="button" className="as-select-row" aria-pressed={row.id===active} ref={el=>{if(el)focus.current.set(row.id,el);else focus.current.delete(row.id);}} onClick={()=>setActive(row.id)}>
         <strong>{label(row)}</strong><span>{row.kind==='existing'?'Existing page section':presets[row.preset].name+' preset'}</span>
        </button>
        <div className="as-row-buttons">
         <Mini label={`Move section ${index+1} up`} disabled={locked||index===0} onClick={()=>move(row.id,index-1)}><ArrowUp size={15}/></Mini>
         <Mini label={`Move section ${index+1} down`} disabled={locked||index===values.length-1} onClick={()=>move(row.id,index+2)}><ArrowDown size={15}/></Mini>
        </div>
       </div>
      </li>)}
     </ol>
     {zone(values.length)}
    </section>
    <section className="as-panel" aria-label="Reusable presets">
     <header><Layers3 size={17} aria-hidden="true"/><h3>Reusable presets</h3></header>
     <p>Drag a preset into the page order or use its Add button.</p>
     <ul className="as-palette">{Object.entries(presets).map(([kind,p])=>{
      const Icon=icons[kind];const off=locked||values.length>=structureLimits.rows;
      return <li key={kind}><Mini label={'Drag '+p.name+' preset'} className="as-grip" draggable={!off} disabled={off} onDragStart={e=>start(e,{type:'preset',preset:kind})} onDragEnd={end}><GripVertical size={15}/></Mini>
       <span className="as-palette-label"><Icon size={16} aria-hidden="true"/><span><strong>{p.name}</strong><small>{p.tip}</small></span></span>
       <Mini label={'Add '+p.name+' preset'} disabled={off} onClick={()=>{const selected=values.findIndex(r=>r.id===active);add(kind,selected<0?values.length:selected+1);}}><Plus size={17}/></Mini></li>;
     })}</ul>
    </section>
    <section className="as-panel as-inspect" aria-labelledby={inspector}>
     <header><h3 id={inspector} ref={inspectorTitle} tabIndex={-1}>Section inspector</h3></header>
     {!activeRow?<p>Select a section to inspect it.</p>:activeRow.kind==='existing'?
       <><strong>{label(activeRow)}</strong><p>This existing section stays part of the page. You can move it in the page order.</p>{typeof renderExistingInspector==='function'?renderExistingInspector(activeRow.section):<p>Edit its content in the section editor.</p>}</>:
       <><p>Editing {presets[activeRow.preset].name.toLowerCase()} preset</p>
        <label>Heading<input value={activeRow.heading} maxLength={structureLimits.heading} disabled={locked} onChange={e=>patch('heading',e.target.value)}/></label>
        <label>{presets[activeRow.preset].bodyLabel}<textarea rows={3} value={activeRow.body} maxLength={structureLimits.body} disabled={locked} onChange={e=>patch('body',e.target.value)}/></label>
        <label>{presets[activeRow.preset].detailLabel}<textarea rows={3} value={activeRow.detail} maxLength={structureLimits.detail} disabled={locked} onChange={e=>patch('detail',e.target.value)}/></label>
        <button type="button" className="as-remove" disabled={locked} onClick={remove}><Trash2 size={16} aria-hidden="true"/>Remove this preset</button>
       </>}
    </section>
    <p className="as-status" role="status" aria-live="polite">{status}</p>
   </aside>
   <section className="as-preview" aria-label="Draft website preview">
    <div className="as-preview-head"><strong>Website preview</strong><span>Private draft</span></div>
    <div className="as-preview-content">{preview??<p>Preview is not available for this page.</p>}</div>
   </section>
  </div>
 </section>;
}
export {SectionStructure};
