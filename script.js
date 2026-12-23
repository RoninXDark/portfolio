const nav = document.querySelector('nav');
const toggle = document.querySelector('#toggle');
const menu = document.querySelector('#menu');
const narrow = window.matchMedia('(max-width: 700px)');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
function resizeMenu() {
  // Keep Tab order aligned with the visible navigation.
  if (narrow.matches) toggle.after(menu);
  else nav.querySelector('.brand').after(menu);
  toggle.hidden = !narrow.matches;
  setMenu(false);
}
resizeMenu();
nav.classList.add('ready');
toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
narrow.addEventListener('change', resizeMenu);
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
nav.addEventListener('focusout', event => {
  if (event.relatedTarget && !nav.contains(event.relatedTarget)) setMenu(false);
});

if ('IntersectionObserver' in window && !reduced.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal');
        observer.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll('.project, .split, .archive, .page-card').forEach(item => observer.observe(item));
}

// Compute the filter once. Slider movement only changes the clipping boundary.
function drawEdges(image, canvas) {
  const w = canvas.width = 1200;
  const h = canvas.height = 600;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < gray.length; i++) gray[i] = pixels[4 * i]; // monochrome source
  const output = ctx.createImageData(w, h);
  const dst = output.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const a = gray[i - w - 1], b = gray[i - w], c = gray[i - w + 1];
      const d = gray[i - 1], f = gray[i + 1];
      const g = gray[i + w - 1], k = gray[i + w], m = gray[i + w + 1];
      const gx = c - a + 2 * (f - d) + m - g;
      const gy = g - a + 2 * (k - b) + m - c;
      const strength = Math.sqrt(gx * gx + gy * gy);
      const ink = Math.max(0, strength - 24) * 1.6 + (255 - gray[i]) * .135;
      dst[4 * i] = Math.max(24, 248 - ink);
      dst[4 * i + 1] = Math.max(25, 248 - ink);
      dst[4 * i + 2] = Math.max(23, 245 - ink);
      dst[4 * i + 3] = 255;
    }
  }
  ctx.putImageData(output, 0, 0);
}

function compare(image) {
  const demo = document.querySelector('.demo');
  const canvas = demo.querySelector('canvas');
  const slider = demo.querySelector('input');
  const replay = demo.querySelector('#replay');
  let frame;
  drawEdges(image, canvas);
  demo.querySelector('figcaption span').innerHTML = 'Original &nbsp;/&nbsp; <b>Sobel edges</b>';
  [canvas, slider, replay, demo.querySelector('.scan')].forEach(el => el.hidden = false);

  function update(value) {
    slider.value = value;
    demo.style.setProperty('--cut', value + '%');
    slider.setAttribute('aria-valuetext', Math.round(value) + '% original, ' + (100 - Math.round(value)) + '% edges');
  }
  function stop() { cancelAnimationFrame(frame); }
  function sweep() {
    stop();
    const start = performance.now();
    const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
    function step(now) {
      const t = Math.max(0, Math.min((now - start) / 2300, 1));
      update(t < .6 ? 100 - 93 * ease(t / .6) : 7 + 54 * ease((t - .6) / .4));
      if (t < 1 && !document.hidden && !reduced.matches) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }
  function motion() {
    stop();
    replay.hidden = reduced.matches;
    update(61);
  }
  motion();
  if (!reduced.matches) sweep();
  reduced.addEventListener('change', motion);
  replay.addEventListener('click', sweep);
  slider.addEventListener('pointerdown', stop);
  slider.addEventListener('input', () => { stop(); update(slider.valueAsNumber); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}

const source = document.querySelector('#source');
if (source) {
  if (source.naturalWidth) compare(source);
  else source.addEventListener('load', () => compare(source), { once: true });
}