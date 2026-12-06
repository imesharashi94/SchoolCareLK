(function(){
  if (window.__schoolCareLoaderStarted) return;
  window.__schoolCareLoaderStarted = true;
  var duration = 1500;
  var start = Date.now();
  var msgs = ['SchoolCare LK සූදානම් කරනවා...', 'පුංචි යාළුවන්ට ආයුබෝවන්...', 'තව ටිකයි...'];
  var timer = setInterval(function(){
    var elapsed = Date.now() - start;
    var p = Math.min(100, Math.round((elapsed / duration) * 100));
    var bar = document.getElementById('loadingProgress');
    var pct = document.getElementById('loadingPercent');
    var txt = document.getElementById('loadingText');
    if (bar) bar.style.width = p + '%';
    if (pct) pct.textContent = p + '%';
    if (txt) txt.textContent = msgs[Math.min(2, Math.floor(p / 36))];
    if (elapsed >= duration) {
      clearInterval(timer);
      if (bar) bar.style.width = '100%';
      if (pct) pct.textContent = '100%';
      var ls = document.getElementById('loadingScreen');
      var langScr = document.getElementById('languageScreen');
      if (ls) ls.classList.add('hidden');
      if (typeof SchoolCare !== 'undefined' && SchoolCare.profile) SchoolCare.open();
      else if (langScr) langScr.classList.remove('hidden');
    }
  }, 40);
})();
