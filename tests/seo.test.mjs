import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seo,safeImage,canonicalFor,tags} from '../src/seo.mjs';
test('settings inherit useful defaults and allow page overrides',()=>{
 const config={site:{name:'New name',description:'Site summary',title:'Homepage title',image:'https://example.org/share.png'},camps:{title:'Camps title'}};
 assert.equal(seo('home',config).title,'Homepage title');
 assert.equal(seo('camps',config).title,'Camps title');
 assert.equal(seo('camps',config).description,'Site summary');
 assert.equal(seo('summit',config).site,'New name');
 assert.equal(seo('post:news',config,{title:'News',excerpt:'Post excerpt'}).description,'Post excerpt');
 assert.equal(seo('camps',config).image,'https://example.org/share.png');
 assert.equal(canonicalFor('camps'),'https://mamukhwana.github.io/agrydev-website/camps/');
 assert.match(canonicalFor('page:example'),/\?page=example$/);
 assert.equal(canonicalFor('missing'),'');
 assert.equal(tags(seo('camps',config)).find(x=>x[2]==='og:title')[3],'Camps title');
});
test('image links allow HTTPS, not credentials, data or markup',()=>{
 for(const v of ['http://example.org/x','https://user@example.org/x','data:image/png,example','https://example.org/"','https://','javascript:foo']){
  assert.equal(safeImage(v),'');
 }
 assert.equal(safeImage('https://example.org/x?a=1&b=2'),'https://example.org/x?a=1&b=2');
});
