const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict');
const html=fs.readFileSync('dist/web/index.html','utf8'),file='dist/web'+html.match(/src="([^"]+\.js)"/)[1],b=fs.readFileSync(file,'utf8');
const a=b.indexOf('items:{type:Array,required:!0}');assert.ok(a>=0);
const m=b.match(/function [A-Za-z0-9_$]+\([^)]*\)\{const [A-Za-z0-9_$]+=new Array\([A-Za-z0-9_$]+\)\.fill\(0\);return [A-Za-z0-9_$]+\.map/);assert.ok(m);
const text='BUNDLE='+file+'\nSHA='+crypto.createHash('sha256').update(b).digest('hex')+'\n'+b.slice(a-55,a+100)+'\n'+b.slice(m.index,m.index+310)+'\n';fs.writeFileSync('D:/tmp/b05-sr13-bundle.txt',text);console.log(text);
