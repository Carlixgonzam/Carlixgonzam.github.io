const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* Galleries: one scroll-snap track per case; arrows, counter and keys follow the scroll position. */
document.querySelectorAll('[data-gallery]').forEach(gallery => {
  const track = gallery.querySelector('.gallery-track');
  const shots = [...track.querySelectorAll('.shot')];
  const prev = gallery.querySelector('.gallery-prev');
  const next = gallery.querySelector('.gallery-next');
  const count = gallery.querySelector('.gallery-count');
  let current = 0;

  // The counter shows the range in view ("1–3 de 5") because wide screens show several images at once.
  const update = () => {
    const left = track.scrollLeft;
    const right = left + track.clientWidth;
    const pos = shot => shot.offsetLeft - track.offsetLeft;
    let first = shots.findIndex(shot => pos(shot) + shot.offsetWidth * 0.5 >= left);
    if (first < 0) first = shots.length - 1;
    let last = first;
    shots.forEach((shot, i) => { if (i > first && pos(shot) + shot.offsetWidth * 0.9 <= right) last = i; });
    current = first;
    count.textContent = (first === last ? first + 1 : first + 1 + '–' + (last + 1)) + ' de ' + shots.length;
    prev.disabled = left <= 4;
    next.disabled = right >= track.scrollWidth - 4;
    // When every image fits, the controls have nothing to do.
    gallery.classList.toggle('gallery-fits', track.scrollWidth <= track.clientWidth + 4);
  };
  const go = index => {
    const target = shots[Math.max(0, Math.min(shots.length - 1, index))];
    track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  };

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(current + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(current - 1); }
  });
  let frame = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener('resize', update);
  update();
});

/* Lightbox: native <dialog> keeps focus inside and closes with Escape. */
const lightbox = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxCaption = document.querySelector('#lightbox-caption');
let opener = null;
document.querySelectorAll('.shot-open').forEach(button => {
  const img = button.querySelector('img');
  const caption = button.closest('figure').querySelector('figcaption');
  button.setAttribute('aria-label', 'Ampliar: ' + img.alt);
  button.addEventListener('click', () => {
    if (typeof lightbox.showModal !== 'function') { window.open(img.currentSrc || img.src, '_blank', 'noopener'); return; }
    opener = button;
    lightboxImage.src = img.currentSrc || img.src;
    lightboxImage.alt = img.alt;
    lightboxCaption.textContent = caption.textContent;
    lightbox.showModal();
  });
});
lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
lightbox.addEventListener('close', () => { lightboxImage.removeAttribute('src'); opener?.focus(); });

/* Code tabs (WAI-ARIA tabs pattern) */
document.querySelectorAll('.code-tabs').forEach(list => {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const select = tab => tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in keys)) return;
      event.preventDefault();
      const target = tabs[(keys[event.key] + tabs.length) % tabs.length];
      select(target);
      target.focus();
    });
  });
});

/* Copy buttons */
document.querySelectorAll('.code-copy').forEach(button => {
  button.addEventListener('click', async () => {
    const code = button.closest('.code-panel, .code').querySelector('pre code').textContent;
    try { await navigator.clipboard.writeText(code); button.textContent = 'Copiado'; }
    catch { button.textContent = 'No disponible'; }
    setTimeout(() => { button.textContent = 'Copiar'; }, 1800);
  });
});

/* Archive search */
const search = document.querySelector('#archive-search');
const rows = [...document.querySelectorAll('.archive-list a')];
const count = document.querySelector('#archive-count');
const empty = document.querySelector('#archive-empty');
const normalize = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es');
function filterArchive() {
  const query = normalize(search.value.trim());
  let shown = 0;
  rows.forEach(row => {
    const visible = !query || normalize(row.textContent).includes(query);
    row.hidden = !visible;
    shown += Number(visible);
  });
  count.textContent = shown === 1 ? '1 proyecto' : shown + ' proyectos';
  empty.hidden = shown > 0;
}
search.addEventListener('input', filterArchive);
filterArchive();
