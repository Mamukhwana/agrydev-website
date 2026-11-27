// Creates a candidate artifact only. This script does not deploy or use secrets.
import {readFile, writeFile, cp, mkdir} from 'node:fs/promises';
import {resolve, join} from 'node:path';
const target=process.argv[2];
if(!target||process.argv.length!==3)throw Error('Pass one new output directory.');
const out=resolve(target);
const html=await readFile('dist/admin.html','utf8');
if(!html.includes("connect-src 'self';")||!html.includes('src="/assets/')){
  throw Error('Build the opted-in owner cookie mode before packaging.');
}
await mkdir(out,{recursive:false});
await cp('dist/assets',join(out,'assets'),{recursive:true});
for(const route of ['login','dashboard']){
  await mkdir(join(out,route));
  await writeFile(join(out,route,'index.html'),html);
}
await cp('edge/_worker.js',join(out,'_worker.js'));
await writeFile(join(out,'_redirects'),'/ https://mamukhwana.github.io/agrydev-website/ 302\n');
