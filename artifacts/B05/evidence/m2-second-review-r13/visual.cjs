const fs=require('fs'),assert=require('assert/strict');
const frozen=fs.readFileSync('sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js','utf8').split(/\r?\n/);const card=fs.readFileSync('src/web/waterfall/WaterfallCard.vue','utf8'),actions=fs.readFileSync('src/web/waterfall/CardActions.vue','utf8'),tokens=JSON.parse(fs.readFileSync('src/web/shell/tokens.json','utf8')).waterfall;
const rules=['.posts-image-type{','.theme--light .posts-image-type{','.posts-image-wh{','.posts-image-actions{'];
for(const r of rules){const i=frozen[65].indexOf(r);assert.ok(i>=0);console.log('FROZEN_L66='+frozen[65].slice(i,frozen[65].indexOf('}',i)+1));}
const path=frozen[2468].match(/mdiRotateRight\s*=\s*["']([^"']+)["']/)?.[1];assert.ok(path);assert.ok(actions.includes(path));console.log('SVG_FROZEN_2469_EQUAL=true');
assert.equal(tokens.cardGapPx,8);assert.equal(tokens.cardRadiusPx,4);assert.equal(tokens.cardBackground,'#dcdcdc');assert.equal(tokens.maskBackground,'rgba(0, 0, 0, .4)');assert.equal(tokens.maskBackgroundLight,'rgba(255, 255, 255, .4)');assert.equal(tokens.maskTextColor,'#fff');
const type=card.match(/\.posts-image-type\s*\{([^}]+)\}/)[1];assert.ok(!/\bcolor\s*:/.test(type));assert.ok(card.includes('background: var(--wf-mask-light)'));
console.log('SOURCE_MASKS_AND_NO_OWN_TEXT_COLOR=true');
const strip=t=>t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:])\/\/[^\n]*/g,'$1');
const isLiteralFree=t=>!(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/.test(strip(t)));
const wrong=card.replace('background: var(--wf-mask-light)','background: var(--wf-mask)');assert.notEqual(wrong,card);assert.ok(isLiteralFree(card)&&isLiteralFree(wrong));
console.log('WRONG_TOKEN_STILL_PASSES_LITERAL_LOCK=true (in-memory only; no source edit)');
console.log('TOKENS='+JSON.stringify(tokens));console.log('VISUAL_PROBE_PASS');
