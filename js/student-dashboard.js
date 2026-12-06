// Presentation only. Registration, approval and request permissions stay in SchoolCare.
const SchoolCareStudent = (() => {
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const text=key=>esc(t(key));
  function dashboard(profile){
    const card=(type,icon,title,hint)=>`<button class="kid-support ${type}" data-action="new" data-type="${type}"><span class="kid-card-icon" aria-hidden="true">${icon}</span><span><strong>${text(title)}</strong><small>${text(hint)}</small></span><b aria-hidden="true">↗</b></button>`;
    return `<div class="kid-welcome"><div><p class="kid-eyebrow">${text('kidSpace')}</p><h1>${esc(t('kidHello').replace('{name}',profile.name))} <span aria-hidden="true">👋</span></h1></div><span class="kid-sun" aria-hidden="true">☀</span></div>
      ${profile.approved!==true?`<div class="sc-note" role="status">${text('approvalPending')}</div>`:''}
      <section class="kid-hero" aria-labelledby="kidHeroTitle"><div class="kid-hero-copy"><span class="kid-pill">✦ ${text('kidGuide')}</span><h2 id="kidHeroTitle">${text('kidHero')}</h2><p>${text('kidIntro')}</p><div class="kid-hero-actions"><button class="kid-primary" data-action="chat">${text('kidStart')} <span aria-hidden="true">→</span></button><button class="kid-listen" data-student="hello">🔊 ${text('kidHear')}</button></div><small>${text('kidSteps')}</small></div><div class="kid-friend"><div class="kid-speech" aria-hidden="true">💬 <span>♡</span></div>${SchoolCareHelper.markup()}<span class="kid-friend-label">${text('kidGuide')}</span></div></section>
      <section class="kid-mood" aria-labelledby="kidMoodTitle"><div><h2 id="kidMoodTitle">${text('kidMood')}</h2><p>${text('kidMoodHint')}</p></div><div class="kid-mood-buttons">${t('choices')[0].map((v,i)=>`<button data-student="mood" data-mood="${i}"><span aria-hidden="true">${['😊','🤒','🤔'][i]}</span><strong>${esc(v.replace(/[😊🤒]/gu,'').trim())}</strong></button>`).join('')}</div></section>
      <h2 class="kid-section-title">${text('kidChoose')}</h2><div class="kid-support-grid">${card('physical','🩹','kidBody','kidBodyHint')}${card('emotional','💜','kidFeelings','kidFeelingsHint')}${card('safeguarding','🛡️','kidSafety','kidSafetyHint')}</div>
      <div class="kid-links"><button data-action="nav" data-view="requests"><span aria-hidden="true">💌</span><span><strong>${text('myRequests')}</strong><small>${text('kidRequestsHint')}</small></span><b aria-hidden="true">→</b></button><button data-action="nav" data-view="education"><span aria-hidden="true">📚</span><span><strong>${text('education')}</strong><small>${text('kidLearnHint')}</small></span><b aria-hidden="true">→</b></button></div><p id="dashboardVoiceNotice" class="kid-audio-notice" role="status" hidden></p><p class="kid-help">${text('notEmergency')}</p>`;
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-student]');if(!button||SchoolCare.profile?.role!=='student')return;
    if(button.dataset.student==='hello'){speechEnabled=true;syncVoiceControls();speakAIVoice(t('kidIntro'),'sutin',button);}
    if(button.dataset.student==='mood'){
      if(SchoolCare.profile.approved!==true){const note=$('workspaceAlert');note.hidden=false;note.className='sc-note';note.textContent=t('approvalPending');note.scrollIntoView({block:'nearest'});return;}
      beginStudentChat(Number(button.dataset.mood));
    }
  });
  return {dashboard};
})();
