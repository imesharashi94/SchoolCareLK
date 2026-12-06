const {test,before}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const H=require('./helpers.cjs');let accounts,tokens={},db;
before(async()=>{accounts=await H.seed();db=H.connect().db;for(const p of accounts.people.filter(p=>p.uid!=='disabled'))tokens[p.uid]=await H.token(p.uid,accounts.password);});
const deny=fn=>assert.rejects(fn,e=>['PERMISSION_DENIED','UNAUTHENTICATED','FAILED_PRECONDITION'].includes(e.code));
test('backend rejects anonymous and student administration',async()=>{await deny(()=>H.call('adminAddPhi',{name:'attack',email:'attack@test.invalid',password:accounts.password},tokens.student1));await deny(()=>H.call('adminList'));await deny(()=>H.call('adminList',{},tokens.student1));});
test('admin adds PHIs with login credentials and no school setup',async()=>{
 const list=await H.call('adminList',{search:'student1'},tokens.admin);assert(list.users.some(u=>u.uid==='student1'));assert(list.overview.students>=2);
 await assert.rejects(()=>H.call('adminSaveSchool',{id:'other'},tokens.admin),e=>e.code==='INVALID_ARGUMENT');
 const created=await H.call('adminAddPhi',{name:'TEST Created Officer',email:'created-'+crypto.randomUUID()+'@schoolcare-test.invalid',password:accounts.password,role:'admin',schoolIds:['other']},tokens.admin);
 const p=(await db.doc('users/'+created.uid).get()).data();assert.equal(p.role,'phi');assert.deepEqual(p.schoolIds,[H.schoolId]);assert(!p.canManageAdmins);assert(!('password'in p));assert.equal((await H.call('profile',{},await H.emailToken(p.email,accounts.password))).role,'phi');
 assert.equal((await H.connect().auth.getUser(created.uid)).disabled,false);assert.equal((await H.call('profile',{},tokens.admin)).uid,'admin');
 const reset=await H.call('adminResetPassword',{uid:created.uid},tokens.admin);assert(reset.link.includes('oobCode='));
});
test('public registration needs no school or code and cannot self-assign privileges',async()=>{
 const admissionNo='T-'+crypto.randomUUID().slice(0,10);
 const data={admissionNo,name:'TEST Registration',password:accounts.password,grade:'8',approved:true,role:'admin',schoolId:'school1',schoolIds:['school1'],areaIds:['area1'],canManageAdmins:true,wellbeingAuthorized:true};
 const result=await H.call('registerStudent',data);assert(result.token);
 const users=await db.collection('users').where('admissionNo','==',admissionNo).get();assert.equal(users.size,1);const p=users.docs[0].data();assert.equal(p.role,'student');assert.equal(p.schoolId,H.schoolId);assert.deepEqual(p.schoolIds,[H.schoolId]);assert.equal(p.approved,false);assert.deepEqual(p.areaIds,[]);assert.equal(p.canManageAdmins,false);assert.equal(p.wellbeingAuthorized,false);assert(!('password'in p));
 await assert.rejects(()=>H.call('registerStudent',data),e=>e.code==='ALREADY_EXISTS');
 const token=await H.customToken(result.token);
 await assert.rejects(()=>H.call('submitRequest',{id:crypto.randomUUID(),type:'physical',schoolId:'school1'},token),e=>e.code==='FAILED_PRECONDITION'&&e.details.reason==='approval-pending');
 const waiting=await H.call('adminList',{approval:'pending',search:p.uid},tokens.admin);assert(waiting.users.some(u=>u.uid===p.uid));
 await deny(()=>H.call('adminApproveStudent',{uid:p.uid,approved:true},token));await deny(()=>H.call('adminApproveStudent',{uid:p.uid,approved:true},tokens.phi));
 await H.call('adminSaveUser',{...p,approved:true},tokens.admin);assert.equal((await db.doc('users/'+p.uid).get()).data().approved,false);
 await H.call('adminApproveStudent',{uid:p.uid,approved:true},tokens.admin);
 const submitted=await H.call('submitRequest',{id:crypto.randomUUID(),type:'physical'},token);assert(submitted.reference);
 await H.call('adminApproveStudent',{uid:p.uid,approved:false},tokens.admin);
 await assert.rejects(()=>H.call('submitRequest',{id:crypto.randomUUID(),type:'physical'},token),e=>e.code==='FAILED_PRECONDITION'&&e.details.reason==='approval-pending');
 assert((await H.call('getRequest',{type:'physical',id:submitted.id},token)).reference);
 await assert.rejects(()=>H.call('registerStudent',{...data,admissionNo:admissionNo.toLowerCase(),email:'test-'+crypto.randomUUID()+'@schoolcare-test.invalid'}),e=>e.code==='ALREADY_EXISTS');assert.equal((await db.collection('users').where('admissionNo','==',admissionNo).get()).size,1);
 await assert.rejects(()=>H.call('adminEnrollment',{},tokens.admin),e=>e.code==='INVALID_ARGUMENT');
});
test('physical request lifecycle, idempotency, full details and notifications',async()=>{
 const id=crypto.randomUUID();const submitted=await H.call('submitRequest',{id,type:'physical',categoryKey:'rash',description:'TEST full description',answers:{rash_0:'TEST answer',rash_1:'TEST detail',rash_2:'TEST last detail'}},tokens.student1);
 assert(submitted.reference);await H.call('submitRequest',{id,type:'physical'},tokens.student1);
 const record=await H.call('getRequest',{id,type:'physical'},tokens.phi);assert.equal(record.description,'TEST full description');assert.equal(record.answers.rash_2,'TEST last detail');
 await deny(()=>H.call('getRequest',{id,type:'physical'},tokens.student2));await deny(()=>H.call('getRequest',{id,type:'physical'},tokens.outsider));await deny(()=>H.call('getRequest',{id,type:'physical'},tokens.admin));
 await H.call('updateRequest',{id,type:'physical',version:record.version,status:'follow_up',message:'TEST private follow-up'},tokens.phi);
 const updated=await H.call('getRequest',{id,type:'physical'},tokens.student1);assert.equal(updated.status,'follow_up');assert.equal(updated.messages[0].message,'TEST private follow-up');
 await assert.rejects(()=>H.call('updateRequest',{id,type:'physical',version:1,status:'completed'},tokens.phi),e=>e.code==='ABORTED');
 const notices=await db.collection('notifications/student1/items').get();assert(notices.docs.some(d=>d.data().reference===submitted.reference));assert(!JSON.stringify(notices.docs.map(d=>d.data())).includes('TEST full description'));
 const listed=await H.call('listRequests',{type:'physical'},tokens.moh);assert(listed.rows.some(r=>r.id===id));assert(listed.counts.follow_up>=1);
});
test('existing students without an approval flag can be approved without creating another account',async()=>{
 const uid='legacy-'+crypto.randomUUID(),email=uid+'@schoolcare-test.invalid',admissionNo='Legacy-Ab-'+crypto.randomUUID().slice(0,8);
 await H.connect().auth.createUser({uid,email,password:accounts.password});
 await db.doc('users/'+uid).set({uid,email,name:'TEST Existing Student',role:'student',active:true,admissionNo,grade:'4'});
 const before=(await H.connect().auth.listUsers()).users.length;
 await assert.rejects(()=>H.call('registerStudent',{name:'Duplicate',admissionNo:admissionNo.toLowerCase(),grade:'4',email:'different-'+email,password:accounts.password}),e=>e.code==='ALREADY_EXISTS');
 assert.equal((await H.connect().auth.listUsers()).users.length,before);
 const pending=await H.call('adminList',{approval:'pending',search:uid},tokens.admin);assert(pending.users.some(u=>u.uid===uid));
 await H.call('adminApproveStudent',{uid,approved:true},tokens.admin);
 const profile=(await db.doc('users/'+uid).get()).data();assert.equal(profile.approved,true);assert.equal(profile.uid,uid);assert.equal(profile.schoolId,H.schoolId);
 assert.equal((await H.connect().auth.listUsers()).users.length,before);
 const token=await H.emailToken(email,accounts.password);assert((await H.call('submitRequest',{id:crypto.randomUUID(),type:'physical'},token)).reference);
 // Reusing an email with a different admission number must not change the original password.
 await assert.rejects(()=>H.call('registerStudent',{name:'Duplicate',admissionNo:'New-'+crypto.randomUUID().slice(0,8),grade:'4',email,password:crypto.randomBytes(18).toString('base64url')}),e=>e.code==='ALREADY_EXISTS');
 assert(await H.emailToken(email,accounts.password));
});
test('simultaneous registrations reserve an admission number once and leave no extra Auth account',async()=>{
 const admissionNo='Race-'+crypto.randomUUID().slice(0,8),before=(await H.connect().auth.listUsers()).users.length;
 const results=await Promise.allSettled([0,1].map(i=>H.call('registerStudent',{name:'TEST Concurrent Student',admissionNo:i?admissionNo.toLowerCase():admissionNo,email:crypto.randomUUID()+'@schoolcare-test.invalid',grade:'4',password:accounts.password})));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.find(r=>r.status==='rejected').reason.code,'ALREADY_EXISTS');
 assert.equal((await H.connect().auth.listUsers()).users.length,before+1);
 const profiles=await db.collection('users').where('loginId','==',admissionNo.toLowerCase()).get();assert.equal(profiles.size,1);assert.equal(profiles.docs[0].data().approved,false);
});
test('safeguarding / wellbeing approvals and role isolation',async()=>{
 await db.doc('system/workflows').update({safeguardingApproved:false});await deny(()=>H.call('submitRequest',{id:crypto.randomUUID(),type:'safeguarding'},tokens.student1));await db.doc('system/workflows').update({safeguardingApproved:true});
 for(const [type,reader]of [['safeguarding','cpo'],['emotional','phm']]){const id=crypto.randomUUID();await H.call('submitRequest',{id,type},tokens.student1);assert((await H.call('getRequest',{id,type},tokens[reader])).id===id);for(const other of ['admin','phi','outsider'])await deny(()=>H.call('getRequest',{id,type},tokens[other]));}
});
test('privilege escalation, self-deactivation and last administrator safeguards',async()=>{
 await deny(()=>H.call('adminSaveUser',{name:'Second admin',email:'second-admin@test.invalid',role:'admin',active:true,canManageAdmins:true},tokens.admin));
 const admin=(await db.doc('users/admin').get()).data();await deny(()=>H.call('adminSaveUser',{...admin,active:false},tokens.admin));
 await deny(()=>H.call('adminSaveUser',{...admin,uid:'admin2',role:'admin'},tokens.admin2));
 await deny(()=>H.call('adminSaveUser',{name:'attack',role:'admin',active:true,schoolIds:[],areaIds:[]},tokens.student1));
});
test('deactivation immediately blocks old token access; reactivation requires new sign-in',async()=>{
 const p=(await db.doc('users/student2').get()).data();await H.call('adminSaveUser',{...p,active:false},tokens.admin);assert((await H.connect().auth.getUser('student2')).disabled);await deny(()=>H.call('listRequests',{type:'physical'},tokens.student2));
 await H.call('adminSaveUser',{...p,active:true},tokens.admin);assert(!(await H.connect().auth.getUser('student2')).disabled);
 await deny(()=>H.call('listRequests',{type:'physical'},tokens.student2));
 await new Promise(r=>setTimeout(r,1100));const renewed=await H.token('student2',accounts.password);assert.equal((await H.call('profile',{},renewed)).uid,'student2');
});
test('reviewed education and generic admin notifications persist',async()=>{
 await H.call('adminSaveEducation',{id:'test-article',category:'hygiene',published:true,reviewReference:'SYNTHETIC',title:{en:'TEST',si:'පරීක්ෂණය',ta:'சோதனை'},body:{en:'TEST content',si:'පරීක්ෂණ අන්තර්ගතය',ta:'சோதனை உள்ளடக்கம்'}},tokens.admin);
 assert((await H.call('educationList',{},tokens.student1)).some(a=>a.id==='test-article'));
 const id=crypto.randomUUID();await H.call('adminNotifications',{id,kind:'announcement',recipients:['student1']},tokens.admin);await H.call('adminNotifications',{id,kind:'announcement',recipients:['student1']},tokens.admin);
 assert((await db.doc('notifications/student1/items/notice_'+id).get()).exists);
 const logs=await db.collection('admin_audit_logs').get();assert(!JSON.stringify(logs.docs.map(x=>x.data())).includes(accounts.password));
});
test('overlapping area and school assignments do not double-count or expose unrelated reports',async()=>{
 const previous=(await db.doc('users/moh').get()).data();await db.doc('users/moh').update({areaIds:[H.areaId]});
 const r=await H.call('listRequests',{type:'physical'},tokens.moh);assert(r.rows.every(x=>x.schoolId===H.schoolId||x.areaId===H.areaId));assert.equal(new Set(r.rows.map(x=>x.id)).size,r.rows.length);
 const actual=await db.collection('student_health_submissions').where('schemaVersion','==',2).where('schoolId','==',H.schoolId).get();assert.equal(Object.values(r.counts).reduce((a,b)=>a+b,0),actual.size);
 const forbidden=await H.call('listRequests',{type:'physical',schoolId:'school2'},tokens.moh);assert.equal(forbidden.rows.length,0);assert.equal(Object.values(forbidden.counts).reduce((a,b)=>a+b,0),0);
 await db.doc('users/moh').set(previous);
});
test('concurrent cross-deactivation cannot remove the final administrator',async()=>{
 await db.doc('users/admin2').update({canManageAdmins:true});
 const [a,b]=await Promise.all(['admin','admin2'].map(async uid=>({uid,...(await db.doc('users/'+uid).get()).data()})));
 const result=await Promise.allSettled([H.call('adminSaveUser',{...b,active:false},tokens.admin),H.call('adminSaveUser',{...a,active:false},tokens.admin2)]);
 assert.equal(result.filter(x=>x.status==='fulfilled').length,1);
 assert.equal((await db.doc('system/adminGuard').get()).data().adminUids.length,1);
});

test('an approved student can queue a physical request before a PHI is available',async()=>{
 const configuration=db.doc('schools/'+H.schoolId),original=(await configuration.get()).data();
 await configuration.update({'routing.physical':''});
 try{
  const id=crypto.randomUUID();await H.call('submitRequest',{id,type:'physical',schoolId:'attacker-selected'},tokens.student1);
  let request=(await db.doc('student_health_submissions/'+id).get()).data();assert.equal(request.schoolId,H.schoolId);assert.equal(request.assignedOfficerUid,'');
  // The final-administrator test may deactivate either admin. Use the surviving verified administrator.
  const adminUid=(await db.doc('system/adminGuard').get()).data().adminUids[0];const token=await H.token(adminUid,accounts.password);
  const created=await H.call('adminAddPhi',{name:'TEST Queue PHI',email:'queue-'+crypto.randomUUID()+'@schoolcare-test.invalid',password:accounts.password},token);
  request=(await db.doc('student_health_submissions/'+id).get()).data();assert.equal(request.assignedOfficerUid,created.uid);
  assert.equal((await configuration.get()).data().routing.physical,created.uid);
 }finally{await configuration.set(original);}
});
