/* New workflows extend the existing screens; all records and privileged mutations use Firebase. */
const SchoolCareWorkspace = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label = key => esc(t(key));
  const roles=['student','moh','phm','phi','admin','cpo'];
  const statuses=['submitted','assigned','under_review','follow_up','completed'];
  let view='dashboard', generation=0, lastUid='', lastApproval=null, adminData=null, requestData=null, currentRequest=null;
  let requestType='physical',cursor='',previous=[],offset=0,filters={},draftId=null,noticeRows=[];
  const area=()=>$('workspaceContent');
  const date=v=>{const n=v?.seconds??v?._seconds;const d=n?new Date(n*1000):new Date(v);return Number.isNaN(d.getTime())?'—':d.toLocaleString(({si:'si-LK',ta:'ta-LK',en:'en-GB'})[lang]);};
  const button=(key,action,extra='',cls='sc-button')=>`<button type="button" class="${cls}" data-action="${action}" ${extra}>${label(key)}</button>`;
  const option=(value,key,selected)=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${label(key)}</option>`;
  function field(key,name,value='',type='text',attrs=''){return `<label class="sc-field"><span>${label(key)}</span><input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;}
  function select(key,name,options,attrs=''){return `<label class="sc-field"><span>${label(key)}</span><select name="${name}" ${attrs}>${options}</select></label>`;}
  function check(key,name,checked){return `<label class="sc-check"><input type="checkbox" name="${name}" ${checked?'checked':''}>${label(key)}</label>`;}
  function heading(key,detail=''){return `<div class="sc-heading"><div><h1 tabindex="-1">${label(key)}</h1>${detail?`<p>${label(detail)}</p>`:''}</div>${button('refresh','refresh')}</div>`;}
  function alert(message,isError=false){const el=$('workspaceAlert');el.textContent=message;el.className='sc-alert '+(isError?'sc-error':'');el.hidden=false;}
  function educationFeedback(form,message,isError=false){const el=form.querySelector('[data-education-feedback]');el.textContent=message;el.className='sc-alert '+(isError?'sc-error':'');el.setAttribute('role',isError?'alert':'status');el.hidden=false;if(form.isConnected)el.scrollIntoView({block:'nearest'});}
  function busy(){area().innerHTML=`<p role="status" class="sc-empty">${label('loadingData')}</p>`;$('workspaceAlert').hidden=true;}
  function shell(){const u=SchoolCare.profile;if(!u)return;
    $('workspaceScreen').classList.toggle('sc-student',u.role==='student');
    $('workspaceName').textContent=u.name;$('workspaceRole').textContent=t('role_'+u.role);
    const links=u.role==='admin'?[['dashboard','adminOverview'],['approvals','approveStudents'],['phis','phis'],['users','users'],['routing','requestRouting'],['educationAdmin','educationManage'],['notificationAdmin','notificationManage']]:u.role==='student'?[['dashboard','home'],['requests','myRequests'],['education','education'],['profile','myProfile']]:[['dashboard','home'],['requests','reports'],['profile','myProfile']];
    $('workspaceNav').innerHTML=links.map(([v,k])=>button(k,'nav',`data-view="${v}" ${view===v?'aria-current="page"':''}`,'sc-nav-item')).join('');
    $('workspaceLogout').textContent=t('logout');$('workspaceLanguage').textContent=t('changeLang');$('workspaceNotifications').textContent=t('notifications');
  }
  async function open(next='dashboard'){
    if(!SchoolCare.profile){show('loginScreen');return;}
    stopVoice();view=next;show('workspaceScreen');shell();busy();const run=++generation;
    try{
      if(view==='dashboard'&&SchoolCare.profile.role==='student'){renderStudent();return;}
      if(view==='profile'){renderProfile();return;}
      if(view==='requestForm'){if(requestType!=='physical')await SchoolCare.loadPublic();if(run===generation)renderRequestForm();return;}
      if(view==='notifications'){renderNotifications();return;}
      if(view==='education'){const rows=await SchoolCare.api('educationList');if(run===generation)renderEducation(rows);return;}
      if(SchoolCare.profile.role==='admin'){
        adminData=await SchoolCare.api('adminList',{...filters,...(view==='approvals'?{role:'student',approval:'pending'}:view==='phis'?{role:'phi'}:{}),offset});if(run!==generation)return;renderAdmin();return;
      }
      if(!allowedTypes().includes(requestType))requestType=allowedTypes()[0];
      requestData=await SchoolCare.api('listRequests',{type:requestType,cursor,...filters});if(run===generation)renderRequests();
    }catch(err){if(run===generation){area().innerHTML=`<div class="sc-empty">${label('loadFailed')}${button('retry','refresh')}</div>`;alert(SchoolCare.error(err),true);}}
  }
  function allowedTypes(){const u=SchoolCare.profile;if(u.role==='student')return ['physical','emotional','safeguarding'];if(u.role==='cpo')return ['safeguarding'];return ['physical',...(u.wellbeingAuthorized?['emotional']:[])];}
  function renderStudent(){area().innerHTML=SchoolCareStudent.dashboard(SchoolCare.profile);}
  function renderRequestForm(){if(SchoolCare.profile.approved!==true){area().innerHTML=heading('reports')+`<p class="sc-note">${label('approvalPending')}</p>${button('home','nav','data-view="dashboard"')}`;return;}const type=requestType,enabled=type==='physical'||(type==='emotional'?SchoolCare.publicData.wellbeingApproved:SchoolCare.publicData.safeguardingApproved);
    area().innerHTML=heading('type_'+type,'privateHint')+`<div class="sc-note">${label(type==='safeguarding'?'safeguardingHelp':type==='emotional'?'emotionalSupport':'physicalHint')}</div>`+
      (!enabled?`<p class="sc-alert">${label(type==='emotional'?'wellbeingUnavailable':'workflowPending')}</p>${button('home','nav','data-view="dashboard"')}`:
      `<form id="requestForm" class="sc-panel sc-form">${type==='physical'?select('category','categoryKey',option('','chooseTopic','').replace('<option ','<option disabled ')+SchoolCareTopics.keys.map(k=>option(k,'topic_'+k,'')).join(''),'required'):''}
      <label class="sc-field"><span>${label('descriptionOptional')}</span><textarea name="description" maxlength="1500" rows="5" aria-describedby="requestPrivacy"></textarea></label>
      <p id="requestPrivacy" class="sc-muted">${label('minimalDetails')}</p><button class="sc-button primary" type="submit">${label('submitRequest')}</button></form>`);}
  function renderProfile(){const u=SchoolCare.profile;area().innerHTML=heading('myProfile')+`<dl class="sc-panel sc-details">${[['name',u.name],['role',t('role_'+u.role)],['email',u.email],['approvalStatus',u.role==='student'?t(u.approved===true?'approved':'awaitingApproval'):''],['admission',u.admissionNo],['grade',u.grade]].filter(([,v])=>v).map(([k,v])=>`<div><dt>${label(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p>${label('profileHelp')}</p>${button('passwordReset','ownReset')}`;}
  function metrics(values){return `<div class="sc-metrics">${Object.entries(values).map(([k,n])=>`<div class="sc-metric"><strong>${esc(n)}</strong><span>${label(k)}</span></div>`).join('')}</div>`;}
  function renderRequests(){const student=SchoolCare.profile.role==='student';
    area().innerHTML=heading(student?'myRequests':'reports','requestListHelp')+metrics(Object.fromEntries(statuses.map(s=>['status_'+s,requestData.counts[s]||0])))+
    `<form id="reportFilters" class="sc-filter">${select('requestType','type',allowedTypes().map(v=>option(v,'type_'+v,requestType)).join(''))}${select('status','status',option('','allStatuses',filters.status)+statuses.map(v=>option(v,'status_'+v,filters.status)).join(''))}<button class="sc-button">${label('filter')}</button></form>
    ${field('searchThisPage','reportSearch','','search')}
    <div class="sc-table-wrap"><table class="sc-table"><thead><tr>${['reference','category','status','updated','actions'].map(k=>`<th>${label(k)}</th>`).join('')}</tr></thead><tbody>${requestData.rows.map(r=>`<tr data-search="${esc((r.reference+' '+r.categoryKey).toLowerCase())}"><td><strong>${esc(r.reference)}</strong></td><td>${esc(SchoolCareTopics.label(r.categoryKey))}</td><td><span class="sc-status">${label('status_'+r.status)}</span></td><td>${esc(date(r.updatedAt))}</td><td>${button('view','request',`data-id="${esc(r.id)}" data-type="${esc(r.type)}"`)}</td></tr>`).join('')||`<tr><td colspan="5">${label('noRequests')}</td></tr>`}</tbody></table></div>
    <div class="sc-pagination">${button('previous','previousRequests',previous.length?'':'disabled')}${button('next','nextRequests',requestData.hasMore?'':'disabled')}${!student?button('printReport','print'):''}</div>`;}
  async function showRequest(type,id){busy();const run=++generation;try{const r=await SchoolCare.api('getRequest',{type,id});if(run!==generation)return;currentRequest=r;view='detail';
    area().innerHTML=heading('requestDetails')+`<div class="sc-panel"><div class="sc-heading"><strong class="sc-reference">${esc(r.reference)}</strong><span class="sc-status">${label('status_'+r.status)}</span></div><p>${esc(date(r.createdAt))}</p>${!r.assignedOfficerUid?`<p class="sc-note">${label('requestQueued')}</p>`:''}<h2>${label('descriptionOptional')}</h2><p class="sc-prewrap">${esc(r.description||t('noDescription'))}</p>
    ${Object.keys(r.answers||{}).length?`<h2>${label('allAnswers')}</h2><dl class="sc-details">${Object.entries(r.answers).map(([k,v])=>{let q=k;if(k.startsWith('welcome_'))q=t('questionWelcome')[Number(k.slice(-1))];else if(k==='details')q=t('descriptionOptional');else q=t('catQs')[k.slice(0,k.lastIndexOf('_'))]?.[Number(k.slice(-1))]||k;return `<div><dt>${esc(q)}</dt><dd>${esc(v)}</dd></div>`;}).join('')}</dl>`:''}</div>
    <section class="sc-panel"><h2>${label('replies')}</h2>${r.messages.map(m=>`<article class="sc-message"><strong>${label('role_'+m.authorRole)}</strong><time>${esc(date(m.createdAt))}</time><p class="sc-prewrap">${esc(m.message)}</p></article>`).join('')||`<p>${label('noReplies')}</p>`}</section>
    <section class="sc-panel"><h2>${label('recentActivity')}</h2><ol>${r.activity.map(a=>`<li>${label('status_'+a.status)} · ${esc(date(a.createdAt))}</li>`).join('')}</ol></section>
    ${SchoolCare.profile.role!=='student'?`<form id="updateRequestForm" class="sc-panel sc-form">${select('status','status',statuses.map(s=>option(s,'status_'+s,r.status)).join(''))}${r.assignable?.length?select('assignOfficer','assignedOfficerUid',r.assignable.map(u=>`<option value="${esc(u.uid)}" ${u.uid===r.assignedOfficerUid?'selected':''}>${esc(u.name)} (${label('role_'+u.role)})</option>`).join('')):''}<label class="sc-field"><span>${label('replyOptional')}</span><textarea name="message" maxlength="1500" rows="4"></textarea></label><button class="sc-button primary">${label('save')}</button></form>`:''}
    <div class="sc-quick-links">${button('back','nav','data-view="requests"')}${button('printReport','print')}</div>`;
  }catch(err){area().innerHTML=button('back','nav','data-view="requests"');alert(SchoolCare.error(err),true);}}
  function renderAdmin(){const d=adminData;
    if(view==='dashboard'){area().innerHTML=heading('adminOverview','adminPrivacy')+metrics(d.overview)+`<div class="sc-quick-links">${button('approveStudents','nav','data-view="approvals"')}${button('addPhi','addPhi')}</div><div class="sc-columns"><section class="sc-panel"><h2>${label('recentUsers')}</h2><ul>${d.recent.map(u=>`<li>${esc(u.name||u.email)} · ${label('role_'+u.role)}</li>`).join('')||label('empty')}</ul></section><section class="sc-panel"><h2>${label('recentActivity')}</h2><ul>${d.logs.map(l=>`<li>${label('audit_'+l.action.replaceAll('.','_'))} · ${esc(date(l.createdAt))}<small>${esc(l.actorUid)} → ${esc(l.targetId)}</small></li>`).join('')||label('empty')}</ul></section></div>`;return;}
    if(['users','approvals','phis'].includes(view)){
      area().innerHTML=heading(view==='approvals'?'approveStudents':view==='phis'?'phis':'users',view==='approvals'?'approvalHelp':'adminPrivacy')+`<form id="userFilters" class="sc-filter">${field('search','search',filters.search||'','search')}${view==='users'?select('role','role',option('','allRoles',filters.role)+roles.map(r=>option(r,'role_'+r,filters.role)).join(''))+select('approvalStatus','approval',option('','allStatuses',filters.approval)+option('pending','awaitingApproval',filters.approval)+option('approved','approved',filters.approval)):''}${select('accountStatus','status',option('','allStatuses',filters.status)+option('active','active',filters.status)+option('inactive','inactive',filters.status))}${field('grade','grade',filters.grade||'','number','min="1" max="13"')}<button class="sc-button">${label('filter')}</button></form>${button('addPhi','addPhi')}
      <div class="sc-table-wrap"><table class="sc-table"><thead><tr>${['name','email','role','approvalStatus','accountStatus','registered','actions'].map(k=>`<th>${label(k)}</th>`).join('')}</tr></thead><tbody>${d.users.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email||u.admissionNo)}</td><td>${label('role_'+u.role)}</td><td>${u.role==='student'?label(u.approved===true?'approved':'awaitingApproval'):'—'}</td><td>${label(u.active&&!u.authDisabled?'active':'inactive')}</td><td>${esc(date(u.createdAt))}</td><td class="sc-actions">${u.role==='student'?button(u.approved===true?'revokeApproval':'approveStudent','approveStudent',`data-uid="${esc(u.uid)}" ${u.active&&!u.authDisabled?'':'disabled'}`):''}${button('view','viewUser',`data-uid="${esc(u.uid)}"`)}${button('edit','editUser',`data-uid="${esc(u.uid)}"`)}${button('passwordReset','resetUser',`data-uid="${esc(u.uid)}"`)}${button(u.active?'deactivate':'activate','toggleUser',`data-uid="${esc(u.uid)}"`)}</td></tr>`).join('')||`<tr><td colspan="7">${label('empty')}</td></tr>`}</tbody></table></div><div class="sc-pagination">${button('previous','previousUsers',offset?'':'disabled')}<span>${d.total?offset+1:0}–${offset+d.users.length} / ${d.total}</span>${button('next','nextUsers',offset+25<d.total?'':'disabled')}</div>`;return;
    }
    if(view==='routing'){area().innerHTML=heading('requestRouting','routingHelp')+`<form id="routingForm" class="sc-panel sc-form">${['physical','emotional','safeguarding'].map(type=>select('route_'+type,type,option('','noAssignment',d.routing[type])+d.userOptions.filter(u=>u.active&&(type==='safeguarding'?u.role==='cpo':['moh','phi','phm'].includes(u.role)&&(type!=='emotional'||u.wellbeingAuthorized))).map(u=>`<option value="${esc(u.uid)}" ${d.routing[type]===u.uid?'selected':''}>${esc(u.name)} (${label('role_'+u.role)})</option>`).join(''))).join('')}<button class="sc-button primary">${label('save')}</button></form>`;return;}
    if(view==='educationAdmin'){area().innerHTML=heading('educationManage','educationApproval')+`<form id="educationForm" class="sc-panel sc-form"><p class="sc-muted">${label('educationRequired')}</p>${field('articleId','id','','text',`required maxlength="80" pattern="[A-Za-z0-9_\\-]+" title="${label('articleCodeHelp')}"`)}${select('category','category',['hygiene','nutrition','water','exercise','wellbeing','prevention'].map(k=>option(k,k,'hygiene')).join(''))}${['si','en','ta'].map(l=>field('title_'+l,'title_'+l,'','text','required maxlength="140"')+`<label class="sc-field"><span>${label('body_'+l)}</span><textarea name="body_${l}" maxlength="12000" rows="4" required></textarea></label>`).join('')}${field('reviewReference','reviewReference','','text','required maxlength="200"')}${check('published','published',false)}<p class="sc-muted">${label('educationPublishHelp')}</p><button type="submit" class="sc-button primary">${label('save')}</button><div data-education-feedback role="status" aria-live="polite" hidden></div></form>`;return;}
    if(view==='notificationAdmin'){area().innerHTML=heading('notificationManage','notificationPrivacy')+`<form id="notificationForm" class="sc-panel sc-form"><label class="sc-field"><span>${label('recipients')}</span><select name="recipients" multiple size="8" required>${d.userOptions.filter(u=>u.active).map(u=>`<option value="${esc(u.uid)}">${esc(u.name)} (${label('role_'+u.role)})</option>`).join('')}</select></label>${select('notificationKind','kind',option('announcement','notice_announcement','announcement')+option('account_updated','notice_account_updated','announcement'))}<button class="sc-button primary">${label('sendNotification')}</button></form>`;}
  }
  function modal(title,content){const dialog=$('workspaceDialog');dialog.innerHTML=`<div class="sc-heading"><h2>${label(title)}</h2>${button('close','closeDialog')}</div><div id="dialogAlert" role="alert" hidden></div>${content}`;dialog.showModal();}
  function userForm(uid,readOnly=false){const u=adminData.users.find(x=>x.uid===uid)||{role:'student',active:true,schoolIds:[],areaIds:[]};
    modal(readOnly?'viewUser':'editUser',`<form id="userForm" class="sc-form"><input type="hidden" name="uid" value="${esc(uid||'')}"><fieldset ${readOnly?'disabled':''}>${field('name','name',u.name,'text','required maxlength="80"')}${field('email','email',u.email,'email',uid?'readonly':'required')}${select('role','role',roles.filter(r=>r!=='admin'||u.role==='admin').map(r=>option(r,'role_'+r,u.role)).join(''))}${field('admission','admissionNo',u.admissionNo)}${field('grade','grade',u.grade,'number','min="1" max="13"')}${check('active','active',u.active)}<div id="wellbeingPermission">${check('wellbeingAuthorized','wellbeingAuthorized',u.wellbeingAuthorized)}<p class="sc-muted">${label('wellbeingApprovalHelp')}</p></div>${u.role==='admin'&&adminData.canManageAdmins?check('manageAdmins','canManageAdmins',u.canManageAdmins):''}</fieldset>${readOnly?'':`<button class="sc-button primary">${label('save')}</button>`}</form>`);
    const role=document.querySelector('#userForm [name=role]'),permission=document.querySelector('#userForm [name=wellbeingAuthorized]');
    const update=()=>{const eligible=['moh','phm','phi'].includes(role.value);$('wellbeingPermission').hidden=!eligible;permission.disabled=!eligible;if(!eligible)permission.checked=false;};
    role.addEventListener('change',update);update();
  }
  function phiForm(){modal('addPhi',`<form id="phiForm" class="sc-form">${field('name','name','','text','required maxlength="80"')}${field('email','email','','email','required maxlength="254" autocomplete="off"')}${field('initialPassword','password','','password','required minlength="10" maxlength="128" autocomplete="new-password"')}<p>${label('phiHelp')}</p><button class="sc-button primary">${label('addPhi')}</button></form>`);}
  function renderEducation(rows){area().innerHTML=heading('education','educationIntro')+`<div class="sc-card-grid">${rows.map(a=>`<article class="sc-panel"><span class="sc-status">${label(a.category)}</span><h2>${esc(a.title[lang]||a.title.en)}</h2><p class="sc-prewrap">${esc(a.body[lang]||a.body.en)}</p></article>`).join('')||`<p class="sc-empty">${label('noEducation')}</p>`}</div>`;}
  function renderNotifications(){area().innerHTML=heading('notifications','notificationPrivacy')+(noticeRows===null?`<p>${label('errorService')}</p>`:noticeRows.map(n=>`<article class="sc-panel sc-notification"><div><h2>${label('notice_'+n.kind)}</h2><p>${esc(n.reference||'')}</p><time>${esc(date(n.createdAt))}</time></div>${!n.read?button('markRead','markRead',`data-id="${esc(n.id)}"`):`<span>${label('read')}</span>`}</article>`).join('')||`<p class="sc-empty">${label('noNotifications')}</p>`);}
  function print(){const win=window.open('','_blank');if(!win){alert(t('popupBlocked'),true);return;}const copy=area().cloneNode(true);copy.querySelectorAll('button,form,input,select,textarea').forEach(x=>x.remove());win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>SchoolCare LK</title><style>body{font-family:system-ui;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:8px}small{display:block}p,dd{white-space:pre-wrap}h1{font-size:22px}</style></head><body><h1>SchoolCare LK</h1>'+copy.innerHTML+'</body></html>');win.document.close();setTimeout(()=>win.print(),200);}
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
    if(action==='closeDialog'){$('workspaceDialog').close();return;}
    if(action==='nav'){filters={};cursor='';previous=[];offset=0;open(b.dataset.view);return;}
    if(action==='refresh'){if(view==='detail'&&currentRequest)showRequest(currentRequest.type,currentRequest.id);else open(view);return;}
    if(action==='new'){requestType=b.dataset.type;draftId=crypto.randomUUID();open('requestForm');return;}
    if(action==='chat'){if(SchoolCare.profile?.role!=='student')return;if(SchoolCare.profile.approved!==true){alert(t('approvalPending'));return;}child.answers={};chatSubmissionId=null;$('welcomeName').textContent=child.name;show('welcomeScreen');syncVoiceControls();speakAIVoice(t('kidIntro'));return;}
    if(action==='request'){showRequest(b.dataset.type,b.dataset.id);return;}
    if(action==='nextRequests'){previous.push(cursor);cursor=requestData.cursor;open('requests');return;}
    if(action==='previousRequests'){cursor=previous.pop()||'';open('requests');return;}
    if(action==='nextUsers'||action==='previousUsers'){offset=Math.max(0,offset+(action==='nextUsers'?25:-25));open(view);return;}
    if(['viewUser','editUser'].includes(action)){userForm(b.dataset.uid,action==='viewUser');return;}
    if(action==='addPhi'){phiForm();return;}
    if(action==='print'){print();return;}
    if(b.disabled)return;b.disabled=true;
    try{
      if(action==='approveStudent'){const u=adminData.users.find(u=>u.uid===b.dataset.uid);if(!confirm(t(u.approved===true?'confirmRevokeApproval':'confirmApproveStudent')))return;await SchoolCare.api('adminApproveStudent',{uid:u.uid,approved:u.approved!==true});await open(view);alert(t('saved'));}
      if(action==='toggleUser'){const u=adminData.users.find(u=>u.uid===b.dataset.uid);if(!confirm(t(u.active?'confirmDeactivate':'confirmActivate')))return;await SchoolCare.api('adminSaveUser',{...u,active:!u.active});await open('users');}
      if(action==='resetUser'){if(!confirm(t('confirmReset')))return;const r=await SchoolCare.api('adminResetPassword',{uid:b.dataset.uid});modal('resetLink',`<p>${label('resetLinkHelp')}</p><textarea readonly rows="5" aria-label="${label('resetLink')}">${esc(r.link)}</textarea>`);}
      if(action==='markRead'){await SchoolCare.api('markNotification',{id:b.dataset.id});}
      if(action==='ownReset'){await SchoolCare.reset(SchoolCare.profile.email);alert(t('resetSent'));}
    }catch(err){alert(SchoolCare.error(err),true);}finally{b.disabled=false;}
  });
  document.addEventListener('submit',async e=>{
    const form=e.target;if(!form.closest('#workspaceScreen')&&!form.closest('#workspaceDialog'))return;e.preventDefault();const d=Object.fromEntries(new FormData(form));
    // Form controls named "id" shadow form.id (the education article code is one).
    const formId=form.getAttribute('id');
    if(formId==='userFilters'){filters=d;offset=0;open(view);return;}
    if(formId==='reportFilters'){requestType=d.type;delete d.type;filters=d;cursor='';previous=[];open('requests');return;}
    const b=form.querySelector('[type=submit],button:not([type])');if(b?.disabled)return;if(b)b.disabled=true;
    try{
      if(formId==='requestForm'){draftId||=crypto.randomUUID();const result=await SchoolCare.api('submitRequest',{...d,id:draftId,type:requestType});await showRequest(result.type,result.id);alert(t('requestSaved')+' '+result.reference);draftId=null;}
      if(formId==='updateRequestForm'){await SchoolCare.api('updateRequest',{...d,id:currentRequest.id,type:currentRequest.type,version:currentRequest.version});await showRequest(currentRequest.type,currentRequest.id);alert(t('saved'));}
      if(formId==='userForm'){
        const prior=adminData.users.find(u=>u.uid===d.uid);if(prior&&!confirm(t('confirmPermissions')))return;await SchoolCare.api('adminSaveUser',{...d,active:!!d.active,wellbeingAuthorized:!!d.wellbeingAuthorized,canManageAdmins:adminData.canManageAdmins?!!d.canManageAdmins:!!prior?.canManageAdmins});$('workspaceDialog').close();await open('users');alert(t('saved'));
      }
      if(formId==='phiForm'){await SchoolCare.api('adminAddPhi',d);form.reset();$('workspaceDialog').close();filters={};offset=0;await open('phis');alert(t('saved'));}
      if(formId==='routingForm'){await SchoolCare.api('adminSaveRouting',{routing:{physical:d.physical,emotional:d.emotional,safeguarding:d.safeguarding}});await open('routing');alert(t('saved'));}
      if(formId==='educationForm'){educationFeedback(form,t('educationSaving'));const result=await SchoolCare.api('adminSaveEducation',{id:d.id,category:d.category,published:!!d.published,reviewReference:d.reviewReference,title:{si:d.title_si,en:d.title_en,ta:d.title_ta},body:{si:d.body_si,en:d.body_en,ta:d.body_ta}});educationFeedback(form,t(d.published?'educationSavedPublished':'educationSavedDraft')+' '+result.id);}
      if(formId==='notificationForm'){form.dataset.eventId||=crypto.randomUUID();await SchoolCare.api('adminNotifications',{kind:d.kind,recipients:new FormData(form).getAll('recipients'),id:form.dataset.eventId});alert(t('saved'));form.dataset.eventId='';}
    }catch(err){if(formId==='educationForm')educationFeedback(form,SchoolCare.error(err),true);else if($('workspaceDialog').open){const a=$('dialogAlert');a.textContent=SchoolCare.error(err);a.hidden=false;}else alert(SchoolCare.error(err),true);}finally{if(b)b.disabled=false;}
  });
  document.addEventListener('invalid',e=>{const form=e.target.closest('#educationForm');if(form)educationFeedback(form,t('educationRequired'),true);},true);
  document.addEventListener('input',e=>{if(e.target.name==='reportSearch'){const q=e.target.value.toLowerCase();area().querySelectorAll('tr[data-search]').forEach(row=>row.hidden=!row.dataset.search.includes(q));}});
  $('workspaceLogout').onclick=()=>SchoolCare.signOut();$('workspaceLanguage').onclick=()=>{stopVoice();show('languageScreen');};$('workspaceNotifications').onclick=()=>open('notifications');
  SchoolCare.onChange(profile=>{
    if(!profile){generation++;lastUid='';lastApproval=null;adminData=null;requestData=null;currentRequest=null;noticeRows=[];draftId=null;previous=[];$('notificationCount').textContent='';$('workspaceDialog')?.close();$('workspaceDialog')?.replaceChildren();$('workspaceContent')?.replaceChildren();return;}
    if(profile.uid!==lastUid){lastUid=profile.uid;lastApproval=profile.approved;filters={};cursor='';offset=0;SchoolCare.watchNotifications(rows=>{noticeRows=rows;$('notificationCount').textContent=rows?String(rows.filter(n=>!n.read).length):'!';if(view==='notifications'&&!$('workspaceScreen').classList.contains('hidden'))renderNotifications();});open();}
    else if(profile.approved!==lastApproval){lastApproval=profile.approved;if(['dashboard','requestForm','profile'].includes(view)&&$('languageScreen').classList.contains('hidden'))open(view);else shell();}
    else shell();
  });
  return {open,refreshLanguage:()=>{if(SchoolCare.profile)open(view==='detail'?'requests':view);}};
})();
