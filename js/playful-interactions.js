/* Decorative feedback only; existing button actions and audio stay unchanged. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const studentScreens = '.screen, #chatScreen, #workspaceScreen.sc-student';
  const directions = [[0, -34], [30, -18], [30, 18], [0, 34], [-30, 18], [-30, -18]];
  let layer;

  document.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button || button.matches(':disabled, [aria-disabled="true"]') ||
        !button.closest(studentScreens) || reducedMotion.matches || document.hidden) return;
    const bounds = button.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    if (!layer?.isConnected) {
      layer = document.createElement('div');
      layer.className = 'play-effects';
      layer.setAttribute('aria-hidden', 'true');
      document.body.append(layer);
    }
    // Bound transient decorations even during repeated taps.
    if (layer.childElementCount >= 5) layer.firstElementChild.remove();
    const effect = document.createElement('span');
    effect.className = 'play-click';
    const x = event.detail ? event.clientX : bounds.left + bounds.width / 2;
    const y = event.detail ? event.clientY : bounds.top + bounds.height / 2;
    effect.style.left = `${x}px`;
    effect.style.top = `${y}px`;
    for (const [dx, dy] of directions) {
      const dot = document.createElement('i');
      dot.style.setProperty('--hop-x', `${dx}px`);
      dot.style.setProperty('--hop-y', `${dy}px`);
      effect.append(dot);
    }
    layer.append(effect);
    window.setTimeout(() => {
      effect.remove();
      if (layer && !layer.childElementCount) { layer.remove(); layer = null; }
    }, 800);
  }, {capture: true});

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) { layer?.remove(); layer = null; }
  });
})();
