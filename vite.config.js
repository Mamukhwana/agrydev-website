import { defineConfig,loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_');
  const input={website:fileURLToPath(new URL('./index.html',import.meta.url))};
  const cookies=env.VITE_AGRY_ADMIN_COOKIE_SESSION==='1';
  if(env.VITE_AGRY_ADMIN_ENABLE==='1'){
    if(!cookies&&!/^sb_publishable_[A-Za-z0-9_-]{15,}$/.test(env.VITE_AGRY_ADMIN_PUBLISHABLE_KEY||'')){
      throw new Error('An enabled AGRYDEV admin build needs its Supabase publishable key.');
    }
    input.admin=fileURLToPath(new URL('./admin.html',import.meta.url));
  }
  const plugins=[{name:'agry-owner-cookie-csp',transformIndexHtml(html,context){
    return cookies&&context.path==='/admin.html'
      ? html.replace('connect-src https://qjfjbfwuvwyholifdaon.supabase.co', "connect-src 'self'")
      : html;
  }}];
  return {base:cookies?'/':'./',plugins,build:{rollupOptions:{input}}};
});
