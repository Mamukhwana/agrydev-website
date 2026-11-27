import { defineConfig,loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_');
  const input={website:fileURLToPath(new URL('./index.html',import.meta.url))};
  const cookies=env.VITE_AGRY_ADMIN_COOKIE_SESSION==='1';
  const attach=env.VITE_AGRY_ADMIN_SDK_ATTACH==='1';
  if(cookies&&attach)throw Error('Choose either direct cookie mode or SDK attach mode.');
  if(env.VITE_AGRY_ADMIN_ENABLE==='1'){
    if(!cookies&&!/^sb_publishable_[A-Za-z0-9_-]{15,}$/.test(env.VITE_AGRY_ADMIN_PUBLISHABLE_KEY||'')){
      throw new Error('An enabled AGRYDEV admin build needs its Supabase publishable key.');
    }
    input.admin=fileURLToPath(new URL('./admin.html',import.meta.url));
    if(env.VITE_AGRY_OWNER_ASSEMBLY_ENABLE==='1') input.pagePreview=fileURLToPath(new URL('./page-preview.html',import.meta.url));
  }
  const media=(cookies||attach)&&env.VITE_AGRY_OWNER_MEDIA_ENABLE==='1';
  const plugins=[{name:'agry-owner-cookie-csp',transformIndexHtml(html,context){
    if(context.path!=='/admin.html')return html;
    if(media)html=html.replace("img-src 'self' data:","img-src 'self' data: blob:");
    if(cookies)return html.replace('connect-src https://qjfjbfwuvwyholifdaon.supabase.co', "connect-src 'self'");
    if(attach)return html.replace('connect-src https://qjfjbfwuvwyholifdaon.supabase.co', "connect-src 'self' https://qjfjbfwuvwyholifdaon.supabase.co");
    return html;
  }}];
  return {base:cookies||attach?'/':'./',plugins,build:{rollupOptions:{input}}};
});
