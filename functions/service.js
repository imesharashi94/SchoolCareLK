'use strict';
const { initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, FieldPath, Filter } = require('firebase-admin/firestore');
const crypto = require('node:crypto');
const P = require('./policy');
if (!getApps().length) initializeApp();
const db = getFirestore(), auth = getAuth();
const stamp = () => FieldValue.serverTimestamp();
const doc = (c, id) => db.collection(c).doc(id);
const studentIdentity = (schoolId, admissionNo) => doc('student_identities',P.hash(`${schoolId}|${admissionNo.trim().toLowerCase()}`));
const safe = d => JSON.parse(JSON.stringify(d, (k,v) => ['password','tokens','passwordHash','passwordSalt'].includes(k) ? undefined : v));
const audit = (tx, actor, action, target) => tx.set(db.collection('admin_audit_logs').doc(), { actorUid: actor.uid, action, targetId: target, createdAt: stamp() });
const event = (tx, uid, key, kind, reference = '') => { if(uid) tx.set(doc('notifications',uid).collection('items').doc(key), { kind, reference, read:false, createdAt:stamp() }); };
async function actor(request, admin = false) {
  if (!request.auth) P.fail('unauthenticated');
  const [profile, account] = await Promise.all([doc('users',request.auth.uid).get(),auth.getUser(request.auth.uid)]);
  const u = { ...profile.data(), uid: request.auth.uid };
  if (!profile.exists || !u.active || account.disabled || Number(request.auth.token.auth_time||0)<(u.authNotBefore||0) || (Number(request.auth.token.auth_time || 0) < Math.floor(Date.parse(account.tokensValidAfterTime || 0)/1000))) P.fail();
  if (admin && u.role !== 'admin') P.fail();
  return u;
}
async function workflows() { return (await doc('system','workflows').get()).data() || {}; }
function schoolDefaults() { return {id:P.SCHOOL_ID,name:'SchoolCare LK',areaId:P.AREA_ID,active:true,routing:{}}; }
async function school() { const s=await doc('schools',P.SCHOOL_ID).get();return {...schoolDefaults(),...s.data(),id:P.SCHOOL_ID}; }
async function limiter(request, action, limit = 15) {
  const ip = request.rawRequest?.ip || 'unknown';
  const hour=Math.floor(Date.now()/3600000),ref = doc('rate_limits',P.hash(`${action}|${ip}|${hour}`));
  await db.runTransaction(async tx => { const s=await tx.get(ref);if((s.data()?.count||0)>=limit)P.fail('resource-exhausted',{retryAfterSeconds:Math.max(1,Math.ceil(((hour+1)*3600000-Date.now())/1000))});tx.set(ref,{count:(s.data()?.count||0)+1,expiresAt:new Date(Date.now()+7200000)}); });
}
async function publicInfo() {
  const [w,configuration]=await Promise.all([workflows(),school()]);
  const uid=configuration.routing.emotional;
  const recipient=uid?{uid,...(await doc('users',uid).get()).data()}:null;
  const ready=P.canHandle(recipient,{schemaVersion:2,type:'emotional',schoolId:P.SCHOOL_ID,areaId:P.AREA_ID,assignedOfficerUid:uid});
  return { safeguardingApproved:w.safeguardingApproved===true, wellbeingApproved:w.wellbeingApproved===true&&ready };
}
async function registerStudent(request,d) {
  const password=d.password;
  if(typeof password!=='string'||password.length<10||password.length>128)P.fail('invalid-argument');
  const name=P.text(d.name,80,true),admissionNo=P.text(d.admissionNo,30,true),grade=P.text(d.grade,2,true);
  if(!/^(?:[1-9]|1[0-3])$/.test(grade))P.fail('invalid-argument');
  const emailInput=d.email?P.text(d.email,254,true).toLowerCase():'';
  if(emailInput&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput))P.fail('invalid-argument');
  const phone=P.text(d.phone||'',20),gramaSeva=P.text(d.gramaSeva||'',80);
  if(phone&&!/^[+()\d\s-]{6,20}$/.test(phone))P.fail('invalid-argument');
  // Public signup creates students only. School, officer scope and privileged fields are never accepted here.
  await limiter(request,'register');
  const identity=studentIdentity(P.SCHOOL_ID,admissionNo);
  const [claim,students]=await Promise.all([identity.get(),db.collection('users').where('role','==','student').get()]);
  // Older accounts may not have a normalized loginId or identity claim yet.
  // Check their admission numbers too, without changing or approving those accounts.
  if(claim.exists||students.docs.some(s=>String(s.data().admissionNo||'').trim().toLowerCase()===admissionNo.toLowerCase()))P.fail('already-exists');
  const uid='student_'+crypto.randomUUID(),email=emailInput||P.admissionEmail('',admissionNo);
  const profile={uid,name,role:'student',active:true,approved:false,canManageAdmins:false,wellbeingAuthorized:false,authNotBefore:0,schoolId:P.SCHOOL_ID,schoolIds:[P.SCHOOL_ID],areaIds:[],admissionNo,loginId:admissionNo.toLowerCase(),grade,email,phone,gramaSeva,createdAt:stamp(),updatedAt:stamp()};
  try { await auth.createUser({uid,email,password,displayName:profile.name}); }
  catch(err) {
    // Never sign in an existing identity without its password. Auth enforces unique login identifiers.
    if(err.code==='auth/uid-already-exists'||err.code==='auth/email-already-exists')P.fail('already-exists');
    throw err;
  }
  try {
    await db.runTransaction(async tx=>{
      if((await tx.get(identity)).exists)P.fail('already-exists');
      tx.set(identity,{uid,updatedAt:stamp()});
      tx.set(doc('users',uid),profile);tx.set(doc('student_accounts',uid),{...profile,schemaVersion:2});
      audit(tx,{uid},'student.register',uid);
    });
  } catch(err) {
    // A concurrent signup may claim the number after the preflight check.
    // Remove only the new Auth identity created by this failed attempt.
    await auth.deleteUser(uid);
    throw err;
  }
  return {token:await auth.createCustomToken(uid)};
}
async function resolveStudentLogin(request,d) {
  const identifier=P.text(d.identifier,30,true);await limiter(request,'legacy-login',60);
  const variants=[...new Set([identifier,identifier.toLowerCase(),identifier.toUpperCase()])];
  const matches=await db.collection('users').where(Filter.or(Filter.where('loginId','==',identifier.toLowerCase()),Filter.where('admissionNo','in',variants))).limit(2).get();
  // Compatibility for existing school-bound Auth aliases. Do not disclose real email addresses or ambiguous identities.
  if(matches.size!==1)P.fail('unauthenticated');
  const p=matches.docs[0].data();if(p.role!=='student'||!p.active||!/^s\.[a-f0-9]{40}@schoolcare\.invalid$/.test(p.email||''))P.fail('unauthenticated');
  return {email:p.email};
}
async function allAuthUsers() { const list=[];let page;do{const s=await auth.listUsers(1000,page);list.push(...s.users);page=s.pageToken;}while(page);return list; }
async function adminList(u,d) {
  const [accounts,profiles,configuration,logs]=await Promise.all([allAuthUsers(),db.collection('users').get(),school(),db.collection('admin_audit_logs').orderBy('createdAt','desc').limit(20).get()]);
  const byId=new Map(profiles.docs.map(x=>[x.id,x.data()]));
  let users=accounts.map(a=>({uid:a.uid,email:a.email||'',name:a.displayName||'',role:'pending',active:!a.disabled,createdAt:a.metadata.creationTime,...byId.get(a.uid),authDisabled:a.disabled}));
  const overview={students:users.filter(x=>x.role==='student').length,officers:users.filter(x=>['moh','phm','phi','cpo'].includes(x.role)).length,phis:users.filter(x=>x.role==='phi').length,active:users.filter(x=>x.active&&!x.authDisabled).length,inactive:users.filter(x=>!x.active||x.authDisabled).length,pending:users.filter(x=>x.role==='pending'||(x.role==='student'&&x.approved!==true)).length};
  const recent=[...users].sort((a,b)=>dateMillis(b.createdAt)-dateMillis(a.createdAt)).slice(0,8);
  const userOptions=users.map(x=>({uid:x.uid,name:x.name,role:x.role,active:x.active&&!x.authDisabled,wellbeingAuthorized:x.wellbeingAuthorized}));
  if(d.search){const q=P.text(d.search,100).toLowerCase();users=users.filter(x=>[x.name,x.email,x.admissionNo,x.uid].some(v=>String(v||'').toLowerCase().includes(q)));}
  if(d.role)users=users.filter(x=>x.role===d.role);
  if(d.approval)users=users.filter(x=>x.role==='student'&&(d.approval==='approved'?x.approved===true:x.approved!==true));
  if(d.grade)users=users.filter(x=>x.grade===d.grade);
  if(d.status)users=users.filter(x=>d.status==='active' ? x.active&&!x.authDisabled : !x.active||x.authDisabled);
  users.sort((a,b)=>a.uid.localeCompare(b.uid));
  const offset=Math.max(0,Number(d.offset)||0);
  return safe({users:users.slice(offset,offset+25),total:users.length,overview,recent,userOptions,routing:configuration.routing,logs:logs.docs.map(x=>({id:x.id,...x.data()})),canManageAdmins:!!u.canManageAdmins});
}
function dateMillis(v){return v?.toMillis ? v.toMillis():Date.parse(v)||0;}
async function validateProfile(actor,d,current={role:'pending',active:false,canManageAdmins:false}) {
  const role=P.text(d.role,20,true);if(!P.roles.includes(role))P.fail('invalid-argument');
  if(role==='admin'&&current.role!=='admin')P.fail('failed-precondition');
  const p={name:P.text(d.name,80,true),role,active:d.active===true,schoolIds:[P.SCHOOL_ID],areaIds:[],schoolId:P.SCHOOL_ID,approved:role==='student'&&current.role==='student'&&current.approved===true,wellbeingAuthorized:['moh','phm','phi'].includes(role)&&d.wellbeingAuthorized===true,canManageAdmins:role==='admin'&&d.canManageAdmins===true,grade:P.text(d.grade||'',2),admissionNo:P.text(d.admissionNo||'',30),updatedAt:stamp()};
  if(role==='student' && (!p.admissionNo || !/^(?:[1-9]|1[0-3])$/.test(p.grade)))P.fail('invalid-argument');
  P.guardPrivilege(actor,current,p);return p;
}
async function saveUser(u,d) {
  let uid=d.uid?P.text(d.uid,128,true):null;
  let current=uid ? {uid,...(await doc('users',uid).get()).data()} : {role:'pending',active:false,canManageAdmins:false};
  if(uid&&!current.role)current={uid,role:'pending',active:false,canManageAdmins:false};
  const next=await validateProfile(u,d,current);
  if(!uid){
    const email=P.text(d.email,254,true).toLowerCase();
    if(d.password!==undefined&&(typeof d.password!=='string'||d.password.length<10||d.password.length>128))P.fail('invalid-argument');
    const account=await auth.createUser({email,displayName:next.name,disabled:true,...(d.password?{password:d.password}:{})});uid=account.uid;
    current={uid,role:'pending',active:false,canManageAdmins:false,email,createdAt:stamp()};
  }
  const ref=doc('users',uid), guard=doc('system','adminGuard');
  await db.runTransaction(async tx=>{
    const identity=next.role==='student'&&next.schoolId?studentIdentity(next.schoolId,next.admissionNo):null;
    const [latest,g,actorSnap,claim]=await Promise.all([tx.get(ref),tx.get(guard),tx.get(doc('users',u.uid)),identity?tx.get(identity):null]);
    if(claim?.data()?.uid && claim.data().uid!==uid)P.fail('already-exists');
    const now=latest.exists?{uid,...latest.data()}:current;
    P.guardPrivilege({uid:u.uid,...actorSnap.data()},now,next);
    const admins=new Set(g.data()?.adminUids||[]);
    if(next.role==='admin'&&next.active)admins.add(uid);else admins.delete(uid);
    if(now.role==='admin'&&now.active&&admins.size===0)P.fail('failed-precondition');
    const authNotBefore=latest.exists&&(now.active!==next.active||now.role!==next.role)?Math.floor(Date.now()/1000)+1:(now.authNotBefore||0);
    tx.set(ref,{...current,...now,...next,approved:next.role==='student'&&now.role==='student'&&now.approved===true,uid,authNotBefore});
    if(identity)tx.set(identity,{uid,updatedAt:stamp()});
    tx.set(guard,{adminUids:[...admins],updatedAt:stamp()},{merge:true});
    audit(tx,u,latest.exists?'user.update':'user.create',uid);event(tx,uid,`account_${crypto.randomUUID()}`,'account_updated');
  });
  // Profile restrictions take effect before Auth administration, so partial failures cannot grant stale access.
  await auth.updateUser(uid,{displayName:next.name,disabled:!next.active});
  if(current.active!==next.active || current.role!==next.role)await auth.revokeRefreshTokens(uid);
  if(next.role==='phi'&&next.active)await ensurePhysicalRoute(u,uid);
  if(next.wellbeingAuthorized&&next.active)await ensureWellbeingRoute(u,uid);
  return {uid};
}
// Administrator approval of an eligible officer also configures the service.
// Keep an existing authorised recipient; otherwise assign the approved officer.
async function ensureWellbeingRoute(u,uid) {
  const ref=doc('schools',P.SCHOOL_ID),workflow=doc('system','workflows');
  await db.runTransaction(async tx=>{
    const [s,person,admin,w]=await Promise.all([tx.get(ref),tx.get(doc('users',uid)),tx.get(doc('users',u.uid)),tx.get(workflow)]);
    if(!admin.data()?.active||admin.data()?.role!=='admin')P.fail();
    const routing=s.data()?.routing||{},currentUid=routing.emotional;
    const current=currentUid?await tx.get(doc('users',currentUid)):null;
    const candidate={schemaVersion:2,type:'emotional',schoolId:P.SCHOOL_ID,areaId:P.AREA_ID,assignedOfficerUid:uid};
    if(!P.canHandle({uid,...person.data()},candidate))return;
    if(!current||!P.canHandle({uid:currentUid,...current.data()},{...candidate,assignedOfficerUid:currentUid})){
      tx.set(ref,{...schoolDefaults(),...s.data(),routing:{...routing,emotional:uid},updatedAt:stamp()},{merge:true});audit(tx,u,'routing.update',P.SCHOOL_ID);
    }
    if(w.data()?.wellbeingApproved!==true){
      tx.set(workflow,{wellbeingApproved:true,wellbeingReview:{source:'admin-officer-approval',approvedBy:u.uid,officerUid:uid,recordedAt:stamp()}},{merge:true});audit(tx,u,'workflow.update','wellbeing');
    }
  });
}
async function approveStudent(u,d) {
  const uid=P.text(d.uid,128,true);if(typeof d.approved!=='boolean')P.fail('invalid-argument');
  const account=await auth.getUser(uid);if(account.disabled)P.fail('failed-precondition');
  await db.runTransaction(async tx=>{
    const ref=doc('users',uid),[student,admin]=await Promise.all([tx.get(ref),tx.get(doc('users',u.uid))]);
    const p=student.data(),a=admin.data();if(!a?.active||a.role!=='admin')P.fail();
    if(!p||p.role!=='student'||!p.active)P.fail('failed-precondition');
    const identity=studentIdentity(P.SCHOOL_ID,p.admissionNo),claim=await tx.get(identity);
    if(d.approved&&claim.data()?.uid&&claim.data().uid!==uid)P.fail('already-exists');
    if(d.approved)tx.set(identity,{uid,updatedAt:stamp()});
    tx.update(ref,{approved:d.approved,approvedBy:u.uid,approvedAt:stamp(),schoolId:P.SCHOOL_ID,schoolIds:[P.SCHOOL_ID],areaIds:[],updatedAt:stamp()});
    audit(tx,u,d.approved?'student.approve':'student.unapprove',uid);event(tx,uid,`approval_${crypto.randomUUID()}`,'account_updated');
  });return {uid,approved:d.approved};
}
async function assignWaitingRequests(type,officerUid) {
  if(!officerUid)return;
  const waiting=await db.collection(P.types[type]).where('schemaVersion','==',2).where('schoolId','==',P.SCHOOL_ID).where('assignedOfficerUid','==','').get();
  for(const item of waiting.docs)await db.runTransaction(async tx=>{
    const [snap,person]=await Promise.all([tx.get(item.ref),tx.get(doc('users',officerUid))]);const r=snap.data();
    if(!r||r.assignedOfficerUid||!P.canHandle({uid:officerUid,...person.data()},{...r,assignedOfficerUid:officerUid}))return;
    const version=r.version+1;tx.update(item.ref,{assignedOfficerUid:officerUid,version,updatedAt:stamp()});
    tx.set(item.ref.collection('activity').doc(String(version)),{action:'assigned',actorUid:officerUid,status:r.status,createdAt:stamp()});
    event(tx,officerUid,item.id+'_'+version,'new_request',r.reference);
  });
}
async function ensurePhysicalRoute(u,uid) {
  const ref=doc('schools',P.SCHOOL_ID);
  await db.runTransaction(async tx=>{
    const [s,person]=await Promise.all([tx.get(ref),tx.get(doc('users',uid))]);const routing=s.data()?.routing||{};
    const current=routing.physical?await tx.get(doc('users',routing.physical)):null;
    const candidate={schemaVersion:2,type:'physical',schoolId:P.SCHOOL_ID,areaId:P.AREA_ID,assignedOfficerUid:routing.physical};
    if(current&&P.canHandle({uid:routing.physical,...current.data()},candidate))return;
    if(!P.canHandle({uid,...person.data()},{...candidate,assignedOfficerUid:uid}))return;
    tx.set(ref,{...schoolDefaults(),routing:{...routing,physical:uid},updatedAt:stamp()},{merge:true});audit(tx,u,'routing.update',P.SCHOOL_ID);
  });
  const configuration=await school();await assignWaitingRequests('physical',configuration.routing.physical);
}
async function saveRouting(u,d) {
  const routing={};
  await db.runTransaction(async tx=>{
    const admin=await tx.get(doc('users',u.uid));if(!admin.data()?.active||admin.data()?.role!=='admin')P.fail();
    for(const type of Object.keys(P.types)){
      const uid=P.text(d.routing?.[type]||'',128);routing[type]=uid;
      if(uid){const officer={uid,...(await tx.get(doc('users',uid))).data()};if(!P.canHandle(officer,{schemaVersion:2,type,schoolId:P.SCHOOL_ID,areaId:P.AREA_ID,assignedOfficerUid:uid}))P.fail('failed-precondition');}
    }
    tx.set(doc('schools',P.SCHOOL_ID),{...schoolDefaults(),routing,updatedAt:stamp()},{merge:true});audit(tx,u,'routing.update',P.SCHOOL_ID);
  });
  for(const type of Object.keys(P.types))await assignWaitingRequests(type,routing[type]);
  return {ok:true};
}
async function submitRequest(u,d) {
  if(u.role!=='student')P.fail();
  if(u.approved!==true)P.fail('failed-precondition',{reason:'approval-pending'});
  const type=P.text(d.type,20,true);if(!P.types[type])P.fail('invalid-argument');
  const id=P.text(d.id,64,true);if(!/^[\w-]{16,64}$/.test(id))P.fail('invalid-argument');
  const ref=doc(P.types[type],id),reference='SC-'+id.replace(/-/g,'').toUpperCase();
  const answers={};if(type==='physical'&&d.answers){if(typeof d.answers!=='object'||Array.isArray(d.answers)||Object.keys(d.answers).length>16)P.fail('invalid-argument');for(const [key,value]of Object.entries(d.answers)){if(!/^(welcome_[0-3]|details|(hair_scalp|skin|pain_discomfort|illness|other|unsure|lice|rash)_[0-2])$/.test(key))P.fail('invalid-argument');answers[key]=P.text(value,1500);}}
  const value={schemaVersion:2,type,schoolId:P.SCHOOL_ID,areaId:P.AREA_ID,reference,ownerUid:u.uid,categoryKey:type==='physical'?P.healthTopic(d.categoryKey||'other'):'other',description:P.text(d.description||'',1500),answers,status:'submitted',version:1,createdAt:stamp(),updatedAt:stamp()};
  await db.runTransaction(async tx=>{
    const [old,profile,configuration,workflow]=await Promise.all([tx.get(ref),tx.get(doc('users',u.uid)),tx.get(doc('schools',P.SCHOOL_ID)),tx.get(doc('system','workflows'))]);
    if(!profile.data()?.active||profile.data()?.role!=='student')P.fail();
    if(profile.data()?.approved!==true)P.fail('failed-precondition',{reason:'approval-pending'});
    if(old.exists){if(old.data().ownerUid!==u.uid)P.fail();return;}
    const w=workflow.data()||{};
    if(type==='safeguarding'&&!w.safeguardingApproved)P.fail('failed-precondition');
    if(type==='emotional'&&!w.wellbeingApproved)P.fail('failed-precondition',{reason:'wellbeing-unavailable'});
    const officerUid=configuration.data()?.routing?.[type]||'';
    const officer=officerUid?{uid:officerUid,...(await tx.get(doc('users',officerUid))).data()}:null;
    const assigned=officer&&P.canHandle(officer,{...value,assignedOfficerUid:officerUid})?officerUid:'';
    if(!assigned&&type!=='physical')P.fail('failed-precondition',type==='emotional'?{reason:'wellbeing-unavailable'}:undefined);
    tx.set(ref,{...value,assignedOfficerUid:assigned});tx.set(ref.collection('activity').doc('1'),{action:'submitted',actorUid:u.uid,status:'submitted',createdAt:stamp()});
    event(tx,u.uid,id+'_1','submitted',reference);event(tx,assigned,id+'_1','new_request',reference);
  });
  return {id,reference,type};
}
async function getRequest(u,d) {
  if(!P.types[d.type])P.fail('invalid-argument');
  const ref=doc(P.types[d.type],P.text(d.id,64,true)),snap=await ref.get();if(!snap.exists||!P.canRead(u,snap.data()))P.fail();
  const [messages,activity]=await Promise.all([ref.collection('messages').orderBy('createdAt').get(),ref.collection('activity').orderBy('createdAt').get()]);
  let assignable=[];
  if(u.role==='moh'||u.role==='cpo') {const people=await db.collection('users').where('active','==',true).get();assignable=people.docs.map(x=>({uid:x.id,...x.data()})).filter(p=>P.canHandle(p,{...snap.data(),assignedOfficerUid:p.uid})).map(p=>({uid:p.uid,name:p.name,role:p.role}));}
  return safe({id:snap.id,...snap.data(),assignable,messages:messages.docs.map(x=>({id:x.id,...x.data()})),activity:activity.docs.map(x=>({id:x.id,...x.data()}))});
}
async function scopedQueries(u,type) {
  const c=db.collection(P.types[type]).where('schemaVersion','==',2);
  if(u.role==='student')return [c.where('ownerUid','==',u.uid)];
  if(type==='safeguarding'&&u.role!=='cpo')return [];
  if(type==='emotional'&&(!['moh','phm','phi'].includes(u.role)||!u.wellbeingAuthorized))return [];
  if(type==='physical'&&!['moh','phm','phi'].includes(u.role))return [];
  const scopes=[];if(u.schoolIds?.length)scopes.push(Filter.where('schoolId','in',u.schoolIds));if(u.areaIds?.length)scopes.push(Filter.where('areaId','in',u.areaIds));
  if(!scopes.length)return [];
  let q=c.where(scopes.length===1?scopes[0]:Filter.or(...scopes));
  if(!(u.role==='moh'&&type==='physical'))q=q.where('assignedOfficerUid','==',u.uid);
  return [q];
}
async function listRequests(u,d) {
  const type=d.type||'physical';if(!P.types[type]||u.role==='admin')P.fail();
  let qs=await scopedQueries(u,type);
  if(d.schoolId){
    const selected=P.text(d.schoolId,100,true);qs=qs.map(q=>q.where('schoolId','==',selected));
  }
  // Queries and rules use the same stored school/area scope. OR queries deduplicate overlapping assignments.
  let filtered=qs;if(d.status){if(!P.statuses.includes(d.status))P.fail('invalid-argument');filtered=qs.map(q=>q.where('status','==',d.status));}
  const docs=await Promise.all(filtered.map(q=>{q=q.orderBy(FieldPath.documentId());if(d.cursor)q=q.startAfter(P.text(d.cursor,64));return q.limit(26).get();}));
  let rows=[...new Map(docs.flatMap(s=>s.docs).map(s=>[s.id,{id:s.id,...s.data()}])).values()].filter(r=>P.canRead(u,r)).sort((a,b)=>a.id.localeCompare(b.id));
  const hasMore=rows.length>25;rows=rows.slice(0,25);
  const counts={};await Promise.all(P.statuses.map(async s=>{const totals=await Promise.all(qs.map(q=>q.where('status','==',s).count().get()));counts[s]=totals.reduce((n,x)=>n+x.data().count,0);}));
  return safe({rows,counts,hasMore,cursor:rows.at(-1)?.id||''});
}
async function updateRequest(u,d) {
  if(!P.types[d.type]||u.role==='student')P.fail();
  const ref=doc(P.types[d.type],P.text(d.id,64,true)),message=P.text(d.message||'',1500),status=P.text(d.status,30,true);
  if(!P.statuses.includes(status))P.fail('invalid-argument');
  let assign=d.assignedOfficerUid?P.text(d.assignedOfficerUid,128):null,assignedProfile=assign?{uid:assign,...(await doc('users',assign).get()).data()}:null;
  await db.runTransaction(async tx=>{
    const [snap,actorSnap]=await Promise.all([tx.get(ref),tx.get(doc('users',u.uid))]);const r=snap.data();
    if(!r||!P.canHandle({uid:u.uid,...actorSnap.data()},r))P.fail();
    if(Number(d.version)!==r.version)P.fail('aborted');
    if(assign && assign!==r.assignedOfficerUid){if(u.role!=='moh'&&u.role!=='cpo')P.fail();if(!P.canHandle(assignedProfile,{...r,assignedOfficerUid:assign}))P.fail();}
    const version=r.version+1;tx.update(ref,{status,assignedOfficerUid:assign||r.assignedOfficerUid,version,updatedAt:stamp()});
    tx.set(ref.collection('activity').doc(String(version)),{status,action:assign?'assigned':'status_updated',actorUid:u.uid,createdAt:stamp()});
    if(message)tx.set(ref.collection('messages').doc(String(version)),{message,authorUid:u.uid,authorRole:u.role,createdAt:stamp()});
    event(tx,r.ownerUid,`${ref.id}_${version}`,'status_updated',r.reference);if(assign)event(tx,assign,`${ref.id}_${version}`,'new_request',r.reference);
  });return {ok:true};
}
async function dispatch(request) {
  const d=request.data||{};const action=P.text(d.action,40,true);
  if(action==='publicInfo')return publicInfo();
  if(action==='registerStudent')return registerStudent(request,d);
  if(action==='resolveStudentLogin')return resolveStudentLogin(request,d);
  const u=await actor(request,action.startsWith('admin'));
  if(action==='profile')return safe(u);
  if(action==='submitRequest')return submitRequest(u,d);
  if(action==='listRequests')return listRequests(u,d);
  if(action==='getRequest')return getRequest(u,d);
  if(action==='updateRequest')return updateRequest(u,d);
  if(action==='markNotification') {await doc('notifications',u.uid).collection('items').doc(P.text(d.id,150,true)).update({read:true});return {ok:true};}
  if(action==='educationList'){const s=await db.collection('education_articles').where('published','==',true).get();return safe(s.docs.map(x=>({id:x.id,...x.data()})));}
  if(action==='adminList')return adminList(u,d);
  if(action==='adminSaveUser')return saveUser(u,d);
  if(action==='adminApproveStudent')return approveStudent(u,d);
  if(action==='adminAddPhi'){if(typeof d.password!=='string'||d.password.length<10||d.password.length>128)P.fail('invalid-argument');return saveUser(u,{name:d.name,email:d.email,password:d.password,role:'phi',active:true,canManageAdmins:false,wellbeingAuthorized:false});}
  if(action==='adminSaveRouting')return saveRouting(u,d);
  if(action==='adminSaveEducation') {
    const id=P.text(d.id,80,true);if(!/^[\w-]+$/.test(id))P.fail('invalid-argument');
    const title={},body={};for(const language of ['si','en','ta']){title[language]=P.text(d.title?.[language],140,true);body[language]=P.text(d.body?.[language],12000,true);}
    const value={title,body,category:P.text(d.category,30,true),published:d.published===true,reviewReference:P.text(d.reviewReference,200,true),updatedAt:stamp()};
    await db.runTransaction(async tx=>{tx.set(doc('education_articles',id),value);audit(tx,u,'education.update',id);});return {id};
  }
  if(action==='adminResetPassword'){
    const target=await auth.getUser(P.text(d.uid,128,true));const profile={uid:target.uid,...(await doc('users',target.uid).get()).data()};P.guardPrivilege(u,profile,profile);
    if(target.uid===u.uid)P.fail('failed-precondition');
    const link=await auth.generatePasswordResetLink(target.email);await db.runTransaction(async tx=>audit(tx,u,'user.reset_link',target.uid));return {link};
  }
  if(action==='adminNotifications'){
    const kind=P.text(d.kind,30,true);if(!['announcement','account_updated'].includes(kind))P.fail('invalid-argument');
    const recipients=P.ids(d.recipients);if(!recipients.length)P.fail('invalid-argument');
    const id=P.text(d.id,64,true);if(!/^[\w-]+$/.test(id))P.fail('invalid-argument');
    await db.runTransaction(async tx=>{for(const uid of recipients)event(tx,uid,`notice_${id}`,kind);audit(tx,u,'notification.send',id);});return {ok:true};
  }
  P.fail('invalid-argument');
}
module.exports = { dispatch };
