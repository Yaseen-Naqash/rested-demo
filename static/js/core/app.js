import { icons } from './icons.js';
import { $, $$, html } from './ui.js';
import { initPageLandscape } from '../animations/page-landscape.js';
import { initWelcomeGuide } from '../components/welcome-guide.js';

const page = document.body.dataset.page;
const nav = $('[data-nav~="'+page+'"]');
nav?.setAttribute('aria-current','page');
const toggle = $('.mobile-toggle');
const menu = $('#site-nav');
function closeMenu() { menu.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); }
toggle.addEventListener('click',()=> {
  const open = menu.classList.toggle('open');
  toggle.setAttribute('aria-expanded',String(open));
});
document.addEventListener('keydown',event => {
  if (event.key==='Escape' && menu.classList.contains('open')) { closeMenu(); toggle.focus(); }
});
icons();
initPageLandscape($('.page-landscape'));

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveals = new IntersectionObserver(entries=>{
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('seen');
      reveals.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px -24px'});
  const watch = () => {
    for (const item of $$('[data-reveal]:not(.reveal-ready)')) {
      item.classList.add('reveal-ready');
      reveals.observe(item);
    }
  };
  watch();
  document.addEventListener('rested:rendered',watch);
  const sceneObserver = new IntersectionObserver(entries=>{
    for (const entry of entries) entry.target.classList.toggle('scene-offscreen',!entry.isIntersecting);
  });
  for (const scene of $$('.tribute-scene')) sceneObserver.observe(scene);
  const hero = $('.hero');
  if (hero && matchMedia('(pointer: fine)').matches) {
    let frame = 0;
    window.addEventListener('scroll',()=>{
      if (!frame) frame = requestAnimationFrame(()=>{
        hero.style.setProperty('--hero-offset', Math.min(42,window.scrollY*.12)+'px');
        frame = 0;
      });
    },{passive:true});
  }
}

const controllers = {
  landing:()=>import('../pages/landing.js'), features:()=>import('../pages/features.js'),
  garden:()=>import('../pages/garden.js'),
  memorial:()=>import('../pages/memorial.js'), timeline:()=>import('../pages/timeline.js'),
  search:()=>import('../pages/search.js'), checkout:()=>import('../pages/checkout.js'),
  account:()=>import('../pages/account.js'), dashboard:()=>import('../pages/dashboard.js'),
  editor:()=>import('../pages/editor.js'), legacy:()=>import('../pages/legacy.js'),
  capsule:()=>import('../pages/capsule.js'),
  farewell:()=>import('../pages/farewell.js'),
};
try {
  const controller = await controllers[page]?.();
  await controller?.init();
} catch (error) {
  console.error(error);
  const region = $('[data-load-region]') ?? $('#main');
  const message = document.createElement('div');
  message.className = 'wrap empty';
  html(message,'این بخش باز نشد. صفحه رو دوباره باز کن.');
  region.prepend(message);
}
initWelcomeGuide();

