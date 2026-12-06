const firebaseConfig = {
  apiKey: "AIzaSyAA9hgC_4xRKyVdHY2f0VBzO-xMjgPLY5k",
  authDomain: "schoolhelthlk-fc5c4.firebaseapp.com",
  projectId: "schoolhelthlk-fc5c4",
  storageBucket: "schoolhelthlk-fc5c4.firebasestorage.app",
  messagingSenderId: "276977364833",
  appId: "1:276977364833:web:5ea7ce44aa4de13c1d9f20"
};

let db = null;
let fsApi = null;
let firebaseConnected = false;
let auth = null;
let authApi = null;
let functionsApi = null;
let cloudFunctions = null;
const usingEmulators = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

function withTimeout(promise, ms = 6000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Firebase timeout')), ms);
    Promise.resolve(promise).then(
      val => { clearTimeout(timer); resolve(val); },
      err => { clearTimeout(timer); reject(err); }
    );
  });
}

const firebaseReadyPromise = (async function initFirebaseBackground() {
  try {
    const [appMod, fsMod, authMod, fnMod] = await Promise.all([
      withTimeout(import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"), 6500),
      withTimeout(import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"), 15000),
      withTimeout(import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"), 15000),
      withTimeout(import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js"), 15000)
    ]);
    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(usingEmulators ? {...firebaseConfig, projectId:'demo-schoolcarelk'} : firebaseConfig);
    db = fsMod.getFirestore(app);
    fsApi = fsMod;
    authApi = authMod;
    functionsApi = fnMod;
    auth = authMod.getAuth(app);
    cloudFunctions = fnMod.getFunctions(app, 'asia-south1');
    if (usingEmulators) {
      fsMod.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      authMod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings:true});
      fnMod.connectFunctionsEmulator(cloudFunctions, '127.0.0.1', 5001);
    }
    await authMod.setPersistence(auth, authMod.browserSessionPersistence);
    firebaseConnected = true;
    // Health data must not be sent to Analytics. Enable only after an approved privacy review.
  } catch (e) {
    firebaseConnected = false;
    // The interface shows a translated error; do not log authentication or student data.
  }
})();

async function ensureFirebaseReady(maxWaitMs = 5000) {
  if (db && fsApi) {
    firebaseConnected = true;
    return true;
  }
  try {
    await withTimeout(firebaseReadyPromise, maxWaitMs);
  } catch {}
  firebaseConnected = Boolean(db && fsApi);
  return firebaseConnected;
}

