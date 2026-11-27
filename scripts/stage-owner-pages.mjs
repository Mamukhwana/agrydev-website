import {cp, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const output=process.argv[2];
if (!output) throw new Error('Pass a new, empty output directory.');
const dest=resolve(output);
await mkdir(dest,{recursive:true});
if((await readdir(dest)).length) throw new Error('Output directory must be empty.');
const html=(await readFile('dist/admin.html','utf8')).replaceAll('./assets/','/assets/');
if (!html.includes('/assets/admin-')) throw new Error('Build the owner admin entry first.');
await mkdir(resolve(dest,'assets'));
const assets=new Set([...html.matchAll(/["']\/assets\/([\w.-]+)["']/g)].map(match=>match[1]));
for (const name of await readdir('dist/assets')) if (/\.woff2$/i.test(name)) assets.add(name);
for (const name of assets) await cp(resolve('dist/assets',name),resolve(dest,'assets',name));
for(const route of ['login','dashboard']){
  await mkdir(resolve(dest,route));
  await writeFile(resolve(dest,route,'index.html'),html);
}
const publicHome='https://mamukhwana.github.io/agrydev-website/';
await writeFile(resolve(dest,'_redirects'),'/ '+publicHome+' 302\n');
await writeFile(resolve(dest,'index.html'),`<!doctype html><html lang="en-ZA"><meta charset="utf-8"><title>AGRYDEV</title><main><a href="${publicHome}">Continue to the AGRYDEV website</a></main></html>\n`);
await writeFile(resolve(dest,'_headers'),`/*
  Cache-Control: no-store
  Content-Security-Policy: frame-ancestors 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  X-Robots-Tag: noindex, nofollow, noarchive
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`);
