/* Explicit, operator-reviewed mapping; dry run by default. Never run this in the browser. */
const fs=require('node:fs');
const {initializeApp}=require(require.resolve('firebase-admin/app',{paths:[__dirname+'/../functions']}));
const {getAuth}=require(require.resolve('firebase-admin/auth',{paths:[__dirname+'/../functions']}));
const {getFirestore,FieldValue}=require(require.resolve('firebase-admin/firestore',{paths:[__dirname+'/../functions']}));
const {hash,admissionEmail}=require('../functions/policy');
const args=Object.fromEntries(process.argv.slice(2).map(x=>{const i=x.indexOf('=');return i<0?[x.slice(2),true]:[x.slice(2,i),x.slice(i+1)];}));
if(!args.project||!args.mapping)throw new Error('Provide --project=PROJECT --mapping=/secure/path/mapping.private.json; dry run unless --apply.');
initializeApp({projectId:args.project});const db=getFirestore(),auth=getAuth();
(async()=>{
 const mappings=JSON.parse(fs.readFileSync(args.mapping,'utf8'));let migrated=0,resetRequired=0;
 for(const m of mappings){
  if(!m.legacyId||!m.schoolId)throw new Error('Incomplete mapping');
  const oldRef=db.collection('student_accounts').doc(m.legacyId),oldSnap=await oldRef.get(),old=oldSnap.data();
  if(!old||!old.admissionNo||old.schemaVersion===2)throw new Error('Legacy source not found');
  const school=(await db.doc('schools/'+m.schoolId).get()).data();if(!school||!school.active||school.name!==old.school)throw new Error('Review school-name mapping before migration');
  const uid=m.uid||old.migratedUid||'legacy_'+hash(m.legacyId+'|'+m.schoolId).slice(0,32);
  const existingProfile=await db.doc('users/'+uid).get();if(existingProfile.exists&&existingProfile.data().role!=='student')throw new Error('UID belongs to a non-student profile');
  const identity=db.doc('student_identities/'+hash(`${m.schoolId}|${old.admissionNo.trim().toLowerCase()}`));
  const claimed=await identity.get();if(claimed.data()?.uid&&claimed.data().uid!==uid)throw new Error('Admission already belongs to a different UID');
  let account;try{account=await auth.getUser(uid);}catch(e){if(e.code!=='auth/user-not-found')throw e;if(m.uid)throw new Error('Supplied existing UID does not exist');}
  const reports=await db.collection('student_health_submissions').where('admissionNo','==',old.admissionNo).where('school','==',old.school).get();
  const replies=[];
  for(const link of m.replies||[]){
   const reply=await db.doc('phi_student_replies/'+link.legacyReplyId).get();
   if(!reply.exists||String(reply.data().admissionNo).toLowerCase()!==old.admissionNo.toLowerCase()||!reports.docs.some(r=>r.id===link.reportId)||typeof reply.data().replyMessage!=='string')throw new Error('Review legacy reply ownership and report mapping');
   replies.push({link,data:reply.data()});
  }
  const email=account?.email||admissionEmail(m.schoolId,old.admissionNo);
  if(!account&&String(old.password||'').length<6)resetRequired++;
  if(!args.apply)continue;
  if(!account)account=await auth.createUser({uid,email,displayName:old.name||'',...(String(old.password||'').length>=6?{password:old.password}:{})});
  const profile={uid,name:old.name||'',email:account.email,role:'student',active:!account.disabled,schoolId:m.schoolId,schoolIds:[m.schoolId],areaIds:[],admissionNo:old.admissionNo,grade:old.grade||'',canManageAdmins:false,wellbeingAuthorized:false,createdAt:old.createdAt||FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()};
  // Update reports individually, keeping document IDs and historical fields. Re-running is safe.
  for(const r of reports.docs){if(r.data().schemaVersion===2){if(r.data().ownerUid!==uid)throw new Error('Report ownership conflict');continue;}await r.ref.set({schemaVersion:2,type:'physical',ownerUid:uid,schoolId:m.schoolId,areaId:school.areaId,assignedOfficerUid:school.routing?.physical||'',reference:r.data().reference||'SC-LEGACY-'+hash(r.id).slice(0,24).toUpperCase(),status:r.data().status||'submitted',version:r.data().version||1,description:r.data().answers?.details||'',updatedAt:FieldValue.serverTimestamp(),password:FieldValue.delete()},{merge:true});}
  for(const {link,data}of replies)await db.doc(`student_health_submissions/${link.reportId}/messages/legacy_${hash(link.legacyReplyId).slice(0,24)}`).set({message:data.replyMessage,authorRole:'phi',authorUid:'legacy_verified',createdAt:data.repliedAt||FieldValue.serverTimestamp(),legacyReplyId:link.legacyReplyId});
  await identity.set({uid,updatedAt:FieldValue.serverTimestamp()});
  await db.doc('users/'+uid).set(profile,{merge:true});
  if(uid!==m.legacyId)await db.doc('student_accounts/'+uid).set({...profile,schemaVersion:2},{merge:true});
  await oldRef.set({migratedUid:uid,password:FieldValue.delete()},{merge:true});
  migrated++;
 }
 console.log(JSON.stringify({mode:args.apply?'applied':'dry-run',mappings:mappings.length,migrated,accountsRequiringPasswordReset:resetRequired}));
 console.log('No existing Auth UID was replaced. Only explicitly mapped replies were copied; source replies and browser-only records remain protected and untouched.');
})().catch(()=>{console.error('Migration stopped. Verify the reviewed mapping, backups, school names and ADC permissions. No credentials are printed.');process.exitCode=1;});
