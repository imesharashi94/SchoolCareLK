// Run with Application Default Credentials, never a private key committed to this project.
const {initializeApp}=require(require.resolve('firebase-admin/app',{paths:[__dirname+'/../functions']}));
const {getAuth}=require(require.resolve('firebase-admin/auth',{paths:[__dirname+'/../functions']}));
const {getFirestore,FieldValue}=require(require.resolve('firebase-admin/firestore',{paths:[__dirname+'/../functions']}));
const P=require('../functions/policy');
const args=Object.fromEntries(process.argv.slice(2).map(x=>{const i=x.indexOf('=');return i<0?[x.replace(/^--/,''),true]:[x.slice(2,i),x.slice(i+1)];}));
if(!args.project||!args.uid){console.error('Usage: node scripts/bootstrap-admin.cjs --project=PROJECT --uid=EXISTING_AUTH_UID [--apply]');process.exit(1);}
if(process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Refusing production bootstrap while emulator variables are set');
initializeApp({projectId:args.project});const auth=getAuth(),db=getFirestore();
(async()=>{const user=await auth.getUser(args.uid);if(user.disabled||!user.email)throw new Error('Use an active, individually verified Auth account with email.');
 const guard=db.doc('system/adminGuard'),existing=await guard.get();if(existing.data()?.adminUids?.length)throw new Error('An administrator already exists. Use the approved admin workflow.');
 if(!args.apply){console.log('Dry run passed. Existing Auth UID will be retained. Re-run with --apply only after identity verification.');return;}
 await db.runTransaction(async tx=>{const g=await tx.get(guard);if(g.data()?.adminUids?.length)throw new Error('Bootstrap already completed');tx.set(db.doc('users/'+user.uid),{uid:user.uid,name:user.displayName||'Administrator',email:user.email,role:'admin',active:true,canManageAdmins:true,wellbeingAuthorized:false,schoolId:P.SCHOOL_ID,schoolIds:[P.SCHOOL_ID],areaIds:[],createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()},{merge:true});tx.set(guard,{adminUids:[user.uid]});tx.set(db.collection('admin_audit_logs').doc(),{actorUid:user.uid,action:'admin.bootstrap',targetId:user.uid,createdAt:FieldValue.serverTimestamp()});});
 console.log('Verified existing UID bootstrapped. No password, private key or default account was created.');
})().catch(()=>{console.error('Bootstrap failed. Check identity, ADC permissions and whether bootstrap already exists.');process.exitCode=1;});
