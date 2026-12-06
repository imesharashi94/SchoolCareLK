const {test,before}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const H=require('./helpers.cjs');let db,tokens={};
before(async()=>{const accounts=await H.seed();db=H.connect().db;for(const uid of ['admin','student1','phi','phm'])tokens[uid]=await H.token(uid,accounts.password);});
const unavailable=fn=>assert.rejects(fn,e=>e.code==='FAILED_PRECONDITION'&&e.details?.reason==='wellbeing-unavailable');
const send=()=>H.call('submitRequest',{id:crypto.randomUUID(),type:'emotional',description:'SYNTHETIC wellbeing request'},tokens.student1);
const profile=async uid=>(await db.doc('users/'+uid).get()).data();
test('officer approval enables intake and assigns a recipient; revocation blocks new requests',async()=>{
 await db.doc('system/workflows').set({wellbeingApproved:false,safeguardingApproved:false});
 await db.doc('schools/'+H.schoolId).update({'routing.emotional':''});
 assert.equal((await H.call('publicInfo')).wellbeingApproved,false);await unavailable(send);
 const phi=await profile('phi');
 await assert.rejects(()=>H.call('adminSaveUser',{...phi,wellbeingAuthorized:true},tokens.student1),e=>e.code==='PERMISSION_DENIED');
 await H.call('adminSaveUser',{...phi,wellbeingAuthorized:true},tokens.admin);
 assert.equal((await H.call('publicInfo')).wellbeingApproved,true);
 const workflow=(await db.doc('system/workflows').get()).data();assert.equal(workflow.wellbeingReview.approvedBy,'admin');assert.equal(workflow.safeguardingApproved,false);
 assert.equal((await db.doc('schools/'+H.schoolId).get()).data().routing.emotional,'phi');
 const request=await send();assert.equal((await H.call('getRequest',{type:'emotional',id:request.id},tokens.phi)).assignedOfficerUid,'phi');
 for(const uid of ['admin','phm'])await assert.rejects(()=>H.call('getRequest',{type:'emotional',id:request.id},tokens[uid]),e=>e.code==='PERMISSION_DENIED');
 // Approving another eligible officer must not replace the current recipient.
 await H.call('adminSaveUser',{...await profile('phm'),wellbeingAuthorized:true},tokens.admin);
 assert.equal((await db.doc('schools/'+H.schoolId).get()).data().routing.emotional,'phi');
 await H.call('adminSaveUser',{...phi,wellbeingAuthorized:false},tokens.admin);
 assert.equal((await H.call('publicInfo')).wellbeingApproved,false);await unavailable(send);
 await assert.rejects(()=>H.call('getRequest',{type:'emotional',id:request.id},tokens.phi),e=>e.code==='PERMISSION_DENIED');
 // A newly approved recipient replaces an invalid assignment, never the old case's assignment.
 await H.call('adminSaveUser',{...await profile('phm'),wellbeingAuthorized:true},tokens.admin);
 assert.equal((await H.call('publicInfo')).wellbeingApproved,true);
 assert.equal((await db.doc('schools/'+H.schoolId).get()).data().routing.emotional,'phm');
 assert.equal((await db.doc('wellbeing_requests/'+request.id).get()).data().assignedOfficerUid,'phi');
 // Repeating a successfully sent request remains idempotent after service availability changes.
 await db.doc('system/workflows').update({wellbeingApproved:false});
 assert.equal((await H.call('submitRequest',{id:request.id,type:'emotional'},tokens.student1)).id,request.id);
 await unavailable(send);
});
test('student and inactive officer edits cannot activate wellbeing intake',async()=>{
 await db.doc('system/workflows').set({wellbeingApproved:false});await db.doc('schools/'+H.schoolId).update({'routing.emotional':''});
 await H.call('adminSaveUser',{...await profile('student1'),wellbeingAuthorized:true},tokens.admin);
 assert.equal((await profile('student1')).wellbeingAuthorized,false);
 await H.call('adminSaveUser',{...await profile('phi'),active:false,wellbeingAuthorized:true},tokens.admin);
 assert.equal((await H.call('publicInfo')).wellbeingApproved,false);
 assert.equal((await db.doc('system/workflows').get()).data().wellbeingApproved,false);await unavailable(send);
});
test('all six topics and underscore answer keys persist; retired clients remain compatible',async()=>{
 for(const key of ['hair_scalp','skin','pain_discomfort','illness','other','unsure']){
  const id=crypto.randomUUID();await H.call('submitRequest',{id,type:'physical',categoryKey:key,answers:{[key+'_0']:'Synthetic answer'}},tokens.student1);
  const r=await H.call('getRequest',{id,type:'physical'},tokens.student1);assert.equal(r.categoryKey,key);assert.equal(r.answers[key+'_0'],'Synthetic answer');
 }
 for(const [legacy,modern]of [['lice','hair_scalp'],['rash','skin']]){
  const id=crypto.randomUUID();await H.call('submitRequest',{id,type:'physical',categoryKey:legacy},tokens.student1);
  assert.equal((await H.call('getRequest',{id,type:'physical'},tokens.student1)).categoryKey,modern);
 }
 await assert.rejects(()=>H.call('submitRequest',{id:crypto.randomUUID(),type:'physical',categoryKey:'unknown'},tokens.student1),e=>e.code==='INVALID_ARGUMENT');
});
