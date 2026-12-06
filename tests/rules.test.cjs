const {test,before,after}=require('node:test'),fs=require('node:fs');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,setDoc,updateDoc,getDocs,collection}=require('firebase/firestore');
let env;
before(async()=>{
 if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw new Error('Local emulator required');
 env=await initializeTestEnvironment({projectId:'demo-schoolcarelk-rules',firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync('firestore.rules','utf8')}});
 await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();for(const [uid,role,schoolIds,active,wellbeingAuthorized]of [['s1','student',['one'],true,false],['s2','student',['two'],true,false],['phi','phi',['one'],true,false],['out','phi',['two'],true,false],['moh','moh',['one'],true,false],['phm','phm',['one'],true,true],['cpo','cpo',['one'],true,false],['admin','admin',['one'],true,false],['disabled','student',['one'],false,false]])await setDoc(doc(db,'users',uid),{uid,role,schoolIds,areaIds:[],active,wellbeingAuthorized});
  for(const [c,type,assigned]of [['student_health_submissions','physical','phi'],['wellbeing_requests','emotional','phm'],['safeguarding_requests','safeguarding','cpo']]){await setDoc(doc(db,c,'case1'),{schemaVersion:2,type,ownerUid:'s1',schoolId:'one',areaId:'area',assignedOfficerUid:assigned});await setDoc(doc(db,c,'case1','messages','message1'),{message:'TEST private'});}
  await setDoc(doc(db,'student_health_submissions','legacy'),{password:'TEST legacy'});await setDoc(doc(db,'student_accounts','legacy'),{password:'TEST legacy'});
 });
});
after(async()=>{if(env){await env.clearFirestore();await env.cleanup();}});
function db(uid){return uid?env.authenticatedContext(uid,{auth_time:Math.floor(Date.now()/1000)}).firestore():env.unauthenticatedContext().firestore();}
test('anonymous and cross-student record reads fail',async()=>{await assertFails(getDoc(doc(db(),'student_health_submissions','case1')));await assertFails(getDoc(doc(db('s2'),'student_health_submissions','case1')));await assertSucceeds(getDoc(doc(db('s1'),'student_health_submissions','case1')));});
test('officer role, scope and assignment enforced for direct Firebase reads',async()=>{await assertSucceeds(getDoc(doc(db('phi'),'student_health_submissions','case1')));await assertSucceeds(getDoc(doc(db('moh'),'student_health_submissions','case1')));await assertFails(getDoc(doc(db('out'),'student_health_submissions','case1')));await assertFails(getDoc(doc(db('phm'),'student_health_submissions','case1')));});
test('general admin cannot read any medical or safeguarding case',async()=>{for(const c of ['student_health_submissions','wellbeing_requests','safeguarding_requests'])await assertFails(getDoc(doc(db('admin'),c,'case1')));});
test('sensitive cases and replies require authorised assigned roles',async()=>{await assertSucceeds(getDoc(doc(db('cpo'),'safeguarding_requests','case1')));await assertSucceeds(getDoc(doc(db('phm'),'wellbeing_requests','case1')));await assertFails(getDoc(doc(db('phi'),'safeguarding_requests','case1')));await assertFails(getDoc(doc(db('admin'),'safeguarding_requests','case1','messages','message1')));await assertSucceeds(getDoc(doc(db('s1'),'safeguarding_requests','case1','messages','message1')));});
test('inactive profiles, legacy secrets and unscoped collection queries fail',async()=>{await assertFails(getDoc(doc(db('disabled'),'student_health_submissions','case1')));await assertFails(getDoc(doc(db('admin'),'student_accounts','legacy')));await assertFails(getDoc(doc(db('moh'),'student_health_submissions','legacy')));await assertFails(getDocs(collection(db('s1'),'student_health_submissions')));});
test('direct role changes and case writes always fail, even for admin',async()=>{await assertFails(updateDoc(doc(db('s1'),'users','s1'),{role:'admin'}));await assertFails(updateDoc(doc(db('s1'),'users','s1'),{approved:true}));await assertFails(setDoc(doc(db('admin'),'users','new'),{role:'admin'}));await assertFails(updateDoc(doc(db('phi'),'student_health_submissions','case1'),{status:'completed'}));await assertFails(setDoc(doc(db('s1'),'safeguarding_requests','new'),{ownerUid:'s1'}));});
test('reactivated account rejects a revoked session in direct Firestore reads',async()=>{
 const now=Math.floor(Date.now()/1000);await env.withSecurityRulesDisabled(ctx=>updateDoc(doc(ctx.firestore(),'users','s1'),{active:true,authNotBefore:now}));
 await assertFails(getDoc(doc(env.authenticatedContext('s1',{auth_time:now-10}).firestore(),'student_health_submissions','case1')));
 await assertSucceeds(getDoc(doc(env.authenticatedContext('s1',{auth_time:now}).firestore(),'student_health_submissions','case1')));
});
