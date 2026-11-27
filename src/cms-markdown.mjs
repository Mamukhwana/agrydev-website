// Plain Markdown subset only. No HTML, URL, image or inline-script rendering.
export function markdownSegments(source){
 const lines=String(source||'').replace(/\r\n?/g,'\n').split('\n');
 const blocks=[];let para=[],list=null,code=null;
 const paragraph=()=>{if(para.length)blocks.push({type:'paragraph',text:para.join('\n')});para=[];};
 const flushList=()=>{if(list)blocks.push(list);list=null;};
 for(const line of lines){
  if(code){if(/^\s*```\s*$/.test(line)){blocks.push({type:'code',text:code.join('\n')});code=null;}else code.push(line);continue;}
  if(/^\s*```[^\n]*$/.test(line)){paragraph();flushList();code=[];continue;}
  const h=line.match(/^(#{1,6})\s+(.+)$/);
  if(h){paragraph();flushList();blocks.push({type:'heading',level:h[1].length,text:h[2]});continue;}
  const item=line.match(/^\s*(?:([-*+])|(\d+)\.)\s+(.+)$/);
  if(item){paragraph();const ordered=Boolean(item[2]);if(list&&list.ordered!==ordered)flushList();if(!list)list={type:'list',ordered,items:[]};list.items.push(item[3]);continue;}
  if(!line.trim()){paragraph();flushList();continue;}
  flushList();para.push(line);
 }
 paragraph();flushList();if(code)blocks.push({type:'code',text:code.join('\n')});return blocks;
}
