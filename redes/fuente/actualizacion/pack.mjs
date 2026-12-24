// mismo empaque del juego, con las piezas internas a la mano (no toca el repo)
import { createRequire } from 'module'; import { readFileSync, writeFileSync } from 'fs'; import { pathToFileURL } from 'url';
const R='/home/user/nat-one/'; const esbuild=createRequire(R)('esbuild');
let g=readFileSync(R+'src/game.js','utf8')+`
import { wordmark as _wm, paintDie as _pd, turner as _tr } from './logo.js';
import {buildFlask as _bf,buildTome as _bt,BREWS as _br,TOMES as _to,DIE_SKIN as _ds} from './alchemy.js';
import {ROSTER as _ro} from './roster.js';
window.__reel={buildFlask:_bf,buildTome:_bt,BREWS:_br,TOMES:_to,DIE_SKIN:_ds,enchLook,dieMat,ROSTER:_ro,BOSSES,ITEMS,THREE,bossModel,caveArt,iconOf,buildRelic,buildCandle,relicIcon,renderer,postMat,postScene,postCam,rt,scene,BG,paletteOf,wordmark:_wm,paintDie:_pd,turner:_tr,camera,bossList:BOSS_MODELS,iconSize:iconOf,points,top,fireAll:null,makeHeart:buildHeart,buildCoin,geo,dice,DIFFS,opt};`;
const out=await esbuild.build({stdin:{contents:g,resolveDir:R+'src',sourcefile:'game.js',loader:'js'},bundle:true,format:'esm',write:false,charset:'utf8',minify:false,define:{__PROD__:'false'},plugins:[{name:'x',setup(b){b.onLoad({filter:/src\/foes2\.js$/},()=>({contents:readFileSync(R+'src/foes2.js','utf8').replace('export const NEW_FOES = {',m=>m+'\n'+readFileSync('armadura.js','utf8')),loader:'js'}));
b.onLoad({filter:/src\/roster\.js$/},()=>({contents:readFileSync(R+'src/roster.js','utf8').replace('export const ROSTER = {',m=>m+"\n  armadura: foe('Armadura Poseída', [4, 7], ['iman'], 1, [0.7, 0.8], [70, 1000, 40, 0.5, 0.9, 0.8], 'liche', 'bruma', '0c1220 1c2c48 3c5a7c a0ffd8 9ab0ff', '', ''),"),loader:'js'}));
b.onLoad({filter:/src\/logo\.js$/},()=>({contents:readFileSync(R+'src/logo.js','utf8')+'\nexport { paintDie, turner };',loader:'js'}))}}]});
const js=out.outputFiles[0].text;
const h=readFileSync(R+'src/index.html','utf8').replace('<!--CSS-->',()=>`<style>${readFileSync(R+'src/style.css','utf8')}\n${readFileSync(R+'src/nat.css','utf8')}</style>`).replace('<!--JS-->',()=>`<script type="module">${js.replaceAll('</script','<\\/script')}</script>`);
writeFileSync('stage.html',h); 
