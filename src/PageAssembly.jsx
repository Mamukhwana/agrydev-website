import React from 'react';
import './page-assembly.css';
import {normalizeAssembly,defaultRows,sectionLabels} from './page-assembly.mjs';

function Preset({row}){
 const {heading,body,detail,preset}=row;
 return <section className={'assembly-preset assembly-'+preset}>
   <div className="assembly-preset-inner">
    <h2>{heading}</h2>
    {preset==='columns'?<div className="assembly-columns"><p>{body}</p><p>{detail}</p></div>:
     preset==='checklist'?<><p>{body}</p><ul>{detail.split('\n').map(s=>s.trim()).filter(Boolean).map((s,i)=><li key={i}>{s}</li>)}</ul></>:
     <><p>{body}</p>{detail&&<p>{detail}</p>}</>}
   </div>
 </section>;
}
export default function PageAssembly({page,rows,editor,children}){
 const original=React.Children.toArray(children),nodes=new Map(original.map(node=>[node.props?.['data-site-section'],node]));
 const defaults=defaultRows(page);
 if(original.length!==defaults.length||defaults.some(r=>!nodes.has(r.section)))return <>{children}</>;
 const layout=normalizeAssembly(page,rows)||defaults;
 return layout.map(row=>{
  const element=row.kind==='existing'?nodes.get(row.section):<Preset row={row}/>;
  if(!editor)return <React.Fragment key={row.id}>{element}</React.Fragment>;
  return <div key={row.id} className={'assembly-editor-region'+(editor.selectedId===row.id?' assembly-editor-selected':'')} data-assembly-row={row.id}>
    <button className="assembly-edit-marker" type="button" onClick={()=>editor.onSelect(row.id)}
     aria-pressed={editor.selectedId===row.id}>{row.kind==='existing'?'Edit '+sectionLabels[row.section]:'Edit '+(row.heading||'preset')}</button>
    {element}
  </div>;
 });
}
