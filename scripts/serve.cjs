const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const rel=pathname==='/'?'index.html':decodeURIComponent(pathname.slice(1));
 if(!['index.html'].includes(rel)&&!['js/','css/','assets/'].some(p=>rel.startsWith(p))){res.writeHead(404).end();return;}
 const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg'})[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
}).listen(4173,'127.0.0.1',()=>console.log('Local preview: http://127.0.0.1:4173 — Firebase emulators only.'));
