import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Code2,Columns3,Eye,GripVertical,LayoutTemplate,Plus,Trash2,X} from 'lucide-react';
import {createBlock,createRow,emptyBuilderDocument,layouts,limits,relocate,relocateBlock,validateBuilderDocument,withRowLayout} from './model.mjs';
import {sanitizePreviewHtml} from './preview.mjs';
import './builder.css';

const defaultValue=emptyBuilderDocument();
const names={heading:'Heading',text:'Text',code:'HTML / CSS'};
const mutation=m=>crypto.randomUUID?m():null;
const layoutsEqual=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const componentMime='application/x-agry-builder-item';
function Mini({label,disabled,onClick,children,dragProps={}}){
 return <button type="button" className="vb-mini" aria-label={label} title={label} disabled={disabled} onClick={onClick} {...dragProps}>{children}</button>;
}
function CodeFrame({html,css,title}){
 const frame=useRef(null);
 const cleaned=useMemo(()=>sanitizePreviewHtml(html),[html]);
 const render=()=>frame.current?.contentWindow?.postMessage({kind:'agry-builder-preview.v1',html:cleaned,css},'*');
 useEffect(render,[cleaned,css]);
 return <iframe ref={frame} title={title} src="/builder-preview.html" sandbox="allow-scripts" referrerPolicy="no-referrer" onLoad={render} loading="lazy" className="vb-frame"/>;
}
function Preview({value,onClose}){
 const [size,setSize]=useState('desktop');
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;el?.showModal();return ()=>el?.close();},[]);
 return <dialog className="vb-preview" ref={ref} onCancel={onClose} aria-labelledby="vb-preview-title">
  <header><div><p>PRIVATE DRAFT</p><h2 id="vb-preview-title">Layout preview</h2></div><Mini label="Close layout preview" onClick={onClose}><X size={19}/></Mini></header>
  <div className="vb-devicebar" role="group" aria-label="Preview size">
   {['desktop','tablet','phone'].map(s=><button key={s} type="button" aria-pressed={s===size} onClick={()=>setSize(s)}>{s[0].toUpperCase()+s.slice(1)}</button>)}
  </div>
  <div className="vb-preview-wrap"><div className={'vb-preview-canvas vb-size-'+size}>
   {!value.rows.length&&<p>No rows yet. Add a row to start the layout.</p>}
   {value.rows.map((r,ri)=><div className="vb-grid" key={r.id}>{r.columns.map((c,ci)=><div key={c.id} className={'vb-preview-col vb-span-'+c.span}>
    {c.blocks.map((b,bi)=> b.type==='heading'?<h3 key={b.id}>{b.text}</h3>:b.type==='text'?<p key={b.id}>{b.text}</p>:<CodeFrame key={b.id} html={b.html} css={b.css} title={`HTML and CSS preview, row ${ri+1}, column ${ci+1}, block ${bi+1}`}/>)}
   </div>)}</div>)}
  </div></div>
 </dialog>;
}
export default function VisualBuilder({value=defaultValue,onChange,disabled=false}){
 const [msg,setMsg]=useState('');
 const [preview,setPreview]=useState(false);
 const [dragging,setDragging]=useState(null);
 const dragItem=useRef(null), previewBtn=useRef(null), root=useRef(null);
 const [codePreview,setCodePreview]=useState(null);
 const valid=useMemo(()=>validateBuilderDocument(value),[value]);
 const locked=disabled||!onChange||!valid;
 const doc=valid?value:defaultValue;
 const say=m=>setMsg(m);
 const update=(next,ok)=>{
  if(locked)return;
  if(!next||!validateBuilderDocument(next)){say('That change exceeds the layout limits. Existing content was kept.');return;}
  if(next===doc)return;
  onChange(next);if(ok)say(ok);
 };
 const alterRows=(rows,m)=>update({...doc,rows},m);
 const byRow=(id,fn,m)=>alterRows(doc.rows.map(r=>r.id===id?fn(r):r),m);
 const byCol=(rid,cid,fn,m)=>byRow(rid,r=>({...r,columns:r.columns.map(c=>c.id===cid?fn(c):c)}),m);
 const byBlock=(rid,cid,bid,fn)=>byCol(rid,cid,c=>({...c,blocks:c.blocks.map(b=>b.id===bid?fn(b):b)}));
 const rm=(kind,label,onRemove)=>{if(window.confirm(`Remove ${label} from this draft layout?`)){onRemove();requestAnimationFrame(()=>root.current?.querySelector('h2')?.focus());}};
 const moveRow=(from,to)=>alterRows(relocate(doc.rows,from,to),'Row moved.');
 const moveCol=(r,from,to)=>byRow(r.id,x=>({...x,columns:relocate(x.columns,from,to)}),'Column moved.');
 const moveBlock=(id,c,at)=>update(relocateBlock(doc,id,c,at),'Block moved.');
 const onDrag=(x)=>({
  draggable:!locked,
  onDragStart:e=>{
   if(locked){e.preventDefault();return;}
   dragItem.current=x;setDragging(x);
   e.dataTransfer.effectAllowed='move';e.dataTransfer.setData(componentMime,x.kind);e.stopPropagation();
  },
  onDragEnd:()=>{dragItem.current=null;setDragging(null);},
 });
 const dropProps=(kind,onDrop,filter=()=>true)=>({
  onDragOver:e=>{const d=dragItem.current;if(!locked&&d?.kind===kind&&filter(d)){e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='move';}},
  onDrop:e=>{
   const d=dragItem.current;
   if(!locked&&d?.kind===kind&&filter(d)){
    e.preventDefault();e.stopPropagation();
    onDrop(d);
    dragItem.current=null;setDragging(null);
   }
  },
 });
 const dropZone=(kind,onDrop,filter,compact=false)=><div className={`vb-drop ${dragging?.kind===kind&&(!filter||filter(dragging))?'vb-drop-active':''} ${compact?'vb-drop-small':''}`} aria-hidden="true" {...dropProps(kind,onDrop,filter)}>{!compact&&<span>Drop {kind} here</span>}</div>;
 const addRow=()=>{const row=mutation(()=>createRow());if(row)alterRows([...doc.rows,row],'Row added.');};
 const closePreview=()=>{setPreview(false);requestAnimationFrame(()=>previewBtn.current?.focus());};
 const total=doc.rows.flatMap(r=>r.columns).reduce((n,c)=>n+c.blocks.length,0);
 return <section className="vb" ref={root} aria-labelledby="vb-heading">
  <header className="vb-head"><div><p className="vb-kicker">DRAFT PAGE LAYOUT</p><h2 id="vb-heading" tabIndex={-1}>Visual builder</h2><p>Arrange rows, columns and blocks. Nothing is published from this preview.</p></div>
   <div className="vb-actions"><button type="button" ref={previewBtn} onClick={()=>setPreview(true)} disabled={!valid}><Eye size={17} aria-hidden="true"/>Preview layout</button><button type="button" className="vb-primary" onClick={addRow} disabled={locked||doc.rows.length>=limits.rows}><Plus size={17} aria-hidden="true"/>Add row</button></div>
  </header>
  <p className="vb-tip">Drag the dotted handles, or use the labelled arrow buttons. Use “Move to column” to move a block to another row or column without dragging.</p>
  {!valid&&<p role="alert" className="vb-error">This draft has an unsupported layout. It can’t be edited here. The original data is unchanged.</p>}
  <p className="vb-status" role="status" aria-live="polite">{msg}</p>
  {doc.rows.length===0&&valid&&<div className="vb-empty"><LayoutTemplate size={31} aria-hidden="true"/><h3>Start with a row</h3><p>Choose a column layout, then add text or a sandboxed HTML and CSS block.</p></div>}
  <div className="vb-rows">
   {doc.rows.map((r,ri)=>{
    const selected=layouts.findIndex(([,spans])=>layoutsEqual(spans,r.columns.map(c=>c.span)));
    return <React.Fragment key={r.id}>
     {dropZone('row',d=>{const from=doc.rows.findIndex(x=>x.id===d.id);moveRow(from,from<ri?ri-1:ri);})}
     <article className="vb-row" aria-label={`Row ${ri+1}`}>
      <header className="vb-row-head"><span className="vb-label"><Mini label={`Drag row ${ri+1}`} disabled={locked} dragProps={onDrag({kind:'row',id:r.id})}><GripVertical size={17}/></Mini><b>Row {ri+1}</b></span>
       <label className="vb-layout"><Columns3 size={16} aria-hidden="true"/><span className="vb-readable">Column layout for row {ri+1}</span><select aria-label={`Column layout for row ${ri+1}`} disabled={locked} value={selected} onChange={e=>{
        const next=withRowLayout(r,layouts[Number(e.target.value)][1]);if(!next){say('That layout would overfill a column. Move some blocks first.');return;}byRow(r.id,()=>next,'Column layout updated.');
       }}>{selected===-1&&<option value={-1} disabled>Custom proportions</option>}{layouts.map(([label],i)=><option value={i} key={label}>{label}</option>)}</select></label>
       <div className="vb-actions"><Mini label={`Move row ${ri+1} up`} onClick={()=>moveRow(ri,ri-1)} disabled={locked||ri===0}><ArrowUp size={16}/></Mini><Mini label={`Move row ${ri+1} down`} onClick={()=>moveRow(ri,ri+1)} disabled={locked||ri===doc.rows.length-1}><ArrowDown size={16}/></Mini><Mini label={`Remove row ${ri+1}`} onClick={()=>rm('row',`row ${ri+1}`,()=>alterRows(doc.rows.filter(x=>x.id!==r.id),'Row removed.'))} disabled={locked}><Trash2 size={16}/></Mini></div>
      </header>
      <div className="vb-grid vb-edit-grid">
       {r.columns.map((c,ci)=>{
        const otherCols=doc.rows.flatMap((row,i)=>row.columns.map((col,j)=>({...col,label:`Row ${i+1}, column ${j+1}`}))).filter(x=>x.id!==c.id);
        const filtered=d=>d.row===r.id&&d.id!==c.id;
        return <section key={c.id} className={`vb-column vb-span-${c.span} ${dragging?.kind==='column'&&filtered(dragging)?'vb-column-target':''}`} aria-label={`Row ${ri+1}, column ${ci+1}`} {...dropProps('column',d=>moveCol(r,r.columns.findIndex(x=>x.id===d.id),ci),filtered)}>
        <div className="vb-column-head"><span className="vb-label"><Mini label={`Drag row ${ri+1} column ${ci+1}`} disabled={locked} dragProps={onDrag({kind:'column',id:c.id,row:r.id})}><GripVertical size={15}/></Mini><b>Column {ci+1}</b><small>{c.span}/12</small></span>
          <div className="vb-actions"><Mini label={`Move row ${ri+1} column ${ci+1} left`} onClick={()=>moveCol(r,ci,ci-1)} disabled={locked||ci===0}><ArrowLeft size={15}/></Mini><Mini label={`Move row ${ri+1} column ${ci+1} right`} onClick={()=>moveCol(r,ci,ci+1)} disabled={locked||ci===r.columns.length-1}><ArrowRight size={15}/></Mini></div>
        </div>
        {c.blocks.map((b,bi)=><React.Fragment key={b.id}>
          {dropZone('block',d=>moveBlock(d.id,c.id,bi))}
          <div className="vb-block" aria-label={`${names[b.type]} block ${bi+1}`}>
           <header><span className="vb-label"><Mini label={`Drag ${names[b.type]} block ${bi+1}`} disabled={locked} dragProps={onDrag({kind:'block',id:b.id})}><GripVertical size={15}/></Mini><b>{names[b.type]}</b></span>
            <div className="vb-actions">
             <Mini label={`Move block ${bi+1} up`} disabled={locked||bi===0} onClick={()=>moveBlock(b.id,c.id,bi-1)}><ArrowUp size={15}/></Mini>
             <Mini label={`Move block ${bi+1} down`} disabled={locked||bi===c.blocks.length-1} onClick={()=>moveBlock(b.id,c.id,bi+2)}><ArrowDown size={15}/></Mini>
             <Mini label={`Remove block ${bi+1}`} disabled={locked} onClick={()=>rm('block',`block ${bi+1}`,()=>byCol(r.id,c.id,x=>({...x,blocks:x.blocks.filter(z=>z.id!==b.id)}),'Block removed.'))}><Trash2 size={15}/></Mini>
            </div>
           </header>
           {b.type==='code'?<div className="vb-form">
            <label>HTML<textarea aria-label="HTML" className="vb-code" rows={4} disabled={locked} value={b.html} maxLength={limits.html} spellCheck={false} onChange={e=>byBlock(r.id,c.id,b.id,x=>({...x,html:e.target.value}))}/></label>
            <label>CSS<textarea aria-label="CSS" className="vb-code" rows={4} disabled={locked} value={b.css} maxLength={limits.css} spellCheck={false} onChange={e=>byBlock(r.id,c.id,b.id,x=>({...x,css:e.target.value}))}/></label>
            <p>Preview only. Scripts, links to other pages, forms and external requests are blocked.</p>
            <button type="button" aria-expanded={codePreview===b.id} onClick={()=>setCodePreview(codePreview===b.id?null:b.id)}><Code2 size={16} aria-hidden="true"/>{codePreview===b.id?'Hide code preview':'Preview code'}</button>
            {codePreview===b.id&&<CodeFrame html={b.html} css={b.css} title="Sandboxed custom HTML and CSS preview"/>}
           </div>:<label className="vb-form">{b.type==='heading'?'Heading text':'Paragraph text'}<textarea aria-label={b.type==='heading'?'Heading text':'Paragraph text'} disabled={locked} rows={b.type==='heading'?2:4} value={b.text} maxLength={limits.text} onChange={e=>byBlock(r.id,c.id,b.id,x=>({...x,text:e.target.value}))}/></label>}
           {otherCols.length>0&&<label className="vb-move">Move block {bi+1} to column<select disabled={locked} value="" onChange={e=>{const dest=otherCols.find(x=>x.id===e.target.value);if(dest)moveBlock(b.id,dest.id,dest.blocks.length);}}><option value="">Choose a column</option>{otherCols.map(x=><option key={x.id} value={x.id} disabled={x.blocks.length>=limits.blocksPerColumn}>{x.label}</option>)}</select></label>}
          </div>
        </React.Fragment>)}
        {dropZone('block',d=>moveBlock(d.id,c.id,c.blocks.length))}
        <div className="vb-add-blocks" aria-label={`Add blocks to row ${ri+1} column ${ci+1}`}>{Object.entries(names).map(([type,name])=><button key={type} type="button" disabled={locked||c.blocks.length>=limits.blocksPerColumn||total>=limits.blocks} onClick={()=>{const block=mutation(()=>createBlock(type));if(block)byCol(r.id,c.id,x=>({...x,blocks:[...x.blocks,block]}),'Block added.');}}><Plus size={15} aria-hidden="true"/>{name}</button>)}</div>
       </section>;})}
      </div>
     </article>
    </React.Fragment>;
   })}
   {doc.rows.length>0&&dropZone('row',d=>moveRow(doc.rows.findIndex(x=>x.id===d.id),doc.rows.length-1))}
  </div>
  {preview&&valid&&<Preview value={doc} onClose={closePreview}/>}
 </section>;
}
