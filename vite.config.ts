import { defineConfig } from 'vite';
export default defineConfig({build:{outDir:'dist-studio',rollupOptions:{input:{lab:'index.html',scenes:'scenes/index.html'}}}});
