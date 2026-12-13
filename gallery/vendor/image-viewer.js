// Shared full-size viewer for project images in the site and gallery.
export function bindImageViewer(root, scrollContainer = root) {
  const pictures = [...root.querySelectorAll('[data-full-image]')];
  if (pictures.length) {
    const viewer = document.createElement('dialog'); viewer.className = 'cs-lightbox';
    viewer.setAttribute('aria-label', 'Full-size project image');
    viewer.innerHTML = `<div class="cs-lightbox-top"><span class="mono cs-image-count"></span><button type="button" class="cs-lightbox-close" autofocus>Close ×</button></div><img class="cs-lightbox-image" alt=""><div class="cs-lightbox-bottom"><button type="button" data-picture-step="-1" aria-label="Previous image">←</button><p class="cs-lightbox-caption"></p><button type="button" data-picture-step="1" aria-label="Next image">→</button></div>`;
    root.appendChild(viewer);
    let active = 0, trigger = null, overflow = '';
    const show = (index) => {
      active = (index + pictures.length) % pictures.length;
      const source = pictures[active], image = viewer.querySelector('img');
      image.src = source.dataset.fullImage; image.alt = source.dataset.imageCaption;
      viewer.querySelector('.cs-lightbox-caption').textContent = image.alt;
      viewer.querySelector('.cs-image-count').textContent = `${active + 1} / ${pictures.length}`;
    };
    pictures.forEach((button, index) => button.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      trigger = button; show(index); overflow = scrollContainer.style.overflow; scrollContainer.style.overflow = 'hidden'; viewer.showModal();
    }));
    viewer.querySelector('.cs-lightbox-close').addEventListener('click', () => viewer.close());
    viewer.querySelectorAll('[data-picture-step]').forEach((button) => button.addEventListener('click', () => show(active + Number(button.dataset.pictureStep))));
    viewer.addEventListener('keydown', (event) => {
      if (['Escape', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.stopPropagation();
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); show(active + (event.key === 'ArrowLeft' ? -1 : 1)); }
    });
    viewer.addEventListener('click', (event) => {
      if (event.target !== viewer) return;
      const r = viewer.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
    });
    viewer.addEventListener('close', () => { scrollContainer.style.overflow = overflow; if (trigger?.isConnected) trigger.focus({ preventScroll: true }); });
  }
}
