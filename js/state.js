const $ = id => document.getElementById(id);
const screenIds = ['loadingScreen', 'languageScreen', 'portalSelectScreen', 'loginScreen', 'welcomeScreen', 'chatScreen', 'categoryScreen', 'finishScreen', 'studentReplyScreen', 'workspaceScreen'];

function show(id) {
  if (typeof stopVoice === "function") stopVoice();
  const protectedScreens = ['welcomeScreen','chatScreen','categoryScreen','finishScreen','studentReplyScreen','workspaceScreen'];
  if (protectedScreens.includes(id) && (typeof SchoolCare === 'undefined' || !SchoolCare.profile)) id = 'loginScreen';
  screenIds.forEach(s => {
    const el = $(s);
    if (!el) return;
    if (s === id) {
      el.classList.remove('hidden');
      // Re-trigger smooth CSS fade/slide animation
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    } else {
      el.classList.add('hidden');
    }
  });
}

let child = { name: '', admissionNo: '', school: '', gramaSeva: '', phone: '', grade: '', answers: {} };
let studentAuthMode = 'register'; // 'register' | 'login'
let lang = 'si';
let welcomeStep = 0;
let selectedCat = '';
let speechEnabled = true;
let latestOfficerRecords = [];

// Only the language preference is persisted by this application. Legacy local records are not read or overwritten.
