import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Gera o service worker (sw.js) no build, já com a lista de todos os arquivos
 * do app. Assim o app inteiro fica guardado no celular na primeira visita
 * e passa a abrir sem internet (offline-first).
 */
function pwaPrecache(): Plugin {
  return {
    name: 'pwa-precache',
    apply: 'build',
    generateBundle(_opcoes, bundle) {
      const modelo = readFileSync(resolve(process.cwd(), 'sw.template.js'), 'utf-8');
      const arquivos = [
        ...Object.keys(bundle),
        'manifest.webmanifest',
        'icon.svg',
        'icon-192.png',
        'icon-512.png',
      ];
      const fonte = modelo
        .replace('const ARQUIVOS = [];', `const ARQUIVOS = ${JSON.stringify(arquivos)};`)
        .replace("const VERSAO = 'dev';", `const VERSAO = '${Date.now().toString(36)}';`);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: fonte });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), pwaPrecache()],
});
