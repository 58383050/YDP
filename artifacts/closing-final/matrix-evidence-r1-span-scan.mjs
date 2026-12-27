import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { parse } = require('@babel/parser');
const commands = JSON.parse(fs.readFileSync('artifacts/closing-final/matrix-evidence-r1-commands.json','utf8'));
const out = {};
const isStatement = callee => {
  if (callee?.type === 'Identifier') return /^(?:it|test(?:[A-Z]\w*)?)$/.test(callee.name);
  return callee?.type === 'MemberExpression' && ['skip','only','todo','describe','fixme','fail'].includes(callee.property?.name)
    && (isStatement(callee.object) || callee.object?.property?.name === 'describe');
};
for (const file of [...commands.node,...commands.playwright]) {
  const code=fs.readFileSync(file,'utf8');
  try {
    const root=parse(code,{sourceType:'unambiguous',plugins:file.endsWith('.ts') ? ['typescript'] : []});
    const calls=[];
    const inspect=node=>{
      if (!node || typeof node !== 'object') return;
      if (node.type === 'CallExpression' && isStatement(node.callee)) {
        const title=node.arguments[0];
        const fn=node.arguments.at(-1);
        if (title && ['StringLiteral','TemplateLiteral'].includes(title.type)
            && fn && ['ArrowFunctionExpression','FunctionExpression'].includes(fn.type)) {
          calls.push({start:node.loc.start.line,end:node.loc.end.line,
            name:title.type==='StringLiteral'?title.value:(title.expressions.length ? null : title.quasis[0].value.cooked)});
        }
      }
      for (const [key,value] of Object.entries(node)) {
        if (['loc','tokens','comments','extra'].includes(key)) continue;
        if (Array.isArray(value)) value.forEach(inspect);
        else if (value?.type) inspect(value);
      }
    };
    inspect(root);
    out[file]={calls};
  } catch(error) { out[file]={parse_error:error.message,calls:[]}; }
}
fs.writeFileSync('artifacts/closing-final/matrix-evidence-r1-test-spans.json',JSON.stringify(out,null,2)+'\n');
console.log('files='+Object.keys(out).length,'errors='+Object.values(out).filter(entry=>entry.parse_error).length);
