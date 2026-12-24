// mismo empaque del juego, con las piezas internas a la mano (no toca el repo)
import { createRequire } from 'module'; import { readFileSync, writeFileSync } from 'fs'; import { pathToFileURL } from 'url';
const R=process.cwd()+'/viejo/'; const esbuild=createRequire('/home/user/nat-one/')('esbuild');
let g=readFileSync(R+'src/game.js','utf8')+`
import { wordmark as _wm, paintDie as _pd, turner as _tr } from './logo.js';
window.__reel={BOSSES,ITEMS,THREE,bossModel,caveArt,iconOf,buildRelic,buildCandle,relicIcon,renderer,postMat,postScene,postCam,rt,scene,BG,paletteOf,wordmark:_wm,paintDie:_pd,turner:_tr,camera,bossList:BOSS_MODELS,iconSize:iconOf,points,top,fireAll:null,makeHeart:buildHeart,buildCoin,geo,dice,DIFFS,opt};`;
const out=await esbuild.build({stdin:{contents:g,resolveDir:R+'src',sourcefile:'game.js',loader:'js'},bundle:true,format:'esm',write:false,charset:'utf8',minify:false,define:{__PROD__:'false'},nodePaths:['/home/user/nat-one/node_modules'],plugins:[{name:'x',setup(b){b.onLoad({filter:/src\/logo\.js$/},()=>({contents:readFileSync(R+'src/logo.js','utf8')+'\nexport { paintDie, turner };',loader:'js'}))}}]});
const js=out.outputFiles[0].text;
const h=readFileSync(R+'src/index.html','utf8').replace('<!--CSS-->',()=>`<style>${readFileSync(R+'src/style.css','utf8')}\n${readFileSync(R+'src/nat.css','utf8')}</style>`).replace('<!--JS-->',()=>`<script type="module">${js.replaceAll('</script','<\\/script')}</script>`);
writeFileSync('stage-old.html',h); 
