/* Sample administrator for localhost demo emulators only. Never deployed to the frontend. */
const crypto=require('node:crypto');
const project='demo-schoolcarelk',email='admin@test.com',password='1234567890',uid='demo-admin';
function localEnvironment(){
 for(const key of ['GCLOUD_PROJECT','GOOGLE_CLOUD_PROJECT'])if(process.env[key]&&process.env[key]!==project)throw new Error('Refusing a non-demo project environment.');
 for(const [key,value]of Object.entries({FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099'})){
  if(process.env[key]&&process.env[key]!==value)throw new Error('Refusing a non-local emulator host.');
  process.env[key]=value;
 }
}
async function setupLocal({reset=false}={}){
 localEnvironment();
 for(const url of ['http://127.0.0.1:8080/','http://127.0.0.1:9099/','http://127.0.0.1:5001/'])await fetch(url,{signal:AbortSignal.timeout(4000)});
 if(reset){
  for(const url of [`http://127.0.0.1:8080/emulator/v1/projects/${project}/databases/(default)/documents`,`http://127.0.0.1:9099/emulator/v1/projects/${project}/accounts`]){
   const r=await fetch(url,{method:'DELETE',signal:AbortSignal.timeout(30000)});if(!r.ok)throw new Error('Demo emulator reset failed');
  }
 }
 const {initializeApp,deleteApp}=require(require.resolve('firebase-admin/app',{paths:[__dirname+'/../functions']}));
 const {getAuth}=require(require.resolve('firebase-admin/auth',{paths:[__dirname+'/../functions']}));
 const {getFirestore,FieldValue}=require(require.resolve('firebase-admin/firestore',{paths:[__dirname+'/../functions']}));
 const P=require('../functions/policy');
 const app=initializeApp({projectId:project},'local-setup-'+crypto.randomUUID()),db=getFirestore(app),auth=getAuth(app);
 try{
  try{await auth.getUser(uid);await auth.updateUser(uid,{email,password,displayName:'School Administrator',disabled:false});}
  catch(e){if(e.code!=='auth/user-not-found')throw e;await auth.createUser({uid,email,password,displayName:'School Administrator'});}
  await db.doc('users/'+uid).set({uid,email,name:'School Administrator',role:'admin',active:true,canManageAdmins:true,wellbeingAuthorized:false,authNotBefore:0,schoolId:P.SCHOOL_ID,schoolIds:[P.SCHOOL_ID],areaIds:[],updatedAt:FieldValue.serverTimestamp()},{merge:true});
  await db.runTransaction(async tx=>{const ref=db.doc('system/adminGuard'),s=await tx.get(ref);tx.set(ref,{adminUids:[...new Set([...(s.data()?.adminUids||[]),uid])],updatedAt:FieldValue.serverTimestamp()},{merge:true});});
  return {project,reset,uid,email,password};
 }finally{await deleteApp(app);}
}
if(require.main===module)setupLocal({reset:process.argv.includes('--reset')}).then(r=>{
 console.log('\nLOCAL DEMO ONLY — '+r.project);
 console.log(r.reset?'All local demo accounts and records were cleared. Only the sample administrator remains.':'Sample administrator is ready. Existing local accounts and records were preserved.');
 console.log('Admin email: '+r.email+'\nAdmin password: '+r.password);
 console.log('\nOpen http://127.0.0.1:4173/. Sign in as admin, add PHIs, and approve registered students. No school setup is needed.');
}).catch(()=>{console.error('Local setup failed. Start the emulators and check local project settings. Production was not contacted.');process.exitCode=1;});
module.exports={setupLocal,localEnvironment};
