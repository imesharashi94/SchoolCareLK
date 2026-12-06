// Fixed questionnaire recordings are served by this website. No student text is
// sent to a speech provider. Device-only speech is a fallback for missing clips.
const voiceLocales = {si:'si-LK', en:'en-US', ta:'ta-IN'};
let activeVoiceSessionId = 0;
let promptAudio = null;
let voiceWatchdog = null;
let lastVoicePrompt = null;
function unlockAudioEngine(){ window.speechSynthesis?.getVoices(); }
function syncVoiceControls(){
  const button=$('toggleVoiceBtn');if(!button)return;
  button.classList.toggle('active',speechEnabled);
  button.setAttribute('aria-pressed',String(speechEnabled));
  button.textContent=(speechEnabled?'🔊 ':'🔇 ')+t(speechEnabled?'kidVoiceOn':'kidVoiceOff');
}
function setLadyDoctorSpeaking(speaking,caption=''){
  $('ladyDoctorStage')?.classList.toggle('speaking',speaking);
  document.querySelector('.kid-hero')?.classList.toggle('is-speaking',speaking);
  if($('ladyDoctorStatus'))$('ladyDoctorStatus').textContent=t(speaking?'voiceSpeaking':'voiceReady');
  if(caption&&$('ladyDoctorCaption'))$('ladyDoctorCaption').textContent=caption;
}
function stopVoice(){
  activeVoiceSessionId++;
  clearTimeout(voiceWatchdog);
  if(promptAudio){
    promptAudio.onplaying=promptAudio.onended=promptAudio.onerror=promptAudio.onwaiting=null;
    promptAudio.pause();promptAudio.removeAttribute('src');promptAudio.load();
  }
  try{window.speechSynthesis?.cancel();}catch{}
  document.querySelectorAll('.playing').forEach(b=>b.classList.remove('playing'));
  setLadyDoctorSpeaking(false);
}
function findBestNativeVoice(voices,targetLang){
  const desired=(voiceLocales[targetLang]||'en-US').toLowerCase();
  return voices.find(v=>v.localService===true&&v.lang?.toLowerCase()===desired)||
    voices.find(v=>v.localService===true&&v.lang?.toLowerCase().split('-')[0]===desired.split('-')[0]);
}
function speakAIVoice(text,character='sutin',button=null){
  stopVoice();syncVoiceControls();voiceNotice('');
  lastVoicePrompt={text,character,button};
  setLadyDoctorSpeaking(false,text);
  if(!speechEnabled||!String(text||'').trim())return;
  const session=activeVoiceSessionId;
  const live=()=>session===activeVoiceSessionId;
  const started=()=>{if(!live())return;clearTimeout(voiceWatchdog);button?.classList.add('playing');setLadyDoctorSpeaking(true,text);};
  const ended=()=>{if(!live())return;clearTimeout(voiceWatchdog);button?.classList.remove('playing');setLadyDoctorSpeaking(false);};
  const unavailable=()=>{if(!live())return;ended();voiceNotice(t('voiceUnavailable'));};
  let nativeStarted=false;
  const nativeFallback=()=>{
    if(!live()||nativeStarted)return;
    nativeStarted=true;clearTimeout(voiceWatchdog);
    const voice=findBestNativeVoice(window.speechSynthesis?.getVoices()||[],lang);
    if(!voice||typeof SpeechSynthesisUtterance==='undefined'){unavailable();return;}
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.9;
    utterance.onstart=started;utterance.onend=ended;utterance.onerror=unavailable;
    voiceWatchdog=setTimeout(()=>{if(live()){stopVoice();voiceNotice(t('voiceUnavailable'));}},5000);
    try{window.speechSynthesis.speak(utterance);}catch{unavailable();}
  };
  const clip=schoolCareVoiceClips[lang]?.[String(text).replace(/\s+/g,' ').trim()];
  if(!clip){nativeFallback();return;}
  if(!promptAudio){promptAudio=new Audio();promptAudio.preload='auto';}
  promptAudio.src='assets/voice/'+clip;
  promptAudio.onplaying=started;promptAudio.onended=ended;promptAudio.onerror=nativeFallback;
  promptAudio.onwaiting=()=>{if(live()){setLadyDoctorSpeaking(false);$('ladyDoctorStatus').textContent=t('kidVoiceLoading');}};
  $('ladyDoctorStatus').textContent=t('kidVoiceLoading');
  voiceWatchdog=setTimeout(()=>{if(live()){stopVoice();voiceNotice(t('kidVoiceBlocked'));}},10000);
  promptAudio.play().catch(error=>{
    if(!live())return;clearTimeout(voiceWatchdog);ended();
    if(error.name==='NotAllowedError')voiceNotice(t('kidVoiceBlocked'));
    else nativeFallback();
  });
}
$('toggleVoiceBtn')?.addEventListener('click',()=>{
  speechEnabled=!speechEnabled;syncVoiceControls();
  if(!speechEnabled)stopVoice();
  else if(lastVoicePrompt)speakAIVoice(lastVoicePrompt.text,lastVoicePrompt.character,lastVoicePrompt.button);
});
function voiceNotice(message){
  for(const id of ['voiceNotice','dashboardVoiceNotice']){
    const el=$(id);if(!el)continue;el.textContent=message;el.hidden=!message;el.classList.toggle('hidden',!message);
  }
}
// Never keep reading aloud after the student leaves the page or signs out.
window.addEventListener('pagehide',stopVoice);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice();});
