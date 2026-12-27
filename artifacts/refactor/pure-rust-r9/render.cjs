// Run from the repository root. Only create new fixtures under the supplied lab.
const {DatabaseSync} = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const {execFileSync} = require('node:child_process');
const [root, out] = process.argv.slice(2);
const app = path.resolve(root, 'target/release/r275-lab.exe');
const destination = path.resolve(__dirname, out);
fs.mkdirSync(destination);
async function render(name, baseline, ...actions) {
  const cwd = path.resolve(root, out + '-' + name);
  fs.mkdirSync(cwd);
  function run(...args) {
    const raw = execFileSync(app, args, {cwd,encoding:'utf8'});
    console.log(name, args.join(' '), raw.trim().split('\n').at(-1));
  }
  run('seed',path.resolve('src/server/db/migrations'));
  const db = new DatabaseSync(path.join(cwd,'sample.db'));
  db.exec(`INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
    SELECT id,'Y',id,${baseline ? "CASE (id-1)%3 WHEN 0 THEN '800x600' WHEN 1 THEN '600x900' ELSE '900x500' END" : "'192x'||(144+32*(id%4))"},1 FROM work WHERE id<=160;`);
  if (baseline) {
    db.exec(`DELETE FROM similarity_cluster_member;
      INSERT INTO ui_pref(key,value) VALUES ('waterfall_theme','light'),('waterfall_justified_base_width','341');`);
    const square = await sharp({create:{width:80,height:80,channels:3,background:'#c0392b'}}).webp({lossless:true}).toBuffer();
    for(let i=1;i<=40;i++) fs.writeFileSync(path.join(cwd,'covers',i+'.webp'),square);
  }
  if(name==='justified')db.exec("INSERT INTO ui_pref(key,value) VALUES('waterfall_show_reso','true')");
  if(name==='hover')db.exec("INSERT INTO download_deferred(work_id) VALUES (2)");
  if(name==='notices')db.exec(`INSERT INTO artist(id,status) VALUES(2,'confirmed');
    INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Studio 02','current');
    INSERT INTO artist_selection(artist_id) VALUES(2);`);
  if(name==='artists'){
    for(let i=2;i<=13;i++)db.exec(`INSERT INTO artist(id,status) VALUES(${i},'confirmed');
      INSERT INTO artist_name(artist_id,name,kind) VALUES(${i},'Studio ${String(i).padStart(2,'0')}','current');`);
  }
  db.close();
  run('render',name==='accounts'?'viewport=1280x960':'viewport=1280x720',...actions);
  fs.copyFileSync(path.join(cwd,'view.png'),path.join(destination,name+'.png'),fs.constants.COPYFILE_EXCL);
}
(async()=>{
  await render('six',true);
  await render('scrolled',true,'scroll=-500','hover=300,4');
  await render('justified',true,'layout');
  await render('dark',false);
  await render('hover',false,'theme','hover=125,165');
  await render('tiers',false,'theme','hover=125,165','hover=150,238','hover=150,240');
  await render('artists',false,'click=980,32');
  await render('notices',false,'click=1255,374');
  await render('accounts',false,'click=1200,32','hover=950,400','scroll=-350');
})();
