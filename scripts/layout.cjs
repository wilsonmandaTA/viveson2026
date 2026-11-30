// Generated HTML is committed so GitHub Pages needs no Node build step.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const header=fs.readFileSync(path.join(root,'templates/header.html'),'utf8').trimEnd();
const footer=fs.readFileSync(path.join(root,'templates/footer.html'),'utf8').trimEnd();
let stale=false;
for(const name of ['index','about','services','solutions','blog','contact']){
  const file=path.join(root,name+'.html');
  const before=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  const activeHeader=header.replace(new RegExp(`href="${name}\\.html"`,'g'),`href="${name}.html" aria-current="page"`);
  const after=before.replace(/    <header[\s\S]*?(?=    <main)/,activeHeader+'\n\n')
    .replace(/    <footer[\s\S]*?<\/footer>/,footer);
  if(before!==after){stale=true;if(!process.argv.includes('--check'))fs.writeFileSync(file,after);else console.error(name+'.html needs npm run build');}
}
if(stale&&process.argv.includes('--check'))process.exitCode=1;
