// Empaqueta todo el juego en un solo index.html (funciona sin internet y sin servidor).
import esbuild from 'esbuild';
import { readFileSync, writeFileSync } from 'fs';

const pack = js => {
  const html = readFileSync('src/index.html', 'utf8')
    .replace('<!--CSS-->', () => `<style>${readFileSync('src/style.css', 'utf8')}\n${readFileSync('src/nat.css', 'utf8')}</style>`)
    .replace('<!--JS-->', () => `<script type="module">\n${js.replaceAll('</script', '<\\/script')}</script>`);
  writeFileSync('index.html', html);
  console.log(`index.html  ${(html.length / 1024).toFixed(0)} KB`);
};
const opts = { entryPoints: ['src/game.js'], bundle: true, format: 'esm', minify: true, write: false, charset: 'utf8',
  plugins: [{ name: 'html', setup(b) { b.onEnd(r => r.errors.length || pack(r.outputFiles[0].text)); } }] };

if (process.argv.includes('--watch')) await (await esbuild.context(opts)).watch();
else await esbuild.build(opts);
