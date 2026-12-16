import { initWelcome } from './welcome.js?v=20261216';
import { initHero } from './hero.js?v=20261216';
import { initMarquee } from './marquee.js?v=20261216';
import { initFall } from './fall.js?v=20261216';
import { initAbout } from './about.js?v=20261216';
import { initContribute } from './contribute.js?v=20261216';
import { initWins } from './wins.js?v=20261216';
import { initCommunity } from './community.js?v=20261216';
import { initNav, initRails, initReveal, initCards, initFooter } from './ambient.js?v=20261216';
import { afterLoad } from './util.js?v=20261216';
import { paintLive } from './live.js?v=20261216';

paintLive();         /* the numbers written into the copy, from assets/stats-data.js */
initNav();
initRails();
initCards();
initReveal();
initWelcome();
initHero();
initAbout();
initMarquee();
initWins();          /* after initCards: it counts up the stat cards */
initContribute();
initCommunity();     /* after initCards: it springs the platform stickers */

/* The page's CSS loops (twinkles, sways, the rays, the clouds' drift) only
   run in the blocks near the screen: a phone otherwise keeps every one of
   them ticking all the way down the page. The welcome pauses only its two
   marks' own loops (sections.css): its fall is driven by the scroll. */
const near = new IntersectionObserver((entries) => {
  entries.forEach((e) => e.target.classList.toggle('is-near', e.isIntersecting));
}, { rootMargin: '50% 0px' });
document.querySelectorAll('main > :not(.seam--welcome), body > footer').forEach((n) => near.observe(n));
document.documentElement.classList.add('js-near');

/* The fall is the heaviest thing on the page (a 480 KB atlas) and it lives
   well below the fold. It starts once the first screen has loaded and the
   page is idle, or sooner if the reader is already heading for it. */
let fell = false;
const fall = () => {
  if (fell) return;
  fell = true;
  initFall();
};
afterLoad(fall, 1500);
const voices = document.getElementById('voices');
if (voices) {
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    fall();
  }, { rootMargin: '150% 0px' }).observe(voices);
}
