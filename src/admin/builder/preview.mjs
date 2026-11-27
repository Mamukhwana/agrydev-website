const allowed=new Set('article aside section header footer main nav div span p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd table caption thead tbody tfoot tr th td strong em b i u s mark small sub sup code pre blockquote figure figcaption details summary hr br img'.split(' '));
const drop=new Set('script style link meta base iframe frame object embed portal audio video source track canvas svg math form input button textarea select option template noscript'.split(' '));
const attr=new Set(['class','id','title','alt','lang','dir','role','colspan','rowspan','scope','width','height','open']);
const image=/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
export function sanitizePreviewHtml(input,doc=document){
 const source=doc.createElement('template');
 const clean=doc.createElement('template');
 // Template contents are inert and never mounted in the parent DOM.
 source.innerHTML=input;
 let count=0;
 const copy=(nodes,dest,depth)=>{
  if(depth>40)return;
  for(const node of nodes){
   if(++count>1200)return;
   if(node.nodeType===3){dest.append(doc.createTextNode(node.textContent));continue;}
   if(node.nodeType!==1)continue;
   const name=node.localName.toLowerCase();
   if(drop.has(name))continue;
   if(!allowed.has(name)){copy(node.childNodes,dest,depth+1);continue;}
   const safe=doc.createElement(name);
   for(const a of [...node.attributes]){
    if(a.value.length>1024)continue;
    const key=a.name.toLowerCase();
    if(attr.has(key)||/^aria-[a-z-]{1,30}$/.test(key))safe.setAttribute(key,a.value);
   }
   const imgSrc=name==='img'&&node.getAttribute('src');
   // Inline raster only. Links, remote media, href, CSS attributes, forms and events are not copied.
   if(imgSrc&&imgSrc.length<=12000&&image.test(imgSrc))safe.setAttribute('src',imgSrc);
   if(name==='img'&&!safe.hasAttribute('src'))continue;
   dest.append(safe);copy(node.childNodes,safe,depth+1);
  }
 };
 copy(source.content.childNodes,clean.content,0);
 return clean.innerHTML;
}
const base='html{color-scheme:light}body{margin:16px;font:16px/1.5 system-ui,sans-serif;color:#17382b;background:#fff;overflow-wrap:anywhere}img{max-width:100%;height:auto}*{box-sizing:border-box}';
