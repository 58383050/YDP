// Static inventory only. Never load a spec or invoke the old runner.
const fs = require('node:fs')
const path = require('node:path')
const { parse } = require('@babel/parser')
const dir = 'tests/e2e'
const rows = []
const cases = fs.readFileSync(path.join(__dirname, 'rust-cases.txt'), 'utf8')
  .trim().split(/\r?\n/).map(line => line.split(' '))
const files = fs.readdirSync(dir, { recursive:true }).filter(f => /\.spec\.\w+$/.test(f)).sort()
for (const name of files) {
  const file = path.join(dir,name).replaceAll('\\','/')
  const source = fs.readFileSync(file,'utf8')
  const ast = parse(source, { sourceType:'unambiguous' })
  const visit = (node, insideLoop=false) => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'CallExpression') {
      const method = source.slice(node.callee.start,node.callee.end)
      const [title,...params] = node.arguments
      if (/^test(?:\.(only|skip|fixme|fail))?$/.test(method) && params.some(v=>/FunctionExpression$/.test(v.type))) {
        rows.push({file, line:node.loc.start.line, method, title:source.slice(title.start,title.end),
          dynamic:insideLoop || title.type !== 'StringLiteral', disposition:'保留旧场景，待独立断言核对'})
      }
    }
    const loop = insideLoop || /^For/.test(node.type)
    for(const item of Object.values(node)) visit(item,loop)
  }
  visit(ast.program)
}
function write(name, rows) {
  fs.writeFileSync(path.join(__dirname, name), rows.map(v=>JSON.stringify(v)).join('\n')+'\n')
}
write('scenario-links.jsonl',rows)
console.log({files:files.length, withTest:new Set(rows.map(r=>r.file)).size, calls:rows.length, dynamic:rows.filter(r=>r.dynamic).length, rust:cases.length})

