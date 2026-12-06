// Control callback timing to reproduce account-switch races; browser tests use real Firebase.
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
async function harness(){
 const requests=[],snapshots=[],errors=[],screens=[],auth={currentUser:null};let authChanged,signOuts=0;
 const context=vm.createContext({auth,db:{},cloudFunctions:{},usingEmulators:true,firebaseReadyPromise:Promise.resolve(),ensureFirebaseReady:async()=>true,
  functionsApi:{httpsCallable:()=>async({action})=>{if(action==='publicInfo')return {data:{schools:[]}};assert.equal(action,'profile');const request=deferred();requests.push(request);return {data:await request.promise};}},
  authApi:{onAuthStateChanged:(_,fn)=>{authChanged=fn;},signOut:async()=>{signOuts++;auth.currentUser=null;}},
  fsApi:{doc:(_,collection,uid)=>({collection,uid}),onSnapshot:(ref,next,error)=>{snapshots.push({ref,next,error});return ()=>{};}},
  child:{},latestOfficerRecords:[],document:{querySelectorAll:()=>[]},$:()=>null,window:{},t:x=>x,
  stopVoice:()=>{},show:x=>screens.push(x),showStudentError:x=>errors.push(x)
 });
 vm.runInContext(fs.readFileSync(require.resolve('../js/auth-service.js'),'utf8')+';globalThis.service=SchoolCare;',context);
 await new Promise(r=>setImmediate(r));
 async function start(uid){auth.currentUser={uid};const done=authChanged(auth.currentUser);await new Promise(r=>setImmediate(r));return {done,request:requests.at(-1)};}
 async function finish(session,uid){session.request.resolve({uid,name:uid,role:'student',active:true});await session.done;}
 return {context,auth,snapshots,errors,screens,start,finish,get signOuts(){return signOuts;}};
}
test('a previous account response cannot clear or replace the current profile',async()=>{
 const h=await harness(),old=await h.start('student'),current=await h.start('admin');await h.finish(current,'admin');
 old.request.reject({code:'functions/unauthenticated'});await old.done;
 assert.equal(h.context.service.profile.uid,'admin');assert.equal(h.snapshots.length,1);assert.equal(h.snapshots[0].ref.uid,'admin');assert.deepEqual(h.errors,[]);assert.deepEqual(h.screens,[]);
});
test('callbacks from an unsubscribed profile cannot sign out a different account',async()=>{
 const h=await harness();await h.finish(await h.start('student'),'student');const stale=h.snapshots[0];await h.finish(await h.start('admin'),'admin');
 stale.error();stale.next({exists:()=>true,data:()=>({active:false})});
 assert.equal(h.signOuts,0);assert.equal(h.auth.currentUser.uid,'admin');assert.equal(h.context.service.profile.uid,'admin');
 // A restriction on the current account must still take effect.
 h.snapshots[1].next({exists:()=>true,data:()=>({active:false})});await new Promise(r=>setImmediate(r));
 assert.equal(h.signOuts,1);assert.equal(h.context.service.profile,null);
});
test('a pending profile lookup cannot restore a session after sign-out starts',async()=>{
 const h=await harness(),session=await h.start('student'),logout=deferred();
 h.context.authApi.signOut=()=>logout.promise;
 const signingOut=h.context.service.signOut();await h.finish(session,'student');assert.equal(h.context.service.profile,null);
 logout.resolve();await signingOut;assert.deepEqual(h.errors,[]);
});
test('a denied profile listener ends the session and explains the login redirect',async()=>{
 const h=await harness();await h.finish(await h.start('student'),'student');
 await h.snapshots[0].error({code:'permission-denied'});
 assert.equal(h.signOuts,1);assert.equal(h.auth.currentUser,null);assert.equal(h.context.service.profile,null);
 assert.deepEqual(h.screens,['loginScreen']);assert.deepEqual(h.errors,['errorProfileAccess']);
});
test('delayed sign-out cannot redirect or show an old error over a new login',async()=>{
 const h=await harness();await h.finish(await h.start('student'),'student');const logout=deferred();
 h.context.authApi.signOut=()=>{h.auth.currentUser=null;return logout.promise;};
 const signingOut=h.snapshots[0].error({code:'permission-denied'});
 await h.finish(await h.start('admin'),'admin');logout.resolve();await signingOut;
 assert.equal(h.context.service.profile.uid,'admin');assert.deepEqual(h.screens,[]);assert.deepEqual(h.errors,[]);
});
test('an unfinished registration cannot alter a newer login form after logout',async()=>{
 const registration=deferred(),login=deferred(),errors=[],opened=[];
 const fields={loginContinue:{disabled:false},childAdmission:{value:'TEST'},childPassword:{value:'test-password'},childName:{value:'TEST Student'},childGrade:{value:'8'},studentEmail:{value:'',checkValidity:()=>true},childPhone:{value:''},childGrama:{value:''}};
 const context=vm.createContext({window:{},$:id=>fields[id],studentAuthMode:'register',t:x=>x,showStudentError:x=>{if(x)errors.push(x);},SchoolCare:{register:()=>registration.promise,signIn:()=>login.promise,error:e=>e.code,open:()=>opened.push(true)}});
 const source=fs.readFileSync(require.resolve('../js/student-flow.js'),'utf8');vm.runInContext(source.slice(source.indexOf('let studentAuthAttempt'),source.indexOf('function renderStudentReplyScreen')),context);
 const old=context.handleStudentContinue();assert(fields.loginContinue.disabled);
 context.window.__schoolCareCancelStudentAuth();context.studentAuthMode='login';const next=context.handleStudentContinue();assert(fields.loginContinue.disabled);
 registration.reject({code:'unauthenticated'});await old;
 assert.deepEqual(errors,[]);assert(fields.loginContinue.disabled);assert.deepEqual(opened,[]);
 login.resolve();await next;assert.equal(fields.loginContinue.disabled,false);assert.equal(opened.length,1);
});
test('authenticated Home navigation opens the lexical workspace module',async()=>{
 const h=await harness(),opened=[];
 h.context.workspaceOpened=()=>opened.push(true);
 // Top-level const modules are not properties of window in the browser.
 vm.runInContext('const SchoolCareWorkspace = {open: () => workspaceOpened()};',h.context);
 await h.finish(await h.start('student'),'student');
 h.context.service.open();
 assert.deepEqual(opened,[true]);
});
test('late login completion does not override navigation after the dashboard opened',async()=>{
 const login=deferred(),opened=[];
 const fields={loginContinue:{disabled:false},childAdmission:{value:'TEST'},childPassword:{value:'test-password'},loginScreen:{classList:{contains:()=>true}}};
 const context=vm.createContext({window:{},$:id=>fields[id],studentAuthMode:'login',t:x=>x,showStudentError:()=>{},SchoolCare:{signIn:()=>login.promise,error:e=>e.code,open:()=>opened.push(true)}});
 const source=fs.readFileSync(require.resolve('../js/student-flow.js'),'utf8');vm.runInContext(source.slice(source.indexOf('let studentAuthAttempt'),source.indexOf('function renderStudentReplyScreen')),context);
 const pending=context.handleStudentContinue();login.resolve();await pending;
 assert.deepEqual(opened,[]);assert.equal(fields.childPassword.value,'');assert.equal(fields.loginContinue.disabled,false);
});
