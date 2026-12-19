import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],base:'/admin/',build:{outDir:'../public/admin',emptyOutDir:true,chunkSizeWarningLimit:4000},server:{proxy:{'/api':'http://localhost:4000'}}});
