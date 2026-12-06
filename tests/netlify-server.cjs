// Test-only host for the actual Netlify adapter, with real isolated Firebase emulators.
const http=require('node:http');
const H=require('./helpers.cjs');
if(H.project!=='demo-schoolcarelk-tests')throw Error('Use isolated test emulators only');
const {auth}=H.connect();
const {dispatch}=require('../functions/service');
const handle=require('../functions/netlify-handler').createHandler(()=>({auth,dispatch}));
http.createServer(async(req,res)=>{
 try{
  let response;
  if(req.url==='/.netlify/functions/schoolcare'){
   const request=new Request('http://127.0.0.1:4183'+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:req,duplex:'half'}:{})});
   response=await handle(request,{ip:'127.0.0.1'});
  }else response=await fetch('http://127.0.0.1:4173'+req.url);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(500).end();}
}).listen(4183,'127.0.0.1',()=>console.log('Netlify adapter test host: http://127.0.0.1:4183 (isolated emulators only)'));
