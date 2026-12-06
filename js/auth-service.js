/* Shared Firebase identity and trusted backend access. No role is taken from browser storage. */
const SchoolCare = (() => {
  let profile = null, profileUnsubscribe = null, notificationUnsubscribe = null, sessionVersion = 0;
  let publicData = {safeguardingApproved:false,wellbeingApproved:false};
  const listeners = new Set();
  async function api(action, data = {}) {
    if (!await ensureFirebaseReady(18000) || !cloudFunctions) throw Object.assign(new Error('unavailable'),{code:'functions/unavailable'});
    // The same callable protocol runs locally in Firebase and online on Netlify Free.
    const call = usingEmulators
      ? functionsApi.httpsCallable(cloudFunctions,'schoolcare',{timeout:60000})
      : functionsApi.httpsCallableFromURL(cloudFunctions,location.origin+'/.netlify/functions/schoolcare',{timeout:60000});
    const response = await call({action,...data});
    return response.data;
  }
  function error(err) {
    const code=String(err?.code||'').split('/').pop();
    if(err?.details?.reason==='approval-pending')return t('approvalPending');
    if(err?.details?.reason==='wellbeing-unavailable')return t('wellbeingUnavailable');
    if(code==='resource-exhausted'&&Number.isFinite(err?.details?.retryAfterSeconds))return t('errorRateRetry').replace('{minutes}',Math.max(1,Math.ceil(err.details.retryAfterSeconds/60)));
    return t(({ 'permission-denied':'errorPermission',unauthenticated:'errorLogin','invalid-credential':'errorCredentials','wrong-password':'errorCredentials','user-not-found':'errorCredentials','invalid-email':'errorCredentials','invalid-argument':'errorValidation','failed-precondition':'errorSetup','already-exists':'errorExists',aborted:'errorConflict','resource-exhausted':'errorRate','too-many-requests':'errorRate','weak-password':'errorPassword','requires-recent-login':'errorRelogin' })[code]||'errorService');
  }
  async function loginEmail(admissionNo) {
    if(admissionNo.includes('@')) return admissionNo.trim();
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`|${admissionNo.trim().toLowerCase()}`));
    return 's.'+[...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,40)+'@schoolcare.invalid';
  }
  async function signIn(identifier,password) {
    if(!await ensureFirebaseReady(18000)||!auth)throw {code:'unavailable'};
    try{await authApi.signInWithEmailAndPassword(auth,await loginEmail(identifier),password);}
    catch(err){
      if(identifier.includes('@')||!['auth/invalid-credential','auth/user-not-found','auth/wrong-password'].includes(err.code))throw err;
      const legacy=await api('resolveStudentLogin',{identifier});
      await authApi.signInWithEmailAndPassword(auth,legacy.email,password);
    }
    await refresh();
  }
  async function register(data) {const result=await api('registerStudent',data);await authApi.signInWithCustomToken(auth,result.token);await refresh();}
  async function refresh(version){const user=auth.currentUser;const next=await api('profile');if(!user||auth.currentUser!==user||next.uid!==user.uid||(version!==undefined&&sessionVersion!==version))throw {code:'unauthenticated'};profile=next;hydrate();notify();return profile;}
  function hydrate(){if(profile?.role==='student')child={...child,name:profile.name,admissionNo:profile.admissionNo||'',schoolId:profile.schoolId,grade:profile.grade||'',phone:profile.phone||'',gramaSeva:profile.gramaSeva||''};}
  function notify(){listeners.forEach(fn=>fn(profile));}
  async function signOut(message=''){sessionVersion++;window.__schoolCareCancelStudentAuth?.();stopVoice();profile=null;profileUnsubscribe?.();notificationUnsubscribe?.();child={name:'',admissionNo:'',school:'',answers:{}};latestOfficerRecords=[];document.querySelectorAll('input[type=password]').forEach(x=>x.value='');$('workspaceContent')?.replaceChildren();$('studentReplyList')?.replaceChildren();$('healthOfficerModal')?.classList.add('hidden');if(auth)await authApi.signOut(auth);if(auth?.currentUser)return;show('loginScreen');notify();if(message)showStudentError(message);}
  async function reset(email){if(!email||email.endsWith('@schoolcare.invalid')||!email.includes('@'))throw {code:'failed-precondition'};await authApi.sendPasswordResetEmail(auth,email);}
  async function loadPublic(){publicData=await api('publicInfo');hydrate();return publicData;}
  function onChange(fn){listeners.add(fn);return()=>listeners.delete(fn);}
  // The workspace is a top-level const module, not a property of window.
  function open(){if(profile)return SchoolCareWorkspace.open();show('loginScreen');}
  function watchNotifications(fn){notificationUnsubscribe?.();if(!profile)return;const user=auth.currentUser;notificationUnsubscribe=fsApi.onSnapshot(fsApi.query(fsApi.collection(db,'notifications',profile.uid,'items'),fsApi.orderBy('createdAt','desc'),fsApi.limit(50)),s=>{if(auth.currentUser===user)fn(s.docs.map(x=>({id:x.id,...x.data()})));},()=>{if(auth.currentUser===user)fn(null);});}
  firebaseReadyPromise.then(()=>{
    if(!auth)return;
    authApi.onAuthStateChanged(auth,async user=>{
      if(auth.currentUser!==user)return;
      const version=++sessionVersion;
      const current=()=>sessionVersion===version&&auth.currentUser===user;
      profileUnsubscribe?.();notificationUnsubscribe?.();
      if(!user){profile=null;notify();return;}
      try{
        await refresh(version);
        if(!current())return;
        profileUnsubscribe=fsApi.onSnapshot(fsApi.doc(db,'users',user.uid),snap=>{
          if(!current())return;
          if(!snap.exists()||!snap.data().active){signOut();return;}
          profile={uid:user.uid,...snap.data()};hydrate();notify();
        },err=>{if(current())return signOut(t(err?.code==='permission-denied'?'errorProfileAccess':'errorService'));});
      }catch(err){if(current()){profile=null;showStudentError(error(err));show('loginScreen');}}
    });
    loadPublic().catch(()=>{});
  });
  return {api,error,signIn,register,signOut,reset,loadPublic,onChange,open,watchNotifications,get profile(){return profile;},get publicData(){return publicData;}};
})();
