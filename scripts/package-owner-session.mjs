// Creates a candidate artifact only. This script does not deploy or use secrets.
import {readFile, writeFile, cp, mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
import {publicOrigin,publicWebsite} from '../src/domains.mjs';
import {resolve, join} from 'node:path';
const target=process.argv[2];
if(!target||process.argv.length!==3)throw Error('Pass one new output directory.');
const out=resolve(target);
const html=await readFile('dist/admin.html','utf8');
if(!html.includes("connect-src 'self'")||!html.includes('src="/assets/')){
  throw Error('Build the opted-in owner cookie mode before packaging.');
}
await mkdir(out,{recursive:false});
const assembly=process.env.VITE_AGRY_OWNER_ASSEMBLY_ENABLE==='1';
if(assembly){await mkdir(join(out,'page-preview'));await cp('dist/page-preview.html',join(out,'page-preview','index.html'));}
const builder=process.env.VITE_AGRY_OWNER_LAYOUT_ENABLE==='1';
if(builder)await cp('src/admin/builder/builder-preview.html',join(out,'builder-preview.html'));
await cp('dist/assets',join(out,'assets'),{recursive:true});
for(const route of ['login','dashboard','site']){
  await mkdir(join(out,route));
  await writeFile(join(out,route,'index.html'),route==='site'
    ?html.replace("worker-src 'none'", "worker-src 'none'; frame-src "+publicOrigin)
    :(builder||assembly)?html.replace("worker-src 'none'", "worker-src 'none'; frame-src 'self'"):html);
}
await build({entryPoints:['edge/_worker.js'],outfile:join(out,'_worker.js'),bundle:true,format:'esm',platform:'browser'});
await writeFile(join(out,'_redirects'),'/ '+publicWebsite+' 302\n');
