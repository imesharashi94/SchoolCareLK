'use strict';
// HTTP adapter only. All application permissions remain in service.js and policy.js.
const MAX_BODY_BYTES = 128 * 1024;
const codes = {
  'invalid-argument':400, 'unauthenticated':401, 'permission-denied':403,
  'failed-precondition':400, 'already-exists':409, 'resource-exhausted':429,
  'aborted':409, 'unavailable':503
};
function json(status,value,extra={}) {
  return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
}
function failure(code,details) {
  const safeCode=Object.hasOwn(codes,code)?code:'internal';
  return json(codes[safeCode]||500,{error:{status:safeCode.replaceAll('-','_').toUpperCase(),message:safeCode,...(safeCode!=='internal'&&details?{details}:{})}});
}
function createHandler(loadServices) {
  return async (request,context={})=>{
    if(request.method!=='POST')return json(405,{error:{status:'INVALID_ARGUMENT',message:'POST required'}},{Allow:'POST'});
    const origin=request.headers.get('origin');
    if(origin && origin!==new URL(request.url).origin)return failure('permission-denied');
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return failure('invalid-argument');
    if(Number(request.headers.get('content-length'))>MAX_BODY_BYTES)return failure('invalid-argument');
    try {
      // Bound the streamed body too; Content-Length is not trusted.
      const reader=request.body?.getReader();if(!reader)return failure('invalid-argument');
      const chunks=[];let size=0;
      while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY_BYTES){await reader.cancel();return failure('invalid-argument');}chunks.push(Buffer.from(value));}
      let payload;try{payload=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return failure('invalid-argument');}
      if(!payload || typeof payload!=='object' || Array.isArray(payload) || Object.keys(payload).some(k=>k!=='data') || !payload.data || typeof payload.data!=='object' || Array.isArray(payload.data))return failure('invalid-argument');
      let runtime;try{runtime=await loadServices();}catch{return failure('unavailable');}
      let identity=null;
      const authorization=request.headers.get('authorization');
      if(authorization){
        const token=authorization.match(/^Bearer ([^\s]+)$/i)?.[1];if(!token || token.length>16384)return failure('unauthenticated');
        try{const decoded=await runtime.auth.verifyIdToken(token,true);identity={uid:decoded.uid,token:decoded};}catch{return failure('unauthenticated');}
      }
      // context.ip is supplied by Netlify; never trust a caller's forwarded-IP header.
      const result=await runtime.dispatch({data:payload.data,auth:identity,rawRequest:{ip:context.ip||'unknown'}});
      return json(200,{result});
    }catch(err){return failure(err.code,err.details);}
  };
}
module.exports={createHandler};
