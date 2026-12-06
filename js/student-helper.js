// One scalable, animated companion for the dashboard and guided conversation.
const SchoolCareHelper = (() => {
  let instance = 0;
  function markup() {
    const id = 'careBuddy' + ++instance;
    return `<div class="care-buddy" aria-hidden="true">
      <svg viewBox="0 0 320 340" xmlns="http://www.w3.org/2000/svg" focusable="false">
        <defs>
          <linearGradient id="${id}Shell" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--buddy-light)"/><stop offset=".5" stop-color="var(--buddy-shell)"/><stop offset="1" stop-color="var(--buddy-edge)"/></linearGradient>
          <linearGradient id="${id}Suit" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--buddy-highlight)"/><stop offset=".5" stop-color="var(--brand)"/><stop offset="1" stop-color="var(--buddy-shade)"/></linearGradient>
          <linearGradient id="${id}Face" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--card)"/><stop offset="1" stop-color="var(--bg)"/></linearGradient>
          <radialGradient id="${id}Glow"><stop stop-color="var(--brand)" stop-opacity=".35"/><stop offset="1" stop-color="var(--brand)" stop-opacity="0"/></radialGradient>
        </defs>
        <circle cx="160" cy="165" r="154" fill="url(#${id}Glow)"/>
        <g class="buddy-orbit" fill="none" stroke="var(--accent)"><ellipse cx="160" cy="173" rx="143" ry="115" stroke-opacity=".2" stroke-dasharray="4 11"/><circle cx="25" cy="130" r="5" fill="var(--accent)" stroke="none"/><circle cx="286" cy="221" r="7" fill="var(--accent)" stroke="none"/></g>
        <g class="buddy-sparkles" fill="var(--accent)"><path d="m257 49 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/><path d="m45 225 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/><circle cx="65" cy="66" r="3"/></g>
        <ellipse class="buddy-shadow" cx="160" cy="310" rx="65" ry="11" fill="var(--bg)" opacity=".28"/>
        <g class="buddy-float">
          <g class="buddy-arm-left"><path d="M104 214C80 217 64 239 71 255C79 266 92 257 98 244L116 231" fill="url(#${id}Shell)" stroke="var(--buddy-edge)" stroke-width="2"/><path d="m73 248 10-5" stroke="var(--buddy-edge)" stroke-width="3" stroke-linecap="round"/></g>
          <g class="buddy-wave"><path d="M215 217C239 219 254 196 245 177C239 167 226 174 229 186C230 199 218 198 208 203" fill="url(#${id}Shell)" stroke="var(--buddy-edge)" stroke-width="2"/><path d="m239 180-2 9" stroke="var(--buddy-edge)" stroke-width="3" stroke-linecap="round"/></g>
          <path d="M126 265L118 283Q116 295 133 295L148 289L151 267M170 268L175 290Q187 300 201 293L201 280L192 262" fill="url(#${id}Shell)" stroke="var(--buddy-edge)" stroke-width="2"/>
          <path d="M110 208Q109 186 160 186Q211 186 211 208L213 251Q210 282 160 285Q110 282 107 251Z" fill="url(#${id}Suit)" stroke="var(--buddy-shell)" stroke-width="3"/>
          <path d="M124 202Q160 215 195 202" fill="none" stroke="var(--buddy-light)" stroke-width="6" stroke-linecap="round"/>
          <rect x="134" y="222" width="52" height="42" rx="17" fill="var(--buddy-light)"/>
          <path class="buddy-heart" d="M160 252C134 237 151 225 160 237C170 224 187 237 160 252Z" fill="var(--brand)"/>
          <path d="M160 55V38" stroke="var(--buddy-edge)" stroke-width="7" stroke-linecap="round"/><circle class="buddy-antenna" cx="160" cy="30" r="11" fill="var(--accent)"/><circle cx="157" cy="27" r="4" fill="var(--buddy-light)"/>
          <rect x="61" y="111" width="22" height="49" rx="11" fill="url(#${id}Suit)" stroke="var(--buddy-shell)" stroke-width="3"/><rect x="237" y="111" width="22" height="49" rx="11" fill="url(#${id}Suit)" stroke="var(--buddy-shell)" stroke-width="3"/>
          <rect x="76" y="58" width="168" height="143" rx="58" fill="url(#${id}Shell)" stroke="var(--buddy-light)" stroke-width="3"/>
          <path d="M95 99Q104 74 132 74" fill="none" stroke="white" stroke-width="7" stroke-linecap="round" opacity=".85"/>
          <rect x="91" y="88" width="138" height="94" rx="35" fill="url(#${id}Face)" stroke="var(--line)" stroke-width="2"/>
          <path d="M111 101Q150 91 187 97" fill="none" stroke="var(--line)" stroke-width="3" stroke-linecap="round" opacity=".45"/>
          <g class="buddy-eyes"><ellipse cx="131" cy="127" rx="10" ry="14" fill="var(--accent)"/><ellipse cx="189" cy="127" rx="10" ry="14" fill="var(--accent)"/><circle cx="133" cy="123" r="3" fill="white"/><circle cx="191" cy="123" r="3" fill="white"/></g>
          <ellipse cx="111" cy="148" rx="9" ry="4" fill="#ef91ca" opacity=".8"/><ellipse cx="209" cy="148" rx="9" ry="4" fill="#ef91ca" opacity=".8"/>
          <path class="buddy-mouth-closed" d="M148 150Q160 164 172 150" fill="none" stroke="var(--buddy-light)" stroke-width="4" stroke-linecap="round"/>
          <g class="buddy-mouth-open"><ellipse cx="160" cy="154" rx="12" ry="9" fill="var(--buddy-light)"/><ellipse cx="160" cy="158" rx="7" ry="4" fill="#f696d0"/></g>
        </g>
      </svg>
      <div class="buddy-equalizer"><i></i><i></i><i></i><i></i><i></i></div>
    </div>`;
  }
  return {markup};
})();
document.querySelectorAll('[data-care-buddy]').forEach(el=>{el.innerHTML=SchoolCareHelper.markup();});
