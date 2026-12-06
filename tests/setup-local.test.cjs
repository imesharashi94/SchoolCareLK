const {test}=require('node:test'),assert=require('node:assert/strict');
const H=require('./helpers.cjs'),{setupLocal}=require('../scripts/setup-local.cjs');
test('local reset removes all records and leaves only the requested sample administrator',async()=>{
 const {db,auth}=H.connect();
 await db.doc('unused/sample/messages/private').set({description:'TEST disposable'});
 const fixture=await setupLocal({reset:true});
 assert.equal(fixture.email,'admin@test.com');assert.equal(fixture.password,'1234567890');
 const accounts=await auth.listUsers();assert.equal(accounts.users.length,1);assert.equal(accounts.users[0].uid,fixture.uid);
 assert.equal((await db.collection('users').get()).size,1);assert(!(await db.doc('unused/sample/messages/private').get()).exists);
 const token=await H.emailToken(fixture.email,fixture.password),profile=await H.call('profile',{},token);assert.equal(profile.role,'admin');assert(profile.canManageAdmins);
 const list=await H.call('adminList',{},token);assert.equal(list.overview.students,0);assert.equal(list.overview.phis,0);assert.equal(list.overview.pending,0);
 assert.deepEqual((await db.listCollections()).map(c=>c.id).sort(),['system','users']);
});
