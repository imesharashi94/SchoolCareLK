/* Focused student UI check. Creates temporary identities and removes only its own fixtures. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const H=require('./helpers.cjs');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const fixtures=[];
(async()=>{
 const {db,auth}=H.connect(),uid='ui-'+crypto.randomUUID(),password=crypto.randomBytes(18).toString('base64url');
 fixtures.push(uid);await auth.createUser({uid,email:uid+'@schoolcare-test.invalid',password});
 await db.doc('users/'+uid).set({uid,name:'Nethmi',email:uid+'@schoolcare-test.invalid',role:'student',approved:false,active:true,schoolId:H.schoolId,schoolIds:[H.schoolId],areaIds:[],grade:'4',admissionNo:uid});
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'schoolcare-student-'));
 const chrome=spawn(process.env.CHROME_BIN||'/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${out}/profile`,'about:blank'],{stdio:['ignore','ignore','pipe']});
 let stderr='';const endpoint=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Browser startup timeout')),20000);chrome.stderr.on('data',b=>{stderr+=b;const m=stderr.match(/DevTools listening on (ws:\/\/\S+)/);if(m){clearTimeout(timer);resolve(m[1]);}});chrome.on('exit',()=>reject(new Error('Browser stopped')));});
 const ws=new WebSocket(endpoint);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let serial=0;const pending=new Map(),exceptions=[];
 function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true},m.sessionId);});
 const {targetId}=await send('Target.createTarget',{url:'about:blank'}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const cdp=(method,p={})=>send(method,p,sessionId);
 const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 async function until(expression){for(let i=0;i<160;i++){if(await evaluate(expression))return;await pause(200);}throw new Error('Timeout: '+expression+'; '+await evaluate('document.body.innerText.slice(-1400)'));}

 async function click(selector){
  await until(`document.querySelector(${JSON.stringify(selector)})?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})`);
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',inline:'center',behavior:'instant'})`);
  await pause(250);
  const point=await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}),r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const hit=document.elementFromPoint(x,y);return {x,y,clickable:!el.disabled&&(hit===el||el.contains(hit))};})()`);
  assert(point.clickable,'Button is not visibly clickable: '+selector);
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y});
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y:point.y,button:'left',clickCount:1});
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y,button:'left',clickCount:1});
 }
 async function atHome(){await until("!$('workspaceScreen').classList.contains('hidden') && !!document.querySelector('.kid-hero')");assert(await evaluate("['chatScreen','welcomeScreen','categoryScreen','finishScreen','languageScreen'].every(id=>$(id).classList.contains('hidden'))"));}

 const fill=(id,value)=>evaluate(`document.getElementById(${JSON.stringify(id)}).value=${JSON.stringify(value)}`);
 async function shot(name,width=1280){await cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});await pause(100);assert((await evaluate('document.documentElement.scrollWidth'))<=width,`Page overflow at ${width}px on ${name}`);const r=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(`${out}/${name}-${width}.png`,Buffer.from(r.data,'base64'));}

 try{
  const requested=[];await cdp('Network.enable');ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Network.requestWillBeSent')requested.push(m.params.request.url);});
  await cdp('Page.enable');await cdp('Runtime.enable');if(H.project==='demo-schoolcarelk-tests'){
   // Intercept only the local SDK configuration so browser and backend tests use the same isolated project.
   const config=fs.readFileSync(path.join(__dirname,'../js/firebase-config.js'),'utf8').replaceAll('demo-schoolcarelk','demo-schoolcarelk-tests').replace('8080','8180').replace('9099','9199').replace('5001','5101');
   ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused')send('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(config).toString('base64')},m.sessionId);});
   await cdp('Fetch.enable',{patterns:[{urlPattern:'*/js/firebase-config.js',requestStage:'Request'}]});
  }
  await cdp('Page.navigate',{url:process.env.SCHOOLCARE_TEST_URL||'http://127.0.0.1:4173/'});
  await until('typeof SchoolCare!=="undefined" && firebaseConnected && !$(' + JSON.stringify('languageScreen') + ').classList.contains("hidden")');
  assert.equal(await evaluate("setLang('hi');lang"),'si');assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('[data-lang]'),e=>e.dataset.lang).sort()"),['en','si','ta']);await click('[data-lang=en]');await until("!$('portalSelectScreen').classList.contains('hidden')");await click('#btnPortalStudentLogin');
  await fill('childAdmission',uid+'@schoolcare-test.invalid');await fill('childPassword',password);await click('#loginContinue');await until(`SchoolCare.profile?.uid==='${uid}' && $('workspaceScreen').classList.contains('sc-student')`);
  await click('[data-action=chat]');assert(await evaluate("$('workspaceAlert').textContent.includes('administrator approval')"));
  await click('[data-student=mood]');assert(await evaluate("$('chatScreen').classList.contains('hidden')"));
  await db.doc('users/'+uid).update({approved:true});await until('SchoolCare.profile.approved===true');
  for(const language of ['si','ta','en']){
   await evaluate('window.navigationMarker=123');await click('#workspaceLanguage');
   await until("!$('languageScreen').classList.contains('hidden')");await click('[data-lang='+language+']');await atHome();
   assert.equal(await evaluate('lang'),language);assert.equal(await evaluate('window.navigationMarker'),123,'Language change must not reload the page');
   await shot('dashboard-'+language,390);
   await click('[data-student=hello]');await until('promptAudio && promptAudio.currentTime>.1 && !promptAudio.paused');
   assert(await evaluate("document.querySelector('.kid-hero').classList.contains('is-speaking')"));
   await evaluate('stopVoice()');assert.equal(await evaluate('promptAudio.paused'),true);
  }
  // Reproduce a browser autoplay rejection without pretending that sound played.
  await evaluate("globalThis.realAudioPlay=promptAudio.play;promptAudio.play=()=>Promise.reject(new DOMException('blocked','NotAllowedError'))");
  await click('[data-student=hello]');await until("$('dashboardVoiceNotice').textContent.includes('Listen again')");
  assert.equal(await evaluate("document.querySelector('.kid-hero').classList.contains('is-speaking')"),false);
  await evaluate('promptAudio.play=globalThis.realAudioPlay;delete globalThis.realAudioPlay;voiceNotice("")');
  await click('#workspaceLanguage');await click('[data-lang=si]');await atHome();
  const topicLabels=['හිසකෙස් හා හිස්කබල සම්බන්ධ ගැටලු','සමේ ගැටලු','ශරීරයේ වේදනාවක් හෝ අපහසුතාවක්','අසනීප තත්ත්වයක්','වෙනත් සෞඛ්‍ය ගැටලුවක්','මට නිශ්චිතව පැවසිය නොහැක'];
  await click('[data-action=new][data-type=physical]');await until("$('requestForm')");assert.deepEqual(await evaluate("Array.from(document.querySelector('[name=categoryKey]').options).slice(1).map(o=>o.textContent)"),topicLabels);assert.equal(await evaluate("$('requestForm').checkValidity()"),false);
  await click('[data-view=dashboard]');await atHome();await click('[data-action=chat]');await click('#continueWelcome');await click('#headerCardsBtn');assert.deepEqual(await evaluate("Array.from($('chatCategorySelect').options).slice(1).map(o=>o.textContent)"),topicLabels);await shot('topics-si',390);
  assert.equal(await evaluate("document.querySelectorAll('[data-category],.welcome-characters,img[src*=lice],img[src*=rash],img[src*=other-condition]').length"),0);
  await click('#categoryScreen [data-chat-home]');await atHome();await click('#workspaceLanguage');await click('[data-lang=en]');await atHome();
  await shot('dashboard',1280);await shot('dashboard-small',320);
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.kid-hero .buddy-float')).animationName"),'none');
  await cdp('Emulation.setEmulatedMedia',{features:[]});
  // Every Home entry point must actually show the dashboard, not click hidden DOM.
  await click('[data-action=chat]');await click('#welcomeScreen [data-chat-home]');await atHome();
  await click('[data-action=chat]');await click('#continueWelcome');await click('#chatDashboardBtn');await atHome();
  await click('[data-action=chat]');await click('#continueWelcome');await click('#headerCardsBtn');await click('#categoryScreen [data-chat-home]');await atHome();
  await click('[data-action=chat]');await click('#continueWelcome');await click('#restartBtn');await atHome();
  await click('[data-student=mood][data-mood="0"]');assert.equal(await evaluate('welcomeStep'),1);assert.equal(await evaluate("document.querySelectorAll('.answer-chip').length"),2);
  await click('#answerArea .kid-back');assert.equal(await evaluate('welcomeStep'),0);assert.equal(await evaluate("document.querySelectorAll('.answer-chip[aria-pressed=true]').length"),1);
  await click('.next-choice-btn');await click('.answer-chip:nth-child(2)');await click('.next-choice-btn');
  assert(await evaluate("$('chatMessages').textContent.includes('nothing to send')"));
  assert.equal((await db.collection('student_health_submissions').where('ownerUid','==',uid).get()).size,0);
  await click('#answerArea .primary-btn');await atHome();await click('[data-action=chat]');await click('#continueWelcome');
  assert.equal(await evaluate("document.querySelector('.next-choice-btn').disabled"),true);
  await until('promptAudio.currentTime>.1 && !promptAudio.paused');await click('#toggleVoiceBtn');assert.equal(await evaluate('promptAudio.paused && !speechEnabled'),true);
  await click('.voice-replay');await until('promptAudio.currentTime>.1 && speechEnabled');
  await shot('chat',1280);await shot('chat',390);assert(await evaluate("$('answerArea').scrollHeight <= $('answerArea').clientHeight + 2"),'Answers and next button must not be clipped inside a scrolling panel');await click('#toggleVoiceBtn');
  for(let i=0;i<3;i++){await click('.answer-chip');await click('.next-choice-btn');}
  await evaluate("document.querySelector('.answer-form textarea').value='Synthetic details';document.querySelector('.answer-form button').click()");
  await shot('topics',390);assert.deepEqual(await evaluate("Array.from($('chatCategorySelect').options).slice(1).map(o=>o.value)"),['hair_scalp','skin','pain_discomfort','illness','other','unsure']);await fill('chatCategorySelect','skin');await click('#chatTopicForm button');await click('.next-choice-btn');
  await shot('topic-question',390);
  await evaluate("document.querySelector('.answer-form textarea').value='Synthetic skin concern'");await click('.next-btn');await click('.answer-chip');await click('.next-btn');await click('.next-btn');
  await until("$('sendChatRequest')");assert.equal((await db.collection('student_health_submissions').where('ownerUid','==',uid).get()).size,0);
  await click('.kid-review>div:nth-child(5) button');await evaluate("document.querySelector('.answer-form textarea').value='Edited synthetic details';document.querySelector('.next-btn').click()");
  await until("$('sendChatRequest')");assert(await evaluate("document.querySelector('.kid-review').textContent.includes('Edited synthetic details')"));
  await shot('review',390);await click('#sendChatRequest');await until("$('finishSendingText').textContent.includes('SC-')");await shot('sent',390);
  const records=await db.collection('student_health_submissions').where('ownerUid','==',uid).get();assert.equal(records.size,1);assert.equal(records.docs[0].data().description,'Edited synthetic details');assert.equal(records.docs[0].data().categoryKey,'skin');assert.equal(records.docs[0].data().answers.skin_0,'Synthetic skin concern');
  await evaluate('saveSubmissionToFirestore()');assert.equal((await db.collection('student_health_submissions').where('ownerUid','==',uid).get()).size,1);
  await click('#finishRestart');await atHome();await click('[data-action=nav][data-view=requests]');await until("document.querySelector('[data-action=request]')");
  await click('[data-action=request]');await until("$('workspaceContent').textContent.includes('Edited synthetic details')");
  // Changing topic discards old category answers, while keeping the welcome answers.
  await evaluate("beginStudentChat();child.answers={welcome_0:'Good',skin_0:'Old answer'};selectedCat='skin';startCategory('hair_scalp')");
  assert.equal(await evaluate("Object.hasOwn(child.answers,'skin_0')"),false);assert.equal(await evaluate('child.answers.welcome_0'),'Good');
  await evaluate("speechEnabled=true;renderCategoryQuestion()");await until('promptAudio.currentTime>.1 && !promptAudio.paused');await click('#chatDashboardBtn');await atHome();assert.equal(await evaluate('promptAudio.paused'),true);
  // Verify staff layout stays separate without changing the existing admin.
  const staff='ui-'+crypto.randomUUID();fixtures.push(staff);await auth.createUser({uid:staff,email:staff+'@schoolcare-test.invalid',password});
  await db.doc('users/'+staff).set({uid:staff,name:'Temporary PHI',email:staff+'@schoolcare-test.invalid',role:'phi',active:true,schoolIds:[H.schoolId],areaIds:[]});
  if(H.project==='demo-schoolcarelk-tests'){
   const administrator='ui-'+crypto.randomUUID();fixtures.push(administrator);await auth.createUser({uid:administrator,email:administrator+'@schoolcare-test.invalid',password});
   await db.doc('users/'+administrator).set({uid:administrator,name:'Temporary admin',email:administrator+'@schoolcare-test.invalid',role:'admin',active:true,canManageAdmins:true,schoolIds:[H.schoolId],areaIds:[]});
   const adminToken=await H.emailToken(administrator+'@schoolcare-test.invalid',password),phi=(await db.doc('users/'+staff).get()).data();
   await db.doc('system/workflows').set({wellbeingApproved:false},{merge:true});await db.doc('schools/'+H.schoolId).update({'routing.emotional':''});
   await click('[data-action=new][data-type=emotional]');await until("$('workspaceContent').textContent.includes('Ask your school administrator')");assert.equal(await evaluate("!!$('requestForm')"),false);
   await H.call('adminSaveUser',{...phi,wellbeingAuthorized:true},adminToken);
   await evaluate('window.wellbeingMarker=321');await click('[data-view=dashboard]');await atHome();await click('[data-action=new][data-type=emotional]');await until("$('requestForm')");assert.equal(await evaluate('window.wellbeingMarker'),321);
   await evaluate("document.querySelector('#requestForm textarea').value='Synthetic emotional request'");await click('#requestForm button');await until("$('workspaceContent').textContent.includes('Synthetic emotional request')");
   const wellbeing=await db.collection('wellbeing_requests').where('ownerUid','==',uid).get();assert.equal(wellbeing.size,1);assert.equal(wellbeing.docs[0].data().assignedOfficerUid,staff);
   await H.call('adminSaveUser',{...phi,wellbeingAuthorized:false},adminToken);await click('[data-view=dashboard]');await atHome();await click('[data-action=new][data-type=emotional]');await until("$('workspaceContent').textContent.includes('Ask your school administrator')");assert.equal(await evaluate("!!$('requestForm')"),false);
   await evaluate('SchoolCare.signOut()');await evaluate("applyStudentAuthMode('login')");await fill('childAdmission',administrator+'@schoolcare-test.invalid');await fill('childPassword',password);await click('#loginContinue');await until(`SchoolCare.profile?.uid==='${administrator}'`);
   await click('[data-view=users]');await until("$('userFilters')");await evaluate(`document.querySelector('#userFilters [name=search]').value='${uid}';$('userFilters').requestSubmit()`);await until(`document.querySelector('[data-action=editUser][data-uid="${uid}"]')`);await click(`[data-action=editUser][data-uid="${uid}"]`);
   assert.equal(await evaluate("$('wellbeingPermission').hidden"),true);await click('[data-action=closeDialog]');
   await evaluate(`document.querySelector('#userFilters [name=search]').value='${staff}';$('userFilters').requestSubmit()`);await until(`document.querySelector('[data-action=editUser][data-uid="${staff}"]')`);await click(`[data-action=editUser][data-uid="${staff}"]`);
   assert.equal(await evaluate("$('wellbeingPermission').hidden"),false);await click('#userForm [name=wellbeingAuthorized]');await shot('officer-wellbeing-approval',1280);await click('#userForm button');await until("!$('workspaceDialog').open");assert.equal((await H.call('publicInfo')).wellbeingApproved,true);
  }
  await evaluate('SchoolCare.signOut()');await evaluate("applyStudentAuthMode('login')");await fill('childAdmission',staff+'@schoolcare-test.invalid');await fill('childPassword',password);await click('#loginContinue');await until(`SchoolCare.profile?.uid==='${staff}'`);
  assert.equal(await evaluate("$('workspaceScreen').classList.contains('sc-student')"),false);await shot('staff-unchanged',1280);
  await evaluate('SchoolCare.signOut()');assert.equal(await evaluate('promptAudio.paused'),true);assert.equal(await evaluate("$('chatMessages').textContent+$('answerArea').textContent+$('finishSummary').textContent"),'');
  assert.equal(requested.some(url=>url.includes('translate_tts')),false);assert.deepEqual(exceptions,[]);
  console.log(JSON.stringify({passed:true,screenshots:out,checks:['visible pointer clicks','all Home buttons show dashboard','language selection returns without refresh','reduced motion','pending approval gate','dashboard 320/390/1280px','Sinhala/Tamil/English recorded audio decoded and playing','honest speaking animation and blocked-audio message','mute/replay/leave stops audio','back preserves choices','no-problem path saves nothing','topic quick answers','review/edit before submission','real Firebase persistence and idempotent retry','request visible to student','topic switching clears stale answers','staff layout and role separation','no runtime TTS requests','no JavaScript exceptions']}));
 }finally{await send('Browser.close').catch(()=>{});ws.close();chrome.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{
 const {db,auth}=H.connect();
 for(const uid of fixtures){
  const records=(await Promise.all(['student_health_submissions','wellbeing_requests'].map(c=>db.collection(c).where('ownerUid','==',uid).get()))).flatMap(r=>r.docs);
  for(const record of records){
   const assigned=record.data().assignedOfficerUid;if(assigned)await db.doc('notifications/'+assigned+'/items/'+record.id+'_1').delete();
   await db.recursiveDelete(record.ref);
  }
  await db.recursiveDelete(db.doc('notifications/'+uid));await db.doc('users/'+uid).delete();await auth.deleteUser(uid).catch(()=>{});
 }
});
