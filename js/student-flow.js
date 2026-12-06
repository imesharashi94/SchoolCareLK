const loadingMsgs = {
  si: ['SchoolCare LK සූදානම් කරනවා...', 'පුංචි යාළුවන්ට ආයුබෝවන්...', 'තව ටිකයි...'],
  en: ['Preparing SchoolCare LK...', 'Hello, little friends...', 'Almost ready...'],
  ta: ['SchoolCare LK தயாராகிறது...', 'குட்டி நண்பர்களுக்கு வணக்கம்...', 'இன்னும் சிறிது...'],
};

if (!window.__schoolCareLoaderStarted) {
  window.__schoolCareLoaderStarted = true;
  const LOADING_DURATION_MS = 1500;
  const loadingStart = Date.now();
  const loadingTimer = setInterval(() => {
    const elapsed = Date.now() - loadingStart;
    const p = Math.min(100, Math.round((elapsed / LOADING_DURATION_MS) * 100));
    if ($('loadingProgress')) $('loadingProgress').style.width = p + '%';
    if ($('loadingPercent')) $('loadingPercent').textContent = p + '%';
    if ($('loadingText')) $('loadingText').textContent = loadingMsgs[lang]?.[Math.min(2, Math.floor(p / 36))] || loadingMsgs.si[2];
    if (elapsed >= LOADING_DURATION_MS) {
      clearInterval(loadingTimer);
      if ($('loadingProgress')) $('loadingProgress').style.width = '100%';
      if ($('loadingPercent')) $('loadingPercent').textContent = '100%';
      show('languageScreen');
    }
  }, 40);
}

function applyStudentAuthMode(mode) {
  studentAuthMode = mode === 'login' ? 'login' : 'register';
  const isReg = studentAuthMode === 'register';
  $('tabStudentRegister')?.classList.toggle('active', isReg);
  $('tabStudentLogin')?.classList.toggle('active', !isReg);
  $('tabStudentRegister')?.setAttribute('aria-selected', String(isReg));
  $('tabStudentLogin')?.setAttribute('aria-selected', String(!isReg));

  document.querySelectorAll('#loginScreen .reg-only-field').forEach(el => {
    el.classList.toggle('hidden', !isReg);
  });

  if ($('childPassword')) {
    $('childPassword').setAttribute('autocomplete', isReg ? 'new-password' : 'current-password');
    $('childPassword').placeholder = t(isReg ? 'errorPassword' : 'passwordLabel');
  }
  const admissionLabel=document.querySelector('#loginScreen [data-i="admissionLabel"]');
  if(admissionLabel)admissionLabel.textContent=t(isReg?'admission':'admissionLabel');

  if ($('authSubmitLabel')) {
    $('authSubmitLabel').textContent = isReg
      ? t('registerAction') : t('loginAction');
  }
  showStudentError('');
}

window.__schoolCareSetStudentAuthMode = applyStudentAuthMode;

$('tabStudentRegister')?.addEventListener('click', () => applyStudentAuthMode('register'));
$('tabStudentLogin')?.addEventListener('click', () => applyStudentAuthMode('login'));

if ($('toggleChildPassword')) {
  $('toggleChildPassword').onclick = () => {
    const inp = $('childPassword');
    if (!inp) return;
    const isPwd = inp.type === 'password';
    inp.type = isPwd ? 'text' : 'password';
    $('toggleChildPassword').textContent = isPwd ? '🙈' : '👁️';
  };
}

let langTransitionLock = false;
window.__schoolCareSetLangAndGo = function(l, clickedCard = null) {
  if (langTransitionLock) return;
  langTransitionLock = true;
  document.querySelectorAll('[data-lang]').forEach(c => c.classList.remove('selected-lang'));
  if (clickedCard) clickedCard.classList.add('selected-lang');

  try {
    setLang(l);
    applyStudentAuthMode(studentAuthMode);
    if(SchoolCare.profile)SchoolCare.open();else show('portalSelectScreen');
  } finally {
    langTransitionLock = false;
  }
};

document.querySelectorAll('[data-lang]').forEach(b => {
  b.onclick = () => {
    window.__schoolCareSetLangAndGo(b.dataset.lang, b);
  };
});

if ($('changeLanguage')) {
  $('changeLanguage').onclick = () => show('languageScreen');
}

function showStudentError(msg) {
  const box = $('studentFormError');
  if (!box) return;
  if (!msg) {
    box.classList.add('hidden');
    box.textContent = '';
    return;
  }
  box.textContent = msg;
  box.classList.remove('hidden');
}

function normalizeAdm(val) {
  return String(val || '').trim().toLowerCase();
}

let studentAuthAttempt = 0;
window.__schoolCareCancelStudentAuth = () => {
  studentAuthAttempt++;
  if($('loginContinue'))$('loginContinue').disabled=false;
  showStudentError('');
};
async function handleStudentContinue() {
  const btn=$('loginContinue'); if(btn.disabled) return;
  const identifier=($('childAdmission')?.value||'').trim();
  const password=$('childPassword')?.value||'';
  if(!identifier||!password){showStudentError(t('errorValidation'));return;}
  const attempt=++studentAuthAttempt;
  btn.disabled=true;showStudentError('');
  try {
    if(studentAuthMode==='login') await SchoolCare.signIn(identifier,password);
    else {
      if(!$('childName').value.trim()||identifier.length>30||!$('childGrade').value){showStudentError(t('errorValidation'));return;}
      if(password.length<10||password.length>128){showStudentError(t('errorPassword'));return;}
      if(!$('studentEmail').checkValidity()){showStudentError(t('errorValidation'));return;}
      await SchoolCare.register({name:$('childName').value.trim(),admissionNo:identifier,password,email:$('studentEmail').value.trim(),
        phone:$('childPhone').value.trim(),gramaSeva:$('childGrama').value.trim(),grade:$('childGrade').value});
    }
    if(attempt===studentAuthAttempt){
      $('childPassword').value='';
      // The profile listener may already have opened the dashboard. A late
      // login response must not override navigation made after that point.
      if(!$('loginScreen')?.classList.contains('hidden'))SchoolCare.open();
    }
  } catch(err){if(attempt===studentAuthAttempt)showStudentError(SchoolCare.error(err));}
  finally{if(attempt===studentAuthAttempt)btn.disabled=false;}
}

function renderStudentReplyScreen(){SchoolCareWorkspace.open('requests');}
if ($('loginContinue')) {
  $('loginContinue').onclick = handleStudentContinue;
}

if ($('refreshStudentRepliesBtn')) {
  $('refreshStudentRepliesBtn').onclick = () => {
    if (child.admissionNo) renderStudentReplyScreen(child.admissionNo);
  };
}

if ($('replyBackToLoginBtn')) {
  $('replyBackToLoginBtn').onclick = () => {
    applyStudentAuthMode('login');
    show('loginScreen');
  };
}

// The original guided questionnaire, with one clear question at a time.
// Answers stay in memory until the student reviews and explicitly sends them.
let chatSubmissionId = null;
let chatSaveBusy = false;
let categoryStep = -1;
let editingReview = false;
function beginStudentChat(moodIndex){
  if(SchoolCare.profile?.role!=='student'||SchoolCare.profile.approved!==true)return;
  stopVoice();child.answers={};selectedCat='';chatSubmissionId=null;editingReview=false;welcomeStep=0;
  if(Number.isInteger(moodIndex)&&t('choices')[0][moodIndex]){
    child.answers.welcome_0=t('choices')[0][moodIndex];welcomeStep=1;
  }
  renderQuestion();
}
$('continueWelcome')?.addEventListener('click',()=>beginStudentChat());
$('headerCardsBtn')?.addEventListener('click',()=>{editingReview=false;showCategories();});
function promptView(question,current,total,character='sutin'){
  stopVoice();show('chatScreen');syncVoiceControls();
  $('chatCharacter').textContent=t('kidGuide');
  $('chatMessages').replaceChildren();$('answerArea').replaceChildren();
  addBubble(question,'bot','',character);setProgress(current,total);
  const replay=createVoiceButton(question,character);$('answerArea').append(replay);
  const bubble=$('chatMessages').querySelector('.bubble');bubble.tabIndex=-1;bubble.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
  speakAIVoice(question,character,replay);
}
function backButton(callback){
  const b=document.createElement('button');b.type='button';b.className='kid-back';b.textContent=t('kidBack');b.onclick=callback;
  $('answerArea').append(b);return b;
}
function choiceButtons(choices,selected,onSelect,icons=[]){
  const wrap=document.createElement('div');wrap.className='choice-wrap';wrap.setAttribute('role','group');wrap.setAttribute('aria-label',t('kidTapHint'));
  choices.forEach((choice,i)=>{
    const b=document.createElement('button');b.type='button';b.className='answer-chip';
    b.setAttribute('aria-pressed',String(choice===selected));b.classList.toggle('selected',choice===selected);
    if(icons[i]){const icon=document.createElement('span');icon.className='kid-choice-icon';icon.setAttribute('aria-hidden','true');icon.textContent=icons[i];b.append(icon);}
    const label=document.createElement('span');label.textContent=choice.replace(/[😊🤒]/gu,'').trim();b.append(label);
    b.onclick=()=>{wrap.querySelectorAll('button').forEach(item=>{item.classList.toggle('selected',item===b);item.setAttribute('aria-pressed',String(item===b));});onSelect(choice);};
    wrap.append(b);
  });return wrap;
}
function hint(key){const p=document.createElement('p');p.className='kid-answer-hint';p.textContent=t(key);return p;}
function renderQuestion(){
  const q=t('questionWelcome')[welcomeStep],choices=t('choices')[welcomeStep]||[];
  promptView(q,welcomeStep+1,4);$('answerArea').append(hint(choices.length?'kidTapHint':'kidOptional'));
  const stored=child.answers['welcome_'+welcomeStep]||'';
  const answer=value=>{
    child.answers['welcome_'+welcomeStep]=value;
    if(welcomeStep===3)child.answers.details=value==='—'?'':value;
    if(welcomeStep===1&&value===t('choices')[1][1]){showCheckInDone();return;}
    if(editingReview){editingReview=false;renderChatReview();return;}
    welcomeStep++;if(welcomeStep<4)renderQuestion();else showCategories();
  };
  if(choices.length){
    let selected=stored;
    const next=document.createElement('button');next.type='button';next.className='primary-btn next-choice-btn';next.textContent=t('next');next.disabled=!choices.includes(selected);
    const icons=welcomeStep===0?['😊','🤒','🤔']:welcomeStep===1?['✓','○']:['☀','📅','🗓','❔'];
    $('answerArea').append(choiceButtons(choices,selected,value=>{selected=value;next.disabled=false;},icons),next);next.onclick=()=>{if(choices.includes(selected))answer(selected);};
  }else $('answerArea').append(makeTextForm('answerPlaceholder','next',answer,stored));
  backButton(()=>{if(editingReview){editingReview=false;renderChatReview();}else if(welcomeStep>0){welcomeStep--;renderQuestion();}else SchoolCare.open();});
}
function createVoiceButton(text,character){
  const b=document.createElement('button');b.type='button';b.className='voice-replay';b.textContent='🔊 '+t('kidListen');
  b.onclick=()=>{speechEnabled=true;syncVoiceControls();speakAIVoice(text,character,b);};return b;
}
function makeTextForm(placeholderKey,nextKey,callback,value='',choices=[]){
  const form=document.createElement('div');form.className='answer-form';
  const textarea=document.createElement('textarea');textarea.placeholder=t(placeholderKey);textarea.maxLength=1500;textarea.value=value==='—'?'':value;textarea.setAttribute('aria-label',t(placeholderKey));
  if(choices.length){const wrap=choiceButtons(choices,value,choice=>{textarea.value=choice;},choices.length===3?['✓','○','❔']:['☀','📅','🗓','❔']);form.append(wrap);textarea.addEventListener('input',()=>wrap.querySelectorAll('button').forEach(b=>{b.classList.remove('selected');b.setAttribute('aria-pressed','false');}));}
  const b=document.createElement('button');b.type='button';b.className='primary-btn next-btn';b.textContent=t(nextKey);b.onclick=()=>callback(textarea.value.trim()||'—');
  form.append(textarea,b);return form;
}
function addBubble(text,who='bot',answer='',character='sutin'){
  const row=document.createElement('div');row.className='message-row '+who;
  const content=document.createElement('div');content.className='message-content';
  const name=document.createElement('span');name.className='message-name';name.textContent=who==='user'?child.name:characterName(character);
  const bubble=document.createElement('div');bubble.className='bubble';bubble.textContent=answer||text;
  content.append(name,bubble);row.append(content);$('chatMessages').append(row);
}
function characterName(){return t('kidGuide');}
function setProgress(current,total){
  const value=Math.round(current/total*100);
  $('progressLabel').textContent=total? t('kidStep').replace('{current}',current).replace('{total}',total):t('kidReview');
  $('chatProgress').style.width=(total?value:100)+'%';
  const track=document.querySelector('#chatScreen [role=progressbar]');track?.setAttribute('aria-valuenow',String(total?value:100));track?.setAttribute('aria-label',t('progress'));
}
function showCategories(){
  stopVoice();voiceNotice('');show('categoryScreen');
  const select=$('chatCategorySelect');select.replaceChildren();
  const placeholder=new Option(t('chooseTopic'),'');placeholder.disabled=true;select.append(placeholder);
  SchoolCareTopics.keys.forEach(key=>select.append(new Option(SchoolCareTopics.label(key),key)));
  select.value=SchoolCareTopics.keys.includes(selectedCat)?selectedCat:'';
  window.scrollTo({top:0,behavior:'instant'});
}
const cats=Object.fromEntries(SchoolCareTopics.keys.map(key=>[key,{titleKey:'topic_'+key,key:'sutin'}]));
$('chatTopicForm').addEventListener('submit',event=>{event.preventDefault();if(event.target.reportValidity())startCategory($('chatCategorySelect').value);});
function startCategory(key){
  if(!cats[key])return;
  // A changed topic must not carry answers from an earlier topic into the request.
  if(selectedCat!==key)for(const answer of Object.keys(child.answers))if(!/^(welcome_[0-3]|details)$/.test(answer))delete child.answers[answer];
  selectedCat=key;categoryStep=-1;editingReview=false;renderCategoryQuestion();
}
function renderCategoryQuestion(){
  const key=selectedCat,c=cats[key],questions=t('catQs')[key];
  if(categoryStep<0){
    promptView(t('categoryIntro')[key],0,questions.length,c.key);
    const next=document.createElement('button');next.className='primary-btn next-choice-btn';next.type='button';next.textContent=t('continue')+' →';next.onclick=()=>{categoryStep=0;renderCategoryQuestion();};$('answerArea').append(next);backButton(showCategories);return;
  }
  promptView(questions[categoryStep],categoryStep+1,questions.length,c.key);$('answerArea').append(hint('kidOptional'));
  const duration=categoryStep===1;
  const choices=duration?['kidToday','kidDays','kidWeek','kidNotSure'].map(t):[];
  const form=makeTextForm('answerPlaceholder','next',value=>{
    child.answers[key+'_'+categoryStep]=value;
    if(editingReview){editingReview=false;renderChatReview();return;}
    categoryStep++;if(categoryStep<questions.length)renderCategoryQuestion();else renderChatReview();
  },child.answers[key+'_'+categoryStep]||'',choices);
  $('answerArea').append(form);
  backButton(()=>{if(editingReview){editingReview=false;renderChatReview();}else{categoryStep--;renderCategoryQuestion();}});
}
function renderChatReview(){
  promptView(t('kidReview'),0,0);stopVoice();$('answerArea').replaceChildren();
  $('answerArea').append(hint('kidReviewHint'),createVoiceButton(t('kidReviewHint'),'sutin'));
  const list=document.createElement('dl');list.className='kid-review';
  const row=(question,answer,edit)=>{
    const div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=question;dd.textContent=answer&&answer!=='—'?answer:t('kidNoAnswer');div.append(dt,dd);
    const b=document.createElement('button');b.type='button';b.textContent=t('kidChange');b.setAttribute('aria-label',t('kidChange')+': '+question);b.onclick=edit;div.append(b);list.append(div);
  };
  row(t('summaryCategory'),t(cats[selectedCat].titleKey),()=>{editingReview=false;showCategories();});
  t('questionWelcome').forEach((q,i)=>row(q,child.answers['welcome_'+i],()=>{editingReview=true;welcomeStep=i;renderQuestion();}));
  t('catQs')[selectedCat].forEach((q,i)=>row(q,child.answers[selectedCat+'_'+i],()=>{editingReview=true;categoryStep=i;renderCategoryQuestion();}));
  const send=document.createElement('button');send.id='sendChatRequest';send.type='button';send.className='primary-btn';send.textContent=t('kidSend');send.onclick=()=>{send.disabled=true;finishCategory();};
  $('answerArea').append(list,send);backButton(()=>{categoryStep=t('catQs')[selectedCat].length-1;renderCategoryQuestion();});
  speakAIVoice(t('kidReviewHint'));
}
function showCheckInDone(){
  child.answers={};selectedCat='';chatSubmissionId=null;editingReview=false;
  promptView(t('kidNoProblem'),0,0);$('progressLabel').textContent=t('kidGuide');
  const home=document.createElement('button');home.type='button';home.className='primary-btn';home.textContent=t('kidHome');home.onclick=()=>SchoolCare.open();$('answerArea').append(home);
}
async function saveSubmissionToFirestore(){
  if(chatSaveBusy)return;chatSaveBusy=true;
  const owner=SchoolCare.profile?.uid;
  const sending=$('finishSendingText');sending.textContent=t('kidSaving');$('finishTitle').textContent=t('kidSaving');$('retryChatSave').classList.add('hidden');
  chatSubmissionId ||= crypto.randomUUID();const submittedId=chatSubmissionId;
  try{
    const result=await SchoolCare.api('submitRequest',{id:submittedId,type:'physical',categoryKey:selectedCat||'other',description:child.answers.details||'',answers:{...child.answers}});
    if(owner!==SchoolCare.profile?.uid||submittedId!==chatSubmissionId)return;
    $('finishTitle').textContent=t('kidSent');sending.textContent=t('requestSaved')+' '+result.reference;$('finishMessage').textContent=t('thanks');
  }catch(error){if(owner===SchoolCare.profile?.uid&&submittedId===chatSubmissionId){$('finishTitle').textContent=t('errorService');sending.textContent=SchoolCare.error(error);$('retryChatSave').classList.remove('hidden');}}
  finally{chatSaveBusy=false;}
}
$('retryChatSave')?.addEventListener('click',saveSubmissionToFirestore);
function finishCategory(){
  stopVoice();show('finishScreen');$('finishMessage').textContent='';$('finishSummary').replaceChildren();
  const line=document.createElement('p');line.textContent=t('summaryCategory')+': '+t((cats[selectedCat]||cats.other).titleKey);$('finishSummary').append(line);
  saveSubmissionToFirestore();window.scrollTo({top:0,behavior:'instant'});
}
$('restartBtn')?.addEventListener('click',leaveStudentChat);
function leaveStudentChat(){stopVoice();child.answers={};chatSubmissionId=null;editingReview=false;SchoolCare.open();}
$('finishRestart')?.addEventListener('click',leaveStudentChat);
$('chatDashboardBtn')?.addEventListener('click',leaveStudentChat);
document.querySelectorAll('[data-chat-home]').forEach(b=>b.addEventListener('click',leaveStudentChat));

// Clear the previous student's rendered review as well as the in-memory draft.
let chatOwnerUid=null;
SchoolCare.onChange(profile=>{
  const uid=profile?.role==='student'?profile.uid:null;
  if(uid===chatOwnerUid)return;
  chatOwnerUid=uid;stopVoice();child.answers={};selectedCat='';chatSubmissionId=null;editingReview=false;
  for(const id of ['chatMessages','answerArea','finishSummary','finishMessage','finishSendingText'])$(id)?.replaceChildren();
  if($('welcomeName'))$('welcomeName').textContent='';
});
