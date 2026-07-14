// InvestHub — bitta faylga jamlangan build konfiguratsiyasi
// Ishlatish: npm run build:invest → dist-invest/invest.html
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
    plugins: [react(), viteSingleFile()],
    build: {
        outDir: 'dist-invest',
        rollupOptions: {
            input: 'invest.html',
        },
    },
});
