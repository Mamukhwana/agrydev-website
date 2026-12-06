import { defineConfig, loadEnv } from 'vite';
import { configuredOwnerOrigin } from './src/admin/current-page.mjs';
import { ownerEntryPages } from './scripts/owner-entry-pages.mjs';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_AGRY_OWNER_ORIGIN');
  return {
    base: './',
    plugins: [ownerEntryPages(configuredOwnerOrigin(env.VITE_AGRY_OWNER_ORIGIN))],
  };
});
