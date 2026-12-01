(() => {
  // Keep the intro title readable as a single phrase for assistive technology.
  document.querySelectorAll('.split').forEach((word, wordIndex) => {
    const text = word.textContent;
    word.setAttribute('aria-label', text);
    word.replaceChildren(...[...text].map((character, index) => {
      const span = document.createElement('span');
      span.className = 'ch';
      span.style.setProperty('--i', index + wordIndex * 8);
      span.textContent = character === ' ' ? '\u00a0' : character;
      span.setAttribute('aria-hidden', 'true');
      return span;
    }));
  });

  const scene = document.querySelector('#scene');
  const tag = document.querySelector('#tag');
  const hideTag = () => tag.classList.remove('is-on');
  function showTag(button) {
    const sceneRect = scene.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    tag.textContent = button.dataset.label;
    tag.style.left = `${Math.max(0, Math.min(buttonRect.left - sceneRect.left, sceneRect.width - tag.offsetWidth))}px`;
    tag.style.top = `${buttonRect.bottom - sceneRect.top - 30}px`;
    tag.classList.add('is-on');
  }
  scene.querySelectorAll('.stage--shelf [data-topic]').forEach(button => {
    button.addEventListener('pointerenter', () => showTag(button));
    button.addEventListener('focus', () => showTag(button));
    button.addEventListener('pointerleave', hideTag);
    button.addEventListener('blur', hideTag);
    button.addEventListener('click', hideTag);
  });
  window.addEventListener('resize', hideTag);
})();
