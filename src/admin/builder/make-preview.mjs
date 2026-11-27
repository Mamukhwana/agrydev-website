import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
const path=new URL('./preview.mjs',import.meta.url);
const js=(await readFile(path,'utf8')).replaceAll('export function ','function ').trimEnd()+`
window.addEventListener('message',event=>{
  const m=event.data;
  if(event.source!==window.parent||event.origin!==new URL(location.href).origin||
     !m||m.kind!=='agry-builder-preview.v1'||typeof m.html!=='string'||typeof m.css!=='string'||
     m.html.length>16000||m.css.length>16000) return;
  const template=document.createElement('template');
  template.innerHTML=sanitizePreviewHtml(m.html,document);
  document.body.replaceChildren(template.content);
  const css=document.querySelector('link');
  css.href='data:text/css;charset=utf-8,'+encodeURIComponent(base+'\\n'+m.css);
});
`;
const hash=createHash('sha256').update(js).digest('base64');
const html=`<!doctype html>
<html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow,noarchive">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src data:; img-src data:; base-uri 'none'; form-action 'none'; frame-src 'none'; object-src 'none'">
<title>Isolated layout preview</title><link rel="stylesheet"><script>${js}</script></head><body></body></html>
`;
await writeFile(new URL('./builder-preview.html',import.meta.url),html);
console.log('Trusted preview renderer hash: sha256-'+hash);
