/* ============================================================
   مَرْحَبًا: the first screen.

   - The aerial loop. The still paints with the page; the video is
     asked for only after load, the tall cut on a portrait screen,
     AV1 where the browser plays it. It fades in over the still
     (its first frame) and pauses whenever it is off screen. Reduced
     motion, Save-Data and a slow connection keep the still.
   - The sink. --p runs from 0 at the top to 1 once the section has
     scrolled away, on the section and on the seam under it. The CSS
     turns it into the camera pushing in, the greeting fading, and the
     clouds rushing up over the seam.
   - The room. The pointer tips the layers by their depth, on springs,
     like the news below.
   ============================================================ */

import { $, el, clamp, reduced, tick, whileVisible, cloudDrift, spring, step } from './util.js';

const PAPER = '#FBFAF9';

/* The loose clouds over the seam: [inline-start %, rise rem, depth].
   Depth runs from 0, far away, to 1, against the lens. Everything else
   follows from it, as with القرد والغيلم's figs: a far cloud is small,
   hazed and slow, a near one is big and quick, and anything off the
   middle distance is out of focus. So the bank pulls apart into layers
   as the camera falls through it, instead of moving as one sheet. */
const PUFFS = [
  [-4, 1, 0.06], [30, 2, 0.12], [66, 0, 0.08],
  [10, 3, 0.36], [48, 4, 0.42], [86, 2, 0.38],
  [-8, 0, 0.68], [58, 1, 0.74],
  [24, 0, 0.95]
];

export function initWelcome() {
  const section = $('#welcome');
  if (!section) return;
  const seam = section.nextElementSibling?.classList.contains('seam--welcome') ? section.nextElementSibling : null;
  const video = $('#welcomeVideo');
  const news = $('#news');
  const still = reduced.matches;

  document.documentElement.classList.add('has-welcome');

  /* the news header rises in when it is reached, not on load below the fold */
  if (news) {
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      news.classList.add('is-reached');
      io.disconnect();
    }, { rootMargin: '0px 0px -25% 0px' }).observe(news);
  }

  buildPuffs();
  paintTheme();
  playLoop();
  if (still) return;

  /* ---- the sink ---- */
  let lastP = -1;
  const sink = () => {
    const r = section.getBoundingClientRect();
    const p = clamp(-r.top / (r.height || 1), 0, 1);
    if (Math.abs(p - lastP) < 0.0005) return;
    lastP = p;
    const v = p.toFixed(4);
    section.style.setProperty('--p', v);
    seam?.style.setProperty('--p', v);
  };
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; sink(); });
  }, { passive: true });
  addEventListener('resize', sink, { passive: true });
  sink();
  if (seam) whileVisible(seam, cloudDrift(seam), '20% 0px');

  /* ---- the room: the pointer, on springs ---- */
  if (!matchMedia('(pointer: fine)').matches) return;
  const sx = spring(0.9, 1);
  const sy = spring(0.9, 1);
  let stop = null;
  let last = 0;
  const loop = (t) => {
    const dt = last ? Math.min((t - last) / 1000, 1 / 30) : 0;
    last = t;
    const live = step(sx, dt) | step(sy, dt);
    section.style.setProperty('--px', sx.x.toFixed(4));
    section.style.setProperty('--py', sy.x.toFixed(4));
    if (!live) { stop(); stop = null; last = 0; }
  };
  section.addEventListener('pointermove', (e) => {
    sx.to = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
    sy.to = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
    if (!stop) stop = tick(loop);
  }, { passive: true });
  section.addEventListener('pointerleave', () => {
    sx.to = sy.to = 0;
    if (!stop) stop = tick(loop);
  });

  /* ------------------------------------------------------------------ */

  function buildPuffs() {
    const host = $('#welcomePuffs');
    if (!host) return;
    /* the blur sits on a wrapper: on the cloud itself the mask would cut
       it back to a hard edge */
    PUFFS.forEach(([x, rise, z], i) => {
      const w = 10 + z * 28;                       /* rem */
      const blur = Math.abs(z - 0.42) * 18;        /* px, sharp in the middle distance */
      const top = w * 372 / 721 - 9 + rise;        /* how far it stands above the seam */
      host.append(el('span', {
        class: 'seam__puff',
        style: `inset-inline-start:${x}%;--rise:${rise}rem;width:${w.toFixed(1)}rem;z-index:${Math.round(z * 10)};`
             + `--blur:${blur.toFixed(1)}px;--haze:${(0.7 + z * 0.3).toFixed(2)};`
             /* waits just under the fold, then climbs at its own speed */
             + `--wait:${Math.max(top, 0).toFixed(1)}rem;--speed:${(25 + z * 65).toFixed(0)}svh`
      }, el('i', { class: 'cloud', 'data-seed': String(i + 1), 'data-flip': i % 2 ? '1' : null })));
    });
  }

  /* While the welcome is under the bar, the bar is white glass with ink
     on it (the CSS darkens the usual logo, so it stays the same mark), and
     the browser's own bar is paper to match. Past it, both
     go back to the news's colours (js/hero.js sets the theme there). */
  function paintTheme() {
    const meta = document.querySelector('meta[name=theme-color]');
    const nav = $('#nav');
    new IntersectionObserver(([e]) => {
      const light = e.isIntersecting;
      nav?.classList.toggle('nav--light', light);
      if (!meta) return;
      if (light) meta.setAttribute('content', PAPER);
      else if (news) meta.setAttribute('content', getComputedStyle(news).getPropertyValue('--tone-bg').trim() || PAPER);
    }, { rootMargin: '0px 0px -94% 0px' }).observe(section);
  }

  function playLoop() {
    if (!video || still) return;
    const net = navigator.connection;
    if (net && (net.saveData || /(^|-)(2g|3g)$/.test(net.effectiveType || ''))) return;

    const start = () => {
      const tall = matchMedia('(max-aspect-ratio: 4/5)').matches;
      const name = tall ? 'welcome-tall' : 'welcome';
      const av1 = video.canPlayType('video/mp4; codecs="av01.0.08M.08"') === 'probably';
      video.src = `assets/video/${name}${av1 ? '-av1' : ''}.mp4`;
      video.addEventListener('playing', () => video.classList.add('is-playing'), { once: true });
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) video.play().catch(() => {});
        else video.pause();
      }).observe(section);
    };
    if (document.readyState === 'complete') start();
    else addEventListener('load', start, { once: true });
  }
}
