// The chair turns independently; only two masked eye regions change expression.
(() => {
  const chair = document.querySelector('#chairTurn');
  const toggle = document.querySelector('#eyeMotionToggle');
  const dialog = document.querySelector('#interestDialog');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const timers = new Set();
  if (new URLSearchParams(location.search).get('view') === 'front') {
    chair.classList.add('is-instant');
    chair.dataset.facing = 'front';
    chair.setAttribute('aria-pressed', 'true');
    chair.setAttribute('aria-label', 'Turn the chair back to the desk');
  }
  let paused = false;
  let visible = true;
  let framesReady = false;
  let running = false;

  function later(callback, delay) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (running) callback();
    }, delay);
    timers.add(timer);
  }

  function blink() {
    chair.dataset.blink = 'closed';
    later(() => { chair.dataset.blink = 'open'; }, 130);
    later(blink, 3400 + Math.random() * 2600);
  }

  function glance() {
    chair.dataset.gaze = chair.dataset.gaze === 'left' ? 'right' : 'left';
    later(glance, 2100 + Math.random() * 2200);
  }

  function stop() {
    running = false;
    timers.forEach(clearTimeout);
    timers.clear();
    chair.dataset.gaze = 'left';
    chair.dataset.blink = 'open';
  }

  function syncMotion() {
    const facingForward = chair.dataset.facing === 'front';
    toggle.hidden = !facingForward || reducedMotion.matches;
    toggle.textContent = paused ? 'Resume eye motion' : 'Pause eye motion';
    toggle.setAttribute('aria-pressed', String(paused));
    const shouldRun = facingForward && !paused && !reducedMotion.matches &&
      visible && !document.hidden && !dialog.open && framesReady;
    chair.dataset.eyesActive = String(shouldRun);
    if (shouldRun === running) return;
    if (!shouldRun) {
      stop();
      return;
    }
    running = true;
    later(blink, 1100);
    later(glance, 1600);
  }

  chair.addEventListener('click', (event) => {
    const faceForward = chair.dataset.facing !== 'front';
    // Keyboard activation switches instantly; pointer activation swivels.
    chair.classList.toggle('is-instant', event.detail === 0);
    chair.dataset.facing = faceForward ? 'front' : 'back';
    chair.setAttribute('aria-pressed', String(faceForward));
    chair.setAttribute('aria-label', faceForward
      ? 'Turn the chair back to the desk'
      : 'Turn the chair to meet Feshi');
    syncMotion();
  });

  toggle.addEventListener('click', () => {
    paused = !paused;
    syncMotion();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }, { threshold: 0.1 }).observe(chair);
  dialog.addEventListener('toggle', syncMotion);
  dialog.addEventListener('close', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', syncMotion);

  // Small API for the story player (about.js): turn the chair with the normal swivel (or instantly).
  window.feshiChair = {
    face(front, animated = true) {
      if ((chair.dataset.facing === 'front') === front) return;
      chair.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: animated ? 1 : 0 }));
    },
    get facing() { return chair.dataset.facing; },
  };

  Promise.allSettled([...chair.querySelectorAll('.chair-eye-state')].map(image => image.decode()))
    .then(() => {
      framesReady = [...chair.querySelectorAll('.chair-eye-state')]
        .every(image => image.complete && image.naturalWidth > 0);
      syncMotion();
    });
  syncMotion();
})();
