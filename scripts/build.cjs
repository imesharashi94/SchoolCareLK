const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist');
// dist is generated output. Rebuild it from the explicit static allowlist to avoid stale files.
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','css','js','assets'])fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true});
console.log('Static site built in dist/. Backend code, configuration, tests and credentials are excluded.');
