export const publicWebsite='https://mamukhwana.github.io/agrydev-website/';
export const adminWebsite='https://agrydev-owner-inbox.pages.dev';
export const editablePages=['home','camps','summit','corporate'];
export const isEditionPage=id=>editablePages.includes(id);
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isCmsSlug=s=>typeof s==='string'&&s.length<=80&&slug.test(s);
export function siteLocation(value){
 if(!value||typeof value!=='object')return null;
 if(value.kind==='section'&&isEditionPage(value.page))return {kind:'section',page:value.page};
 if(['page','post'].includes(value.kind)&&isCmsSlug(value.slug))return {kind:value.kind,slug:value.slug};
 return null;
}
