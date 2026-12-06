// One delegated handler for portal navigation. Questionnaire handlers remain in student-flow.js.
document.addEventListener('click', e => {
  const id=e.target.closest('button')?.id;
  if(id==='portalBackToLang'||id==='changeLanguage'){show('languageScreen');return;}
  if(id==='backToPortalSelect'){show('portalSelectScreen');return;}
  if(id==='btnPortalStudentRegister'||id==='btnPortalStudentLogin'){
    applyStudentAuthMode(id==='btnPortalStudentRegister'?'register':'login');show('loginScreen');SchoolCare.loadPublic().catch(()=>showStudentError(t('errorService')));return;
  }
  if(id==='btnPortalOfficerLogin')window.__schoolCareOpenOfficerPortal('login');
});

$('studentResetPassword').onclick=async()=>{try{await SchoolCare.reset($('childAdmission').value.trim());showStudentError(t('resetSent'));}catch(err){showStudentError(SchoolCare.error(err));}};
try { setLang(localStorage.getItem('schoolcare-lang') || 'si'); } catch { setLang('si'); }
applyStudentAuthMode('register');
