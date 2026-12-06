/* Real browser + Firebase emulators. No SDK mocking; synthetic identities only. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const H=require('./helpers.cjs');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const netlify=process.env.SCHOOLCARE_TEST_TRANSPORT==='netlify';if(netlify&&H.project!=='demo-schoolcarelk-tests')throw Error('Netlify tests require isolated emulators');
 const accounts=await H.seed(),adminToken=await H.token('admin',accounts.password),out=fs.mkdtempSync(path.join(os.tmpdir(),'schoolcare-browser-'));
 const chrome=spawn(process.env.CHROME_BIN||'/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${out}/profile`,'about:blank'],{stdio:['ignore','ignore','pipe']});
 let stderr='';const endpoint=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Browser startup timeout')),20000);chrome.stderr.on('data',b=>{stderr+=b;const m=stderr.match(/DevTools listening on (ws:\/\/\S+)/);if(m){clearTimeout(timer);resolve(m[1]);}});chrome.on('exit',()=>reject(new Error('Browser stopped')));});
 const ws=new WebSocket(endpoint);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let serial=0;const pending=new Map(),exceptions=[];
 function send(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true},m.sessionId);});
 const {targetId}=await send('Target.createTarget',{url:'about:blank'}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const cdp=(method,p={})=>send(method,p,sessionId);
 const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 async function until(expression){for(let i=0;i<160;i++){if(await evaluate(expression))return;await pause(200);}throw new Error('Timeout: '+expression+'; '+await evaluate('document.body.innerText.slice(-1400)'));}

 const click=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
 const fill=(id,value)=>evaluate(`document.getElementById(${JSON.stringify(id)}).value=${JSON.stringify(value)}`);
 async function shot(name,width=1280){await cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});await pause(100);assert((await evaluate('document.documentElement.scrollWidth'))<=width,`Page overflow at ${width}px on ${name}`);const r=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(`${out}/${name}-${width}.png`,Buffer.from(r.data,'base64'));}
 async function login(uid){await evaluate('SchoolCare.signOut()');await evaluate("applyStudentAuthMode('login')");await fill('childAdmission',uid+'@schoolcare-test.invalid');await fill('childPassword',accounts.password);await click('#loginContinue');await until(`SchoolCare.profile?.uid===${JSON.stringify(uid)} && !$('workspaceScreen').classList.contains('hidden')`);await until("!document.querySelector('#workspaceContent > .sc-empty[role=status]')");}
 try{
  await cdp('Page.enable');await cdp('Runtime.enable');if(H.project==='demo-schoolcarelk-tests'){
   // Intercept only the local SDK configuration so browser and backend tests use the same isolated project.
   let config=fs.readFileSync(path.join(__dirname,'../js/firebase-config.js'),'utf8').replaceAll('demo-schoolcarelk','demo-schoolcarelk-tests').replace('8080','8180').replace('9099','9199').replace('5001','5101');
   // Exercise the real hosted API branch while keeping Auth/Firestore strictly local.
   if(netlify)config=config.replace(/const usingEmulators = .*;/, 'const usingEmulators = false;').replace('initializeApp(usingEmulators ?', 'initializeApp(true ?').replace('if (usingEmulators)', 'if (true)');
   ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused')send('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(config).toString('base64')},m.sessionId);});
   await cdp('Fetch.enable',{patterns:[{urlPattern:'*/js/firebase-config.js',requestStage:'Request'}]});
  }
  await cdp('Page.navigate',{url:netlify?'http://127.0.0.1:4183/':'http://127.0.0.1:4173/'});
  await until('typeof SchoolCare!=="undefined" && firebaseConnected && !$(' + JSON.stringify('languageScreen') + ').classList.contains("hidden")');
  await until("$('loadingProgress').style.width==='100%'");
  assert.equal(await evaluate('lang'),'si');await shot('language');await click('[data-lang=en]');await until("!$('portalSelectScreen').classList.contains('hidden')");await click('#btnPortalStudentRegister');
  const admissionNo='B-'+crypto.randomUUID().slice(0,8);assert(await evaluate("!$('childSchool') && !$('enrollmentCode')"));
  for(const [id,v]of Object.entries({childName:'TEST Browser Student',childAdmission:admissionNo,childPassword:accounts.password,childGrade:'8'}))await fill(id,v);
  await shot('registration',390);await click('#loginContinue');await until("SchoolCare.profile?.name==='TEST Browser Student' && !$('workspaceScreen').classList.contains('hidden')");
  const newUid=await evaluate('SchoolCare.profile.uid');assert.equal((await H.connect().auth.getUser(newUid)).uid,newUid);
  assert.equal(await evaluate('SchoolCare.profile.approved'),false);await click('[data-action=new][data-type=physical]');assert(await evaluate("!$('requestForm') && $('workspaceContent').textContent.includes('administrator approval')"));
  await login('admin');assert(await evaluate("!document.querySelector('[data-view=schools]')"));await click('[data-view=approvals]');await until("$('userFilters')");await evaluate(`document.querySelector('#userFilters [name=search]').value='${newUid}';$('userFilters').requestSubmit()`);await until(`document.querySelector('[data-action=approveStudent][data-uid="${newUid}"]')`);await shot('approvals',390);await click(`[data-action=approveStudent][data-uid="${newUid}"]`);await until("!$('workspaceAlert').hidden");
  assert.equal((await H.connect().db.doc('users/'+newUid).get()).data().approved,true);
  await evaluate('SchoolCare.signOut()');await evaluate("applyStudentAuthMode('login')");await fill('childAdmission',admissionNo);await fill('childPassword',accounts.password);await click('#loginContinue');await until(`SchoolCare.profile?.uid==='${newUid}' && SchoolCare.profile.approved===true`);


  for(const language of ['si','ta','en']){await evaluate(`setLang('${language}');SchoolCareWorkspace.refreshLanguage()`);await shot('student-'+language,390);}
  await shot('student-tablet',768);await shot('student-desktop');
  await click('[data-action=new][data-type=physical]');await evaluate("document.querySelector('#requestForm [name=categoryKey]').value='skin'");await evaluate("document.querySelector('#requestForm textarea').value='x'.repeat(1501);document.querySelector('#requestForm').requestSubmit()");await until("!$('workspaceAlert').hidden && $('workspaceAlert').classList.contains('sc-error')");
  await evaluate("document.querySelector('#requestForm textarea').value='TEST browser physical description';document.querySelector('#requestForm').requestSubmit()");await until("$('workspaceContent').textContent.includes('TEST browser physical description') && !$('workspaceContent').querySelector('#requestForm')");
  assert.equal((await H.connect().db.collection('student_health_submissions').where('ownerUid','==',newUid).get()).size,1);
  for(const [type,collection]of [['emotional','wellbeing_requests'],['safeguarding','safeguarding_requests']]){await click('[data-action=nav][data-view=dashboard]');await click(`[data-action=new][data-type=${type}]`);await until("$('requestForm')");await evaluate("$('requestForm').requestSubmit()");await until("$('workspaceContent').querySelector('.sc-reference')");assert.equal((await H.connect().db.collection(collection).where('ownerUid','==',newUid).get()).size,1);}
  await click('#workspaceNotifications');await until("$('workspaceContent').querySelector('[data-action=markRead]')");await click('[data-action=markRead]');await until("$('workspaceContent').textContent.includes('Read')");
  await click('[data-action=nav][data-view=requests]');await until("$('workspaceContent').querySelector('[data-action=request]')");await shot('history',390);
  await click('[data-action=nav][data-view=dashboard]');await click('[data-action=chat]');await click('#continueWelcome');await evaluate('speechEnabled=false;stopVoice()');
  for(let i=0;i<3;i++){await click('.answer-chip');await click('.next-choice-btn');}
  await evaluate("document.querySelector('textarea').value='TEST browser welcome details';document.querySelector('.answer-form .next-btn').click()");await until("!$('categoryScreen').classList.contains('hidden')");await fill('chatCategorySelect','skin');await click('#chatTopicForm button');await click('.next-choice-btn');
  for(let i=0;i<3;i++)await evaluate(`document.querySelector('.answer-form textarea').value='TEST category answer ${i}';document.querySelector('.answer-form .next-btn').click()`);
  await click('#sendChatRequest');
  await until("!$('finishScreen').classList.contains('hidden') && $('finishSendingText').textContent.includes('SC-')");
  assert.equal((await H.connect().db.collection('student_health_submissions').where('ownerUid','==',newUid).get()).size,2);
  await evaluate('SchoolCare.signOut()');await evaluate("applyStudentAuthMode('login')");await fill('childAdmission',admissionNo);await fill('childPassword',accounts.password);await click('#loginContinue');await until(`SchoolCare.profile?.uid==='${newUid}'`);
  await cdp('Page.reload');await until(`typeof SchoolCare!=='undefined' && SchoolCare.profile?.uid==='${newUid}' && !$('workspaceScreen').classList.contains('hidden')`);
  await until("$('loadingProgress').style.width==='100%'");
  // Regression: an input named "id" must not prevent the education form from submitting.
  await login('admin');await click('[data-view=educationAdmin]');await until("$('educationForm')");
  const articleId='browser-education-'+crypto.randomUUID(),articleRef=H.connect().db.doc('education_articles/'+articleId);
  const articleFields={id:articleId,title_si:'පරීක්ෂණ ලිපිය',body_si:'පරීක්ෂණ අන්තර්ගතය',title_en:'TEST education article',body_en:'SYNTHETIC education content '+articleId,title_ta:'சோதனைக் கட்டுரை',body_ta:'சோதனை உள்ளடக்கம்',reviewReference:'SYNTHETIC TEST ONLY'};
  const updatedArticleBody=articleFields.body_en+' updated';
  const fillArticle=values=>evaluate(`Object.entries(${JSON.stringify(values)}).forEach(([key,value])=>document.querySelector('#educationForm [name='+key+']').value=value)`);
  await fillArticle({id:articleId,title_si:articleFields.title_si,body_si:articleFields.body_si});await click('#educationForm [type=submit]');
  assert.equal(await evaluate('document.activeElement.name'),'title_en');assert.equal((await articleRef.get()).exists,false);
  await fillArticle({...articleFields,id:'invalid/article'});await click('#educationForm [type=submit]');assert.equal(await evaluate('document.activeElement.name'),'id');assert.equal((await articleRef.get()).exists,false);
  await fillArticle({...articleFields,reviewReference:'   '});await click('#educationForm [type=submit]');await until("document.querySelector('[data-education-feedback]').classList.contains('sc-error') && !document.querySelector('#educationForm [type=submit]').disabled");
  assert.equal((await articleRef.get()).exists,false);assert.equal(await evaluate("document.querySelector('#educationForm [name=body_si]').value"),articleFields.body_si);
  await fillArticle(articleFields);await click('#educationForm [type=submit]');await until("document.querySelector('[data-education-feedback]').textContent.includes('Draft saved')");
  assert.equal((await articleRef.get()).data().published,false);const educationStudentToken=await H.token('student1',accounts.password);
  assert(!(await H.call('educationList',{},educationStudentToken)).some(a=>a.id===articleId));
  await click('#educationForm [name=published]');await click('#educationForm [type=submit]');await until("document.querySelector('[data-education-feedback]').textContent.includes('Article published')");
  assert.equal((await articleRef.get()).data().published,true);assert(await evaluate("(()=>{const r=document.querySelector('[data-education-feedback]').getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight+1})()"));await shot('education-published',390);
  await fillArticle({body_en:updatedArticleBody});await click('#educationForm [type=submit]');await until("!document.querySelector('#educationForm [type=submit]').disabled");assert.equal((await articleRef.get()).data().body.en,updatedArticleBody);
  await login('student1');await click('[data-view=education]');await until(`$('workspaceContent').textContent.includes(${JSON.stringify(updatedArticleBody)})`);
  for(const language of ['si','ta']){await evaluate(`setLang('${language}');SchoolCareWorkspace.refreshLanguage()`);await until(`$('workspaceContent').textContent.includes(${JSON.stringify(articleFields['body_'+language])})`);}
  await evaluate("setLang('en');SchoolCareWorkspace.refreshLanguage()");await until(`$('workspaceContent').textContent.includes(${JSON.stringify(updatedArticleBody)})`);await shot('education-student',390);
  await assert.rejects(()=>H.call('adminSaveEducation',{id:articleId},educationStudentToken),e=>e.code==='PERMISSION_DENIED');
  await login('admin');await click('[data-view=educationAdmin]');await until("$('educationForm')");await fillArticle({...articleFields,body_en:updatedArticleBody});await click('#educationForm [type=submit]');await until("document.querySelector('[data-education-feedback]').textContent.includes('Draft saved')");
  await login('student1');await click('[data-view=education]');await until("$('workspaceContent').querySelector('.sc-card-grid')");assert(!(await evaluate("$('workspaceContent').textContent")).includes(updatedArticleBody));
  await login('admin');await shot('admin');await click('[data-view=users]');await until("$('workspaceContent').querySelector('[data-action=addPhi]')");await shot('users',390);await click('[data-action=addPhi]');await until("$('workspaceDialog').open");await shot('add-phi',390);
  const officerEmail='browser-officer-'+crypto.randomUUID()+'@schoolcare-test.invalid';await evaluate(`Object.entries({name:'TEST Browser Officer',email:${JSON.stringify(officerEmail)},password:${JSON.stringify(accounts.password)}}).forEach(([key,value])=>document.querySelector('#phiForm [name='+key+']').value=value);$('phiForm').requestSubmit()`);await until("!$('workspaceDialog').open");assert.equal(await evaluate('SchoolCare.profile.uid'),'admin');const officer=await H.connect().auth.getUserByEmail(officerEmail);assert(officer);
  await click('[data-view=routing]');await until("$('routingForm')");assert(await evaluate("!document.querySelector('[name=schoolId],[name=schoolIds],[name=areaIds]')"));await shot('receiving-officers',768);
  await evaluate('SchoolCare.signOut()');await evaluate("applyStudentAuthMode('login')");await fill('childAdmission',officerEmail);await fill('childPassword',accounts.password);await click('#loginContinue');await until(`SchoolCare.profile?.uid==='${officer.uid}' && SchoolCare.profile.role==='phi'`);
  await login('phi');await until("$('workspaceContent').querySelector('[data-action=request]')");await click('[data-action=request]');await until("$('updateRequestForm')");await evaluate("document.querySelector('#updateRequestForm [name=status]').value='follow_up';document.querySelector('#updateRequestForm textarea').value='TEST browser follow-up';$('updateRequestForm').requestSubmit()");await until("$('workspaceContent').textContent.includes('TEST browser follow-up')");await shot('officer-details');
  for(const [uid,type]of [['phm','emotional'],['cpo','safeguarding']]){await login(uid);await evaluate(`document.querySelector('#reportFilters [name=type]').value='${type}';$('reportFilters').requestSubmit()`);await until("$('workspaceContent').querySelector('[data-action=request]')");await click('[data-action=request]');await until("$('updateRequestForm')");await shot(uid+'-details',390);}
  await evaluate('SchoolCare.signOut()');await evaluate("show('workspaceScreen')");assert.equal(await evaluate("$('workspaceScreen').classList.contains('hidden')"),true);
  assert.deepEqual(exceptions,[]);console.log(JSON.stringify({passed:true,checks:['Sinhala default','registration without school or enrollment code','admin student approval through UI','student dashboard: si/en/ta; 390/768/1280px','physical/emotional/safeguarding persistence','translated validation error and retry','notifications and read state','My Requests','original chatbot full questionnaire','admission login','session restore','education validation, save, publish, edit, unpublish, all languages and admin-only access','admin adds PHI with working login','admin/users/receiving-officer layouts without school fields','officer reply/status','PHM/CPO restricted details','unauthenticated UI guard','no JavaScript exceptions'],screenshots:out}));
 }finally{await send('Browser.close').catch(()=>{});ws.close();chrome.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
