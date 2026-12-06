// The existing officer login dialog now uses the shared Firebase Auth service.
(function(){
 const modal=$('healthOfficerModal');
 if(!modal)return;
 window.__schoolCareOpenOfficerPortal=()=>{
   if(SchoolCare.profile){SchoolCare.open();return;}
   stopVoice();modal.classList.remove('hidden');$('officerLoginId').focus();
 };
 $('closeOfficerModal').onclick=()=>modal.classList.add('hidden');
 modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden');});
 $('officerLoginForm').addEventListener('submit',async e=>{
  e.preventDefault();const button=e.target.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;
  const status=$('officerStatusMsg');status.classList.add('hidden');
  try{await SchoolCare.signIn($('officerLoginId').value.trim(),$('officerLoginPass').value);$('officerLoginPass').value='';modal.classList.add('hidden');SchoolCare.open();}
  catch(err){status.textContent=SchoolCare.error(err);status.classList.remove('hidden');status.classList.add('error');}
  finally{button.disabled=false;}
 });
 document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.altKey&&e.key.toLowerCase()==='l'){e.preventDefault();window.__schoolCareOpenOfficerPortal();}if(e.key==='Escape')modal.classList.add('hidden');
  if(e.key==='Tab'&&!modal.classList.contains('hidden')){const items=[...modal.querySelectorAll('button,input')].filter(x=>x.offsetParent!==null);const a=items[0],b=items.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus();}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus();}}
 });
})();
