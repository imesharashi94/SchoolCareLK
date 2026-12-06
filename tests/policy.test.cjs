const {test}=require('node:test'),assert=require('node:assert/strict');const P=require('../functions/policy');
const student={uid:'s1',role:'student',active:true,schoolIds:['school1'],areaIds:[]};
const record={schemaVersion:2,type:'physical',ownerUid:'s1',schoolId:'school1',areaId:'area1',assignedOfficerUid:'phi1'};
test('student ownership and inactive denial',()=>{assert(P.canRead(student,record));assert(!P.canRead({...student,uid:'s2'},record));assert(!P.canRead({...student,active:false},record));});
test('officers require both role and scope',()=>{const p={uid:'phi1',role:'phi',active:true,schoolIds:['school1'],areaIds:[]};assert(P.canRead(p,record));assert(!P.canRead({...p,schoolIds:[]},record));assert(!P.canRead({...p,uid:'phi2'},record));});
test('administrators do not inherit case access',()=>{assert(!P.canRead({...student,role:'admin'},record));assert(!P.canRead({...student,role:'admin'},{...record,type:'safeguarding'}));});
test('safeguarding and emotional separation',()=>{const p={uid:'phi1',role:'phi',active:true,schoolIds:['school1'],areaIds:[]};assert(!P.canRead(p,{...record,type:'emotional'}));assert(P.canRead({...p,wellbeingAuthorized:true},{...record,type:'emotional'}));assert(!P.canRead({...p,wellbeingAuthorized:true},{...record,type:'safeguarding'}));assert(P.canRead({...p,role:'cpo'},{...record,type:'safeguarding'}));});
test('self privilege changes denied',()=>{const a={uid:'a',role:'admin',active:true,canManageAdmins:true};assert.throws(()=>P.guardPrivilege(a,a,{...a,active:false}));assert.throws(()=>P.guardPrivilege({...a,canManageAdmins:false},{uid:'b',role:'phi',active:true,canManageAdmins:false},{role:'admin',active:true,canManageAdmins:false}));});
test('legacy records are never readable by client policy',()=>assert(!P.canRead(student,{...record,schemaVersion:undefined,password:'legacy'})));

test('six supported health topics with legacy read compatibility',()=>{
 assert.deepEqual(P.healthTopics,['hair_scalp','skin','pain_discomfort','illness','other','unsure']);
 for(const key of P.healthTopics)assert.equal(P.healthTopic(key),key);
 assert.equal(P.healthTopic('lice'),'hair_scalp');assert.equal(P.healthTopic('rash'),'skin');
 assert.throws(()=>P.healthTopic('unapproved-topic'),/invalid-argument/);
});
