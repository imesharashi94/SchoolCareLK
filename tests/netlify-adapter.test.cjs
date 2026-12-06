const {test}=require('node:test'),assert=require('node:assert/strict');
const {createHandler}=require('../functions/netlify-handler');
const url='https://schoolcare.example/.netlify/functions/schoolcare';
const request=(body,headers={})=>new Request(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)});

test('HTTP transport rejects unsupported, cross-origin, malformed and oversized requests',async()=>{
 let calls=0;const handler=createHandler(()=>{calls++;throw Error('Must not reach backend');});
 assert.equal((await handler(new Request(url))).status,405);
 for(const req of [request({data:{}},{origin:'https://other.example'}),request('{'),request({data:[]}),request({data:{},auth:{uid:'admin'}}),request({data:{}},{'content-type':'text/plain'}),request('x'.repeat(128*1024+1))])assert([400,403].includes((await handler(req)).status));
 assert.equal(calls,0);
});
test('only verified Firebase tokens determine identity and Netlify context determines IP',async()=>{
 let seen,verified;
 const handler=createHandler(()=>({auth:{verifyIdToken:async(token,revoked)=>{verified={token,revoked};return {uid:'student',auth_time:10};}},dispatch:async r=>{seen=r;return {ok:true};}}));
 const response=await handler(request({data:{action:'profile',auth:{uid:'admin'}}},{authorization:'Bearer signed-token','x-forwarded-for':'attacker'}),{ip:'trusted-ip'});
 assert.equal(response.status,200);assert.deepEqual(verified,{token:'signed-token',revoked:true});assert.equal(seen.auth.uid,'student');assert.equal(seen.rawRequest.ip,'trusted-ip');assert.equal(response.headers.get('cache-control'),'no-store');
});
test('invalid tokens fail before dispatch; error details do not expose backend secrets',async()=>{
 let called=false;const handler=createHandler(()=>({auth:{verifyIdToken:async()=>{throw Error('private detail');}},dispatch:async()=>{called=true;}}));
 assert.equal((await handler(request({data:{action:'profile'}},{authorization:'Bearer invalid'}))).status,401);assert.equal(called,false);
 const broken=createHandler(()=>({dispatch:async()=>{throw Error('private key and student data');}}));
 const response=await broken(request({data:{action:'publicInfo'}}));assert.equal(response.status,500);assert.deepEqual(await response.json(),{error:{status:'INTERNAL',message:'internal'}});
 const unconfigured=createHandler(()=>{throw Error('private deployment config');});assert.equal((await unconfigured(request({data:{}}))).status,503);
});
test('public actions receive no invented identity; business errors keep translated reasons',async()=>{
 const handler=createHandler(()=>({dispatch:async r=>{assert.equal(r.auth,null);throw Object.assign(Error('not returned'),{code:'failed-precondition',details:{reason:'approval-pending'}});}}));
 const response=await handler(request({data:{action:'publicInfo'}}));assert.equal(response.status,400);assert.equal((await response.json()).error.details.reason,'approval-pending');
});
test('the deployed entry point fails closed without production credentials or with emulator settings',async()=>{
 const {default:handler}=await import('../netlify/functions/schoolcare.mjs');
 const old=process.env.FIREBASE_AUTH_EMULATOR_HOST;
 try{process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9199';const response=await handler(request({data:{action:'publicInfo'}}));assert.equal(response.status,503);assert.equal((await response.json()).error.status,'UNAVAILABLE');}
 finally{if(old===undefined)delete process.env.FIREBASE_AUTH_EMULATOR_HOST;else process.env.FIREBASE_AUTH_EMULATOR_HOST=old;}
});
