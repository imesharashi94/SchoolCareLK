const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const H=require('./helpers.cjs'),{setupLocal}=require('../scripts/setup-local.cjs');
test('interactive setup refuses production and non-local emulator settings',()=>{
 for(const env of [{GCLOUD_PROJECT:'schoolhelthlk'},{FIRESTORE_EMULATOR_HOST:'remote.example:8080'}]){
  const r=spawnSync(process.execPath,['-e',"require('./scripts/setup-local.cjs').localEnvironment()"],{env:{...process.env,...env},encoding:'utf8'});
  assert.notEqual(r.status,0);assert(r.stderr.includes('Refusing'));
 }
});
test('incomplete registration forms do not consume registration attempts',async()=>{
 const {db}=H.connect(),counts=async()=>JSON.stringify((await db.collection('rate_limits').get()).docs.map(d=>[d.id,d.data().count]).sort());
 const before=await counts();
 for(let i=0;i<18;i++)await assert.rejects(()=>H.call('registerStudent',{name:'TEST incomplete',admissionNo:'TEST',password:crypto.randomBytes(12).toString('hex'),grade:''}),e=>e.code==='INVALID_ARGUMENT');
 assert.equal(await counts(),before);
});
test('registration works without school setup and rate limiting remains enforced',async()=>{
 const {db,auth}=H.connect(),beforeUsers=(await db.collection('users').get()).docs.map(d=>d.id);
 const fixture=await setupLocal();
 for(const uid of beforeUsers)assert((await db.doc('users/'+uid).get()).exists);
 const oldRates=await db.collection('rate_limits').get();for(const r of oldRates.docs)await r.ref.delete();
 const admissionNo='REG-'+crypto.randomUUID().slice(0,8),data={name:'TEST Simple Registration',admissionNo,password:crypto.randomBytes(18).toString('base64url'),grade:'8'};
 try{
  assert((await H.call('registerStudent',data)).token);
  for(let i=1;i<15;i++)await assert.rejects(()=>H.call('registerStudent',data),e=>e.code==='ALREADY_EXISTS');
  await assert.rejects(()=>H.call('registerStudent',data),e=>e.code==='RESOURCE_EXHAUSTED'&&e.details.retryAfterSeconds>0&&e.details.retryAfterSeconds<=3600);
 }finally{
  const rates=await db.collection('rate_limits').get();for(const r of rates.docs)await r.ref.delete();
 }
 const users=await db.collection('users').where('admissionNo','==',admissionNo).get();assert.equal(users.size,1);assert.equal(users.docs[0].data().role,'student');assert.equal(users.docs[0].data().schoolId,H.schoolId);assert.equal(users.docs[0].data().approved,false);assert((await auth.getUser(users.docs[0].id)).uid);
 assert.equal(fixture.email,'admin@test.com');assert(!('schools'in await H.call('publicInfo')));
});
test('legacy admission login resolves only a unique internal Auth alias',async()=>{
 const {db,auth}=H.connect(),P=require('../functions/policy'),admissionNo='LEGACY-'+crypto.randomUUID().slice(0,8),uid='legacy-login-'+crypto.randomUUID();
 const email=P.admissionEmail('original-school',admissionNo),password=crypto.randomBytes(18).toString('base64url');
 await auth.createUser({uid,email,password});await db.doc('users/'+uid).set({uid,role:'student',active:true,admissionNo,email});
 assert.equal((await H.call('resolveStudentLogin',{identifier:admissionNo})).email,email);
 await db.doc('users/'+uid).update({email:'private@example.invalid'});
 await assert.rejects(()=>H.call('resolveStudentLogin',{identifier:admissionNo}),e=>e.code==='UNAUTHENTICATED');
 await db.doc('users/'+uid).update({email});
 await db.doc('users/'+uid+'-duplicate').set({uid:uid+'-duplicate',role:'student',active:true,admissionNo,email:P.admissionEmail('other-school',admissionNo)});
 await assert.rejects(()=>H.call('resolveStudentLogin',{identifier:admissionNo}),e=>e.code==='UNAUTHENTICATED');
});
