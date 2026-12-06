const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {promisify}=require('node:util'),execFile=promisify(require('node:child_process').execFile),H=require('./helpers.cjs');
test('reviewed migration preserves an existing Auth UID/password and imports legacy records/replies without re-registration',async()=>{
 const {db,auth}=H.connect(),id='migration_'+crypto.randomUUID().replaceAll('-',''),password=crypto.randomBytes(18).toString('base64url');
 await auth.createUser({uid:id,email:id+'@schoolcare-test.invalid',password});
 await db.doc('schools/migration-school').set({name:'TEST Migration School',active:true,areaId:'test-area',routing:{physical:'phi'}});
 await db.doc('student_accounts/'+id).set({name:'TEST Legacy',admissionNo:id,school:'TEST Migration School',password:'TEST old stored password',grade:'8'});
 await db.doc('student_health_submissions/'+id).set({admissionNo:id,school:'TEST Migration School',password:'TEST old stored password',answers:{details:'TEST legacy full details'}});
 await db.doc('phi_student_replies/'+id).set({admissionNo:id,replyMessage:'TEST legacy reply',repliedAt:new Date().toISOString()});
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'schoolcare-migration-')),mapping=path.join(dir,'mapping.private.json');
 fs.writeFileSync(mapping,JSON.stringify([{legacyId:id,schoolId:'migration-school',uid:id,replies:[{legacyReplyId:id,reportId:id}]}]),{mode:0o600});
 const args=['scripts/migrate-legacy.cjs','--project=demo-schoolcarelk','--mapping='+mapping];
 try{
  await execFile(process.execPath,args);assert(!(await db.doc('users/'+id).get()).exists);
  await execFile(process.execPath,[...args,'--apply']);await execFile(process.execPath,[...args,'--apply']);
  assert.equal((await auth.getUser(id)).uid,id);assert(await H.token(id,password));
  const r=(await db.doc('student_health_submissions/'+id).get()).data();assert.equal(r.ownerUid,id);assert.equal(r.answers.details,'TEST legacy full details');assert(!('password'in r));
  assert(!('password'in(await db.doc('student_accounts/'+id).get()).data()));
  const replies=await db.collection('student_health_submissions/'+id+'/messages').get();assert.equal(replies.size,1);assert.equal(replies.docs[0].data().message,'TEST legacy reply');
 }finally{fs.unlinkSync(mapping);fs.rmdirSync(dir);}
});
