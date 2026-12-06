const crypto=require('node:crypto');
const {initializeApp,getApps}=require(require.resolve('firebase-admin/app',{paths:[__dirname+'/../functions']}));
const {getAuth}=require(require.resolve('firebase-admin/auth',{paths:[__dirname+'/../functions']}));
const {getFirestore}=require(require.resolve('firebase-admin/firestore',{paths:[__dirname+'/../functions']}));
const project=process.env.SCHOOLCARE_TEST_PROJECT||'demo-schoolcarelk',isolated=project==='demo-schoolcarelk-tests',authHost=isolated?'127.0.0.1:9199':'127.0.0.1:9099',firestoreHost=isolated?'127.0.0.1:8180':'127.0.0.1:8080',functionsHost=isolated?'127.0.0.1:5101':'127.0.0.1:5001',P=require('../functions/policy');
function connect(){
 if(!['demo-schoolcarelk','demo-schoolcarelk-tests'].includes(project)||process.env.FIRESTORE_EMULATOR_HOST!==firestoreHost||process.env.FIREBASE_AUTH_EMULATOR_HOST!==authHost)throw new Error('Only explicit local emulators are permitted for these tests.');
 if(!getApps().length)initializeApp({projectId:project});return {db:getFirestore(),auth:getAuth()};
}
async function seed(){const {db,auth}=connect();const password=crypto.randomBytes(18).toString('base64url');
 const people=[['admin','admin',P.SCHOOL_ID,true],['admin2','admin',P.SCHOOL_ID,false],['student1','student',P.SCHOOL_ID,false],['student2','student','school2',false],['moh','moh',P.SCHOOL_ID,false],['phi','phi',P.SCHOOL_ID,false],['outsider','phi','school2',false],['phm','phm',P.SCHOOL_ID,false],['cpo','cpo',P.SCHOOL_ID,false],['disabled','student',P.SCHOOL_ID,false]];
 for(const [uid,role,schoolId,canManageAdmins]of people){try{await auth.getUser(uid);await auth.updateUser(uid,{password,disabled:uid==='disabled'});}catch{await auth.createUser({uid,email:uid+'@schoolcare-test.invalid',password,displayName:'TEST '+uid,disabled:uid==='disabled'});}
  await db.doc('users/'+uid).set({uid,name:'TEST '+uid,email:uid+'@schoolcare-test.invalid',role,active:uid!=='disabled',approved:role==='student',canManageAdmins,wellbeingAuthorized:uid==='phm',schoolIds:[schoolId],areaIds:[],schoolId:role==='student'?schoolId:'',admissionNo:role==='student'?uid:'',grade:role==='student'?'8':'',createdAt:new Date()});
 }
 await db.doc('system/adminGuard').set({adminUids:['admin','admin2']});
 await db.doc('system/workflows').set({safeguardingApproved:true,wellbeingApproved:true,review:'SYNTHETIC EMULATOR TEST ONLY'});
 await db.doc('schools/'+P.SCHOOL_ID).set({name:'TEST School',areaId:P.AREA_ID,active:true,routing:{physical:'phi',emotional:'phm',safeguarding:'cpo'}});
 await db.doc('schools/school2').set({name:'TEST School Two',areaId:'area2',active:true,routing:{physical:'outsider',emotional:'',safeguarding:''}});
 return {password,people:people.map(([uid])=>({uid,email:uid+'@schoolcare-test.invalid'}))};
}
async function token(uid,password){return emailToken(uid+'@schoolcare-test.invalid',password);}
async function emailToken(email,password){const response=await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=test`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});const result=await response.json();if(!response.ok)throw new Error(result.error?.message);return result.idToken;}
async function call(action,data={},idToken){const netlify=process.env.SCHOOLCARE_TEST_TRANSPORT==='netlify';if(netlify&&!isolated)throw Error('Netlify tests require isolated emulators');const response=await fetch(netlify?'http://127.0.0.1:4183/.netlify/functions/schoolcare':`http://${functionsHost}/${project}/asia-south1/schoolcare`,{method:'POST',headers:{'Content-Type':'application/json',...(idToken?{Authorization:'Bearer '+idToken}:{})},body:JSON.stringify({data:{action,...data}})});const r=await response.json();if(r.error)throw Object.assign(new Error(r.error.message),{code:r.error.status,details:r.error.details});return r.result;}
async function customToken(customToken){const r=await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=test`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:customToken,returnSecureToken:true})});const data=await r.json();if(!data.idToken)throw new Error('Test custom-token login failed');return data.idToken;}
module.exports={connect,seed,token,emailToken,call,customToken,project,schoolId:P.SCHOOL_ID,areaId:P.AREA_ID};
