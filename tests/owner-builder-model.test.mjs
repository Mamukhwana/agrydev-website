import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBlock,createRow,emptyBuilderDocument,validateBuilderDocument,relocate,relocateBlock,withRowLayout} from '../src/admin/builder/model.mjs';
test('only exact portable shapes, distinct UUIDs and 12-span layouts are accepted',()=>{
 const doc=emptyBuilderDocument();assert.ok(validateBuilderDocument(doc));
 doc.rows.push(createRow([8,4]));doc.rows[0].columns[1].blocks.push(createBlock('code'));
 assert.ok(validateBuilderDocument(doc));
 const spare=structuredClone(doc);spare.rows[0].columns[1].span=6;assert.equal(validateBuilderDocument(spare),false);
 const dup=structuredClone(doc);dup.rows[0].columns[0].id=dup.rows[0].id;assert.equal(validateBuilderDocument(dup),false);
 const unknown=structuredClone(doc);unknown.rows[0].columns[1].blocks[0].js='unsupported';assert.equal(validateBuilderDocument(unknown),false);
});
test('moves keep type/content and never mutate original',()=>{
 const one=createRow([6,6]),two=createRow();const head=createBlock('heading');
 Object.assign(head,{text:'Heading'});
 one.columns[0].blocks.push(head,createBlock('text'));
 const doc={version:1,rows:[one,two]};
 const next=relocateBlock(doc,head.id,one.columns[1].id,0);
 assert.equal(next.rows[0].columns[1].blocks[0].text,'Heading'); assert.equal(one.columns[0].blocks.length,2);
 assert.ok(validateBuilderDocument(next)); assert.deepEqual(relocate([one,two],1,0),[two,one]);
 assert.equal(relocateBlock(doc,head.id,one.columns[0].id,2).rows[0].columns[0].blocks[1].id,head.id);
});
test('shrinking columns preserves every block and refuses an overflowing merge',()=>{
 const r=createRow([6,6]);r.columns[0].blocks.push(createBlock('heading'));r.columns[1].blocks.push(createBlock('code'));
 const merged=withRowLayout(r,[12]);assert.equal(merged.columns[0].blocks.length,2);assert.equal(r.columns.length,2);
 for(let n=0;n<11;n++)r.columns[1].blocks.push(createBlock('text'));
 assert.equal(withRowLayout(r,[12]),null);
});
test('UTF-8 size budget and per-field bounds hold',()=>{
 const r=createRow([12]);r.columns[0].blocks.push({...createBlock('text'),text:'x'.repeat(10001)});
 assert.equal(validateBuilderDocument({version:1,rows:[r]}),false);
 const big=createRow([6,6]);for(let i=0;i<8;i++)big.columns[i%2].blocks.push({...createBlock('code'),html:'é'.repeat(16000),css:''});
 assert.equal(validateBuilderDocument({version:1,rows:[big]}),false);
});
