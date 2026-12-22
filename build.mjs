// Empaqueta todo el juego en un solo index.html (funciona sin internet y sin servidor).
import esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';

const pack = (js, out) => {
  const html = readFileSync('src/index.html', 'utf8')
    .replace('<!--CSS-->', () => `<style>${readFileSync('src/style.css', 'utf8')}\n${readFileSync('src/nat.css', 'utf8')}</style>`)
    .replace('<!--JS-->', () => `<script type="module">\n${js.replaceAll('</script', '<\\/script')}</script>`);
  writeFileSync(out, html);
  console.log(`${out}  ${(html.length / 1024).toFixed(0)} KB`);
};
// index.html = pruebas y artefacto; web/index.html = la versión pública, sin panel de pruebas
const opts = (out, prod) => ({ entryPoints: ['src/game.js'], bundle: true, format: 'esm', minify: true, write: false, charset: 'utf8', define: { __PROD__: String(prod) },
  legalComments: 'none', plugins: [{ name: 'html', setup(b) { b.onEnd(r => r.errors.length || pack(r.outputFiles[0].text, out)); } }] });

mkdirSync('web', { recursive: true });

if (process.argv.includes('--watch')) await (await esbuild.context(opts('index.html', false))).watch();
else await Promise.all([esbuild.build(opts('index.html', false)), esbuild.build(opts('web/index.html', true))]);
