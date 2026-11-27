const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const seqs=[2,5,6,14,15,17,18,19,20,21,22,24,25,32,36,38,41,42,43,47,48,51,57,75,1040];
const ledger=fs.readFileSync('ledger/rules.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);
const base='_intake/extracted/R275_D018/02_现行规则原件_已修正';const files=new Map(),records=[];
for(const seq of [...seqs,4]){const l=ledger.find(r=>r.seq===seq);assert.ok(l);if(!files.has(l.file)){const text=fs.readFileSync(path.join(base,l.file),'utf8');files.set(l.file,{text,data:JSON.parse(text)});}const {text,data}=files.get(l.file);const r=data.find(x=>x.id===l.id);assert.ok(r);const token=JSON.stringify(r.id);const i=text.indexOf(token);const line=text.slice(0,i).split('\n').length;const paragraphs=Array.isArray(r.rule)?r.rule:[r.rule];records.push({seq,file:l.file,line,id:r.id,topic:r.topic,rule:r.rule,sentences:paragraphs.flatMap((p,pi)=>p.split(/(?<=[。；！？])/u).map(s=>s.trim()).filter(Boolean).map((text,si)=>({paragraph:pi+1,sentence:si+1,text}))) });}
assert.equal(records.filter(r=>seqs.includes(r.seq)).length,25);
fs.writeFileSync('D:/tmp/b05-sr12-originals.json',JSON.stringify(records,null,2));
const text=records.map(r=>`SEQ=${r.seq} ${r.file}:${r.line} ${r.id}\n${Array.isArray(r.rule)?r.rule.join('\n'):r.rule}\n`).join('\n');fs.writeFileSync('D:/tmp/b05-sr12-originals.txt',text);console.log(text);
console.log('ORIGINAL_SEQS=25 EXTRA=1 SENTENCES='+records.filter(r=>seqs.includes(r.seq)).reduce((a,r)=>a+r.sentences.length,0));
